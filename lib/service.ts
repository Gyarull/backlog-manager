// Casos de uso que corren en el background: sincronizar y buscar parecidos.
import * as steam from './steam';
import { AppError } from './errors';
import { browserLanguage, resolveLang, steamLang } from './i18n';
import { buildLibrary, countByOrigin, onlyGames } from './library';
import { buildIdf, findSimilar, isAdult, isVrOnly, recommendable } from './similarity';
import { pendingSet } from './taxonomy';
import {
  accountItem, gamesItem, lastSyncItem, libraryItem, metaLangItem, settingsItem, tagNamesItem, tagNamesLangItem, taxonomyItem,
  reviewsItem, trackingItem,
} from './storage';
import { reviewsStale } from './reviews';
import { APP_TYPE, type GameMeta, type Playtime, type SimilarResult, type SyncResult } from './types';
import type { LinkedAccount, SessionInfo } from './account';

// Perfil (nombre y avatar) de la sesión, mientras el background esté activo: evita pedirlo en cada vistazo al panel.
const profileCache = new Map<string, steam.Profile | null>();

/** Sesión de Steam del navegador y cuenta vinculada, para el panel de Cuenta. No devuelve el token. */
export async function sessionStatus(): Promise<{ session: SessionInfo | null; account: LinkedAccount | null }> {
  const [s, account] = await Promise.all([steam.readSession(), accountItem.getValue()]);
  if (!s) return { session: null, account };
  let profile: steam.Profile | null | undefined =
    account?.steamid === s.steamid && account.name ? { name: account.name, avatar: account.avatar ?? '' } : profileCache.get(s.steamid);
  if (profile === undefined) {
    profile = await steam.fetchProfile(s.steamid).catch(() => null);
    profileCache.set(s.steamid, profile);
  }
  return { session: { steamid: s.steamid, name: profile?.name, avatar: profile?.avatar }, account };
}

/** Desvincula la cuenta: borra biblioteca y cuenta. Estados, roles y notas se conservan. */
export async function unlinkAccount(): Promise<void> {
  await Promise.all([accountItem.setValue(null), libraryItem.setValue({}), lastSyncItem.setValue(0)]);
}

const META_TTL = 7 * 24 * 3600 * 1000;

const unknownMeta = (appid: number): GameMeta => ({
  appid, name: '', type: APP_TYPE.unknown, tags: {}, reviewCount: 0, percentPositive: 0, reviewLabel: '', deck: 0, descriptors: [], free: false, icon: '', vrOnly: false,
  fetchedAt: Date.now(),
});

/** Idioma de Steam ('spanish' / 'english') según el idioma elegido para la interfaz. */
export async function currentSteamLang(): Promise<string> {
  const { language } = await settingsItem.getValue();
  return steamLang(resolveLang(language, browserLanguage()));
}

/** Nombres de etiquetas en el idioma de la interfaz (una sola llamada a Steam). */
export async function ensureTagNames(lang?: string): Promise<void> {
  const want = lang ?? (await currentSteamLang());
  const have = Object.keys(await tagNamesItem.getValue()).length > 0;
  if (have && (await tagNamesLangItem.getValue()) === want) return;
  await tagNamesItem.setValue(await steam.fetchTagNames(want));
  await tagNamesLangItem.setValue(want);
}

