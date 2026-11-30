// Casos de uso que corren en el background: sincronizar y buscar parecidos.
import * as steam from './steam';
import { buildLibrary, countByOrigin, onlyGames } from './library';
import { findSimilar } from './similarity';
import { pendingSet } from './taxonomy';
import {
  accountItem, gamesItem, lastSyncItem, libraryItem, settingsItem, tagNamesItem, taxonomyItem, trackingItem,
} from './storage';
import { APP_TYPE, OTHER_ACCOUNT, type GameMeta, type Playtime, type SimilarResult, type SyncResult } from './types';

const STEAM_COOKIE_DOMAINS = ['steampowered.com', 'steamcommunity.com'];

/** Cierra la sesión de Steam en este navegador (borra sus cookies). No toca los datos locales. */
export async function logoutSteam(): Promise<number> {
  let removed = 0;
  for (const domain of STEAM_COOKIE_DOMAINS) {
    for (const c of await browser.cookies.getAll({ domain })) {
      const host = c.domain.replace(/^\./, '');
      await browser.cookies.remove({ url: `http${c.secure ? 's' : ''}://${host}${c.path}`, name: c.name, storeId: c.storeId });
      removed++;
    }
  }
  return removed;
}

/** Desvincula la cuenta: borra biblioteca y cuenta. Estados, roles y notas se conservan. */
export async function unlinkAccount(): Promise<void> {
  await Promise.all([accountItem.setValue(null), libraryItem.setValue({}), lastSyncItem.setValue(0)]);
}

const META_TTL = 7 * 24 * 3600 * 1000;

const unknownMeta = (appid: number): GameMeta => ({
  appid, name: '', type: APP_TYPE.unknown, tags: {}, reviewCount: 0, percentPositive: 0, reviewLabel: '', deck: 0, fetchedAt: Date.now(),
});

export async function sync(opts: { switchAccount?: boolean } = {}): Promise<SyncResult> {
  const { apiKey, profile } = await settingsItem.getValue();
  const token = await steam.fetchWebApiToken().catch(() => null);
  let ownedIds = await steam.fetchOwnedAppIds().catch(() => [] as number[]);
  let steamid = token ? steam.steamIdFromToken(token) : null;

  if (!ownedIds.length && !token) {
    // Sin sesión: modo API key (juegos + horas del perfil, sin biblioteca familiar).
    if (!apiKey || !profile) {
      throw new Error('No hay sesión de Steam. Iniciá sesión en store.steampowered.com o configurá una API key y tu perfil.');
    }
    steamid = await steam.resolveSteamId(apiKey, profile);
  }

  // Cuenta vinculada: si la sesión es de otra cuenta, no mezclar bibliotecas sin confirmación.
  const account = await accountItem.getValue();
  const switching = !!(steamid && account && account.steamid !== steamid);
  if (switching && !opts.switchAccount) throw new Error(`${OTHER_ACCOUNT}${steamid}`);
  if (steamid) await accountItem.setValue({ steamid, linkedAt: switching || !account ? Date.now() : account.linkedAt });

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
    if (!playtimes.length) throw new Error('Steam no devolvió juegos: revisá la API key y que los detalles de juego de tu perfil sean públicos.');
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
  const metadataFetched = await refreshMetadata(Object.keys(all).map(Number));
  const library = onlyGames(all, await gamesItem.getValue());
  await libraryItem.setValue(library);

  if (!Object.keys(await tagNamesItem.getValue()).length) await tagNamesItem.setValue(await steam.fetchTagNames());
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

async function refreshMetadata(appids: number[]): Promise<number> {
  const games = await gamesItem.getValue();
  const stale = appids.filter((id) => {
    const g = games[id];
    return !g || g.type === undefined || Date.now() - g.fetchedAt > META_TTL;
  });
  if (!stale.length) return 0;
  const found = new Set<number>();
  for (const g of await steam.fetchItems(stale)) { games[g.appid] = g; found.add(g.appid); }
  // Las que la tienda no devuelve (retiradas, bloqueadas por región) se guardan como "sin datos"
  // para no volver a pedirlas en cada sync.
  for (const id of stale) if (!found.has(id) && !games[id]?.name) games[id] = unknownMeta(id);
  await gamesItem.setValue(games);
  return stale.length;
}

async function getMeta(appid: number): Promise<GameMeta | null> {
  const games = await gamesItem.getValue();
  if (games[appid] && Date.now() - games[appid].fetchedAt < META_TTL) return games[appid];
  const [g] = await steam.fetchItems([appid]);
  return g ?? games[appid] ?? null;
}

export async function similarTo(appid: number, n = 5): Promise<SimilarResult | null> {
  const [library, games, tracking, tagNames, taxonomy] = await Promise.all([
    libraryItem.getValue(), gamesItem.getValue(), trackingItem.getValue(), tagNamesItem.getValue(), taxonomyItem.getValue(),
  ]);
  if (!Object.keys(library).length) return null;
  const target = await getMeta(appid);
  if (!target) return null;

  // Parecidos solo entre lo que podés jugar (propio o familia), no demos ni reembolsados.
  const corpus = Object.values(library)
    .filter((e) => e.origin !== 'otro')
    .map((e) => games[e.appid])
    .filter((g): g is GameMeta => !!g);
  const similar = findSimilar(target, corpus, n).map((m) => ({
    appid: m.game.appid,
    name: m.game.name,
    score: Math.round(m.score * 100),
    sharedTags: m.sharedTagIds.map((t) => tagNames[t] ?? `#${t}`),
    minutes: library[m.game.appid]?.minutes ?? 0,
    estado: tracking[m.game.appid]?.estado ?? '',
    roles: tracking[m.game.appid]?.roles ?? [],
    origin: library[m.game.appid]?.origin ?? 'propio',
  }));
  const pending = pendingSet(taxonomy);
  let pendientes = 0, sinClasificar = 0;
  for (const e of Object.values(library)) {
    if (e.origin === 'otro') continue;
    const estado = tracking[e.appid]?.estado ?? '';
    if (!estado) sinClasificar++;
    else if (pending.has(estado)) pendientes++;
  }
  const entry = library[appid];
  const owned = !!entry && entry.origin !== 'otro';
  return {
    target: {
      appid, name: target.name, owned,
      ...(owned ? { origin: entry!.origin, minutes: entry!.minutes, estado: tracking[appid]?.estado ?? '' } : {}),
    },
    similar, pendientes, sinClasificar,
  };
}