export async function sync(opts: { switchAccount?: boolean } = {}): Promise<SyncResult> {
  const { apiKey, profile } = await settingsItem.getValue();
  const lang = await currentSteamLang();
  const token = await steam.fetchWebApiToken().catch(() => null);
  let ownedIds = await steam.fetchOwnedAppIds().catch(() => [] as number[]);
  let steamid = token ? steam.steamIdFromToken(token) : null;

  if (!ownedIds.length && !token) {
    // Sin sesión: modo API key (juegos + horas del perfil, sin biblioteca familiar).
    if (!apiKey || !profile) {
      throw new AppError('noSession');
    }
    steamid = await steam.resolveSteamId(apiKey, profile);
  }

  // Cuenta vinculada: si la sesión es de otra cuenta, no mezclar bibliotecas sin confirmación.
  const account = await accountItem.getValue();
  const switching = !!(steamid && account && account.steamid !== steamid);
  if (switching && !opts.switchAccount) throw new AppError('otherAccount', { steamid: steamid! });
  if (steamid) {
    // Nombre y avatar del perfil público; si falla, se conservan los anteriores de esa cuenta.
    const profile = await steam.fetchProfile(steamid).catch(() => null);
    const same = account?.steamid === steamid ? account : null;
    await accountItem.setValue({
      steamid,
      linkedAt: same ? same.linkedAt : Date.now(),
      name: profile?.name ?? same?.name,
      avatar: profile?.avatar ?? same?.avatar,
    });
  }

  // Horas: token de sesión → API key → sin horas.
  let playtimes: Playtime[] = [];
  let playtimeSource: SyncResult['playtimeSource'] = 'none';
  if (token) {
    playtimes = await steam.fetchPlaytimesWithToken(token).catch(() => []);
    if (playtimes.length) playtimeSource = 'token';
  }
  if (!playtimes.length && apiKey && steamid) {
    playtimes = await steam.fetchPlaytimesWithKey(apiKey, steamid).catch(() => []);
    if (playtimes.length) playtimeSource = 'apiKey';
  }
  if (!ownedIds.length && !token) {
    if (!playtimes.length) throw new AppError('noGames');
    ownedIds = playtimes.map((p) => p.appid); // GetOwnedGames solo devuelve lo propio
  }

  // Biblioteca familiar: separa lo propio de lo compartido.
  let familyApps: steam.FamilyApp[] | null = null;
  let family: SyncResult['family'] = 'no-disponible';
  if (token && steamid) {
    try {
      const groupId = await steam.fetchFamilyGroupId(token, steamid);
      if (groupId) {
        familyApps = await steam.fetchFamilyApps(token, groupId, steamid);
        family = 'ok';
      } else family = 'sin-grupo';
    } catch { /* queda no-disponible */ }
  }

  const prev = switching ? {} : await libraryItem.getValue();
  const all = buildLibrary({ steamid, ownedIds, familyApps, playtimes, prev });
  const metadataFetched = await refreshMetadata(Object.keys(all).map(Number), lang);
  const library = onlyGames(all, await gamesItem.getValue());
  await libraryItem.setValue(library);

  await ensureTagNames(lang);
  if (token && steamid) await refreshReviews(steamid).catch(() => {}); // opcional: nunca rompe la sincronización
  await lastSyncItem.setValue(Date.now());
  return {
    total: Object.keys(library).length,
    byOrigin: countByOrigin(library),
    newGames: Object.keys(library).filter((id) => !prev[+id]).length,
    playtimeSource,
    family,
    metadataFetched,
  };
}

/** Lista de reseñas del usuario (appid y pulgar). Se relee como mucho cada 6 h, o si cambió la cuenta. */
export async function refreshReviews(steamid: string, force = false): Promise<void> {
  if (!force && !reviewsStale(await reviewsItem.getValue(), steamid)) return;
  const list = await steam.fetchReviewList(steamid);
  await reviewsItem.setValue({ fetchedAt: Date.now(), steamid, byApp: Object.fromEntries(list.map((r) => [r.appid, { up: r.up }])) });
}

/** Texto completo de la reseña del usuario para un juego (para importarla a la nota). null si no se pudo leer. */
export async function reviewText(appid: number): Promise<string | null> {
  const steamid = (await steam.readSession())?.steamid ?? (await accountItem.getValue())?.steamid;
  if (!steamid) throw new AppError('noSession');
  // null también puede ser un límite de pedidos de Steam (devuelve 200 con otra página): no se borra de la lista.
  // Si la reseña ya no existe, se entera la página del juego en la tienda (ver reviewForm).
  return steam.fetchReviewText(steamid, appid);
}

async function refreshMetadata(appids: number[], lang: string): Promise<number> {
  const games = await gamesItem.getValue();
  // Si cambió el idioma, se piden todos de nuevo (nombres y etiquetas en el idioma nuevo).
  const langChanged = (await metaLangItem.getValue()) !== lang;
  const stale = appids.filter((id) => {
    const g = games[id];
    return langChanged || !g || g.type === undefined || (!!g.name && (g.descriptors === undefined || g.icon === undefined || g.vrOnly === undefined)) || Date.now() - g.fetchedAt > META_TTL;
  });
  if (!stale.length) return 0;
  const found = new Set<number>();
  for (const g of await steam.fetchItems(stale, lang)) { games[g.appid] = g; found.add(g.appid); }
  // Las que la tienda no devuelve (retiradas, bloqueadas por región) se guardan como "sin datos"
  // para no volver a pedirlas en cada sync.
  for (const id of stale) {
    if (found.has(id)) continue;
    if (!games[id]?.name) games[id] = unknownMeta(id);
    else games[id] = { descriptors: [], free: false, icon: '', vrOnly: false, ...games[id], fetchedAt: Date.now() }; // conserva lo que había
  }
  await gamesItem.setValue(games);
  if (langChanged) await metaLangItem.setValue(lang); // recién ahora: si falló la red, se reintenta
  return stale.length;
}

async function getMeta(appid: number): Promise<GameMeta | null> {
  const games = await gamesItem.getValue();
  if (games[appid] && Date.now() - games[appid].fetchedAt < META_TTL) return games[appid];
  const [g] = await steam.fetchItems([appid], await currentSteamLang());
  return g ?? games[appid] ?? null;
}

export async function similarTo(appid: number, n = 5): Promise<SimilarResult | null> {
  const [library, games, tracking, tagNames, taxonomy, settings] = await Promise.all([
    libraryItem.getValue(), gamesItem.getValue(), trackingItem.getValue(), tagNamesItem.getValue(), taxonomyItem.getValue(),
    settingsItem.getValue(),
  ]);
  if (!Object.keys(library).length) return null;
  const target = await getMeta(appid);
  if (!target) return null;

  // Parecidos solo entre lo que podés jugar y te queda por jugar (ver recommendable). Los +18 se ocultan si así está configurado:
  // se calcula el ranking completo y se cuentan los que habrían aparecido.
  // Solo lo que sigue "por jugar" (casilla de cada estado); sin clasificar también entra.
  // El peso de cada tag (IDF) sale de toda la biblioteca: no cambia según cuántos juegos terminaste.
  const pending = pendingSet(taxonomy);
  const idf = buildIdf(recommendable(library, games));
  // Sin casco VR (⚙), los juegos que solo se juegan con VR no se sugieren.
  const hideVr = settings.hideVr === true;
  const corpus = recommendable(library, games, (id) => pending.has(tracking[id]?.estado ?? ''))
    .filter((g) => !hideVr || !isVrOnly(g));
  const hideAdult = settings.hideAdult !== false;
  const ranked = findSimilar(target, corpus, hideAdult ? corpus.length : n, idf);
  const top = hideAdult ? ranked.filter((m) => !isAdult(m.game)).slice(0, n) : ranked;
  const hiddenAdult = hideAdult ? ranked.slice(0, n).filter((m) => isAdult(m.game)).length : 0;
  const similar = top.map((m) => ({
    appid: m.game.appid,
    name: m.game.name,
    score: Math.round(m.score * 100),
    sharedTags: m.sharedTagIds.map((t) => tagNames[t] ?? `#${t}`),
    minutes: library[m.game.appid]?.minutes ?? 0,
    estado: tracking[m.game.appid]?.estado ?? '',
    roles: tracking[m.game.appid]?.roles ?? [],
    ...(tracking[m.game.appid]?.personalScore ? { personalScore: tracking[m.game.appid]!.personalScore } : {}),
    ...(tracking[m.game.appid]?.notas ? { notas: tracking[m.game.appid]!.notas } : {}),
    origin: library[m.game.appid]?.origin ?? 'propio',
  }));
  const entry = library[appid];
  const owned = !!entry && entry.origin !== 'otro';
  return {
    target: {
      appid, name: target.name, owned,
      ...(owned ? { origin: entry!.origin, minutes: entry!.minutes, estado: tracking[appid]?.estado ?? '' } : {}),
    },
    similar, hiddenAdult,
  };
}
