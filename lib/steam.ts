// Cliente de Steam. Las funciones parse* son puras (testeables con fixtures);
// las fetch* hacen red y usan la sesión del navegador (credentials: 'include').
import { AppError } from './errors';
import { parseReviewList, parseReviewText, type ReviewRef } from './reviews';
import type { GameMeta, Playtime } from './types';

const STORE = 'https://store.steampowered.com';
const COMMUNITY = 'https://steamcommunity.com';
const API = 'https://api.steampowered.com';
export const ITEMS_BATCH = 50;

async function getJson(url: string, init?: RequestInit): Promise<any> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${res.status} en ${url.split('?')[0]}`);
  return res.json();
}

// ---------- Sesión del usuario (no oficial) ----------

/** Apps propias según la tienda. Vacío si no hay sesión iniciada. */
export async function fetchOwnedAppIds(): Promise<number[]> {
  const j = await getJson(`${STORE}/dynamicstore/userdata/?t=${Date.now()}`, { credentials: 'include' });
  return parseOwnedAppIds(j);
}
export const parseOwnedAppIds = (j: any): number[] => (Array.isArray(j?.rgOwnedApps) ? j.rgOwnedApps : []);

/**
 * Token de Web API de la sesión. null si no hay sesión.
 *
 * Desde dic. 2026 Steam ya no lo entrega por JSON (ajaxgetasyncconfig muestra el historial de puntos
 * y la web usa /um/ con cookies). El token sigue dentro de la cookie de sesión steamLoginSecure
 * ("<steamid>||<JWT>"), que la extensión lee con el permiso cookies. ajaxgetasyncconfig queda de respaldo.
 */
export async function fetchWebApiToken(): Promise<string | null> {
  const session = await readSession();
  if (session) return session.token;
  const res = await fetch(`${STORE}/pointssummary/ajaxgetasyncconfig`, { credentials: 'include' }).catch(() => null);
  return res?.ok ? parseWebApiToken(await res.text()) : null;
}

export interface Session { steamid: string; token: string }

/** Sesión de Steam de este navegador, leída de la cookie (sin red). null si no hay sesión o venció. */
export async function readSession(): Promise<Session | null> {
  for (const url of [STORE, COMMUNITY]) {
    const c = await browser.cookies.get({ url, name: 'steamLoginSecure' }).catch(() => null);
    const session = c ? parseLoginCookie(c.value) : null;
    if (session) return session;
  }
  return null;
}

const JWT = /^[\w-]+\.[\w-]+\.[\w-]+$/;

/** Valor de steamLoginSecure ("<steamid>%7C%7C<JWT>") → sesión, si el JWT es de ese steamid y no venció. */
export function parseLoginCookie(value: string, now = Date.now()): Session | null {
  let decoded: string;
  try { decoded = decodeURIComponent(value); } catch { return null; }
  const [steamid, token] = decoded.split('||');
  if (!steamid || !token || !JWT.test(token)) return null;
  const claims = tokenClaims(token);
  if (claims?.sub !== steamid) return null;
  if (typeof claims.exp === 'number' && claims.exp * 1000 < now) return null;
  return { steamid, token };
}

function tokenClaims(token: string): { sub?: string; exp?: number } | null {
  try {
    const payload = (token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

// ---------- Perfil público (nombre y avatar; funciona aunque el perfil sea privado) ----------

export interface Profile { name: string; avatar: string }

export async function fetchProfile(steamid: string): Promise<Profile | null> {
  const res = await fetch(`${COMMUNITY}/profiles/${steamid}/?xml=1`).catch(() => null);
  return res?.ok ? parseProfileXml(await res.text()) : null;
}

/** XML de steamcommunity.com/profiles/<id>?xml=1 → nombre y avatar. null si es un error o no trae nombre. */
export function parseProfileXml(xml: string): Profile | null {
  const field = (tag: string) => {
    const m = xml.match(new RegExp(`<${tag}>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([^<]*))\\s*</${tag}>`));
    return (m?.[1] ?? m?.[2] ?? '').trim();
  };
  const name = field('steamID');
  if (!name || !xml.includes('<profile>')) return null;
  const avatar = field('avatarMedium');
  return { name, avatar: /^https:\/\//.test(avatar) ? avatar : '' };
}

/** Respuesta JSON vieja de ajaxgetasyncconfig → token. null si no es JSON o no trae token. */
export function parseWebApiToken(text: string): string | null {
  try {
    const j = JSON.parse(text);
    const t = j?.data?.webapi_token;
    return j?.success === 1 && typeof t === 'string' && JWT.test(t) ? t : null;
  } catch {
    return null;
  }
}

/** El token es un JWT; `sub` es el SteamID64. */
export function steamIdFromToken(token: string): string | null {
  return tokenClaims(token)?.sub ?? null;
}

// ---------- Perfil (modo API key, sin sesión) ----------

/** Acepta SteamID64, URL /profiles/<id>, URL /id/<vanity> o el vanity solo. */
export function parseProfileInput(raw: string): { steamid: string } | { vanity: string } | null {
  const s = raw.trim().replace(/\/+$/, '');
  if (!s) return null;
  const id = s.match(/(?:profiles\/)?(7656\d{13})$/);
  if (id) return { steamid: id[1]! };
  const v = s.match(/(?:\/id\/)?([\w-]{2,32})$/);
  return v ? { vanity: v[1]! } : null;
}

export async function resolveSteamId(apiKey: string, profile: string): Promise<string> {
  const p = parseProfileInput(profile);
  if (!p) throw new AppError('invalidProfile');
  if ('steamid' in p) return p.steamid;
  const j = await getJson(`${API}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(apiKey)}&vanityurl=${encodeURIComponent(p.vanity)}`);
  if (j?.response?.success !== 1) throw new AppError('profileNotFound', { name: p.vanity });
  return String(j.response.steamid);
}

// ---------- Biblioteca familiar (Steam Families) ----------

/** Id del grupo familiar del usuario, o null si no pertenece a ninguno. */
export async function fetchFamilyGroupId(token: string, steamid: string): Promise<string | null> {
  const j = await getJson(`${API}/IFamilyGroupsService/GetFamilyGroupForUser/v1/?access_token=${encodeURIComponent(token)}&steamid=${steamid}`);
  return parseFamilyGroupId(j);
}
export const parseFamilyGroupId = (j: any): string | null =>
  j?.response?.is_not_member_of_any_group || !j?.response?.family_groupid ? null : String(j.response.family_groupid);

/**
 * Apps de la biblioteca familiar (incluye las propias) con sus dueños.
 * Pide también las excluidas del préstamo (otra consulta): no cuentan como de la familia, pero traen la fecha
 * de adquisición de juegos propios que la primera no devuelve.
 */
export async function fetchFamilyApps(token: string, familyGroupId: string, steamid: string): Promise<FamilyApp[]> {
  const url = (excluded: boolean) => `${API}/IFamilyGroupsService/GetSharedLibraryApps/v1/?${new URLSearchParams({
    access_token: token, family_groupid: familyGroupId, steamid,
    include_own: 'true', include_excluded: String(excluded), include_non_games: 'false',
  })}`;
  const shared = await getJson(url(false));
  // La segunda es solo un extra: si falla, se sigue sin esas fechas.
  const all = await getJson(url(true)).catch(() => null);
  return mergeFamilyApps(parseFamilyApps(shared), all ? parseFamilyApps(all) : []);
}

/** Suma a las compartidas las que solo aparecen al pedir las excluidas, marcadas como excluded. */
export function mergeFamilyApps(shared: FamilyApp[], all: FamilyApp[]): FamilyApp[] {
  const seen = new Set(shared.map((a) => a.appid));
  return [...shared, ...all.filter((a) => !seen.has(a.appid)).map((a) => ({ ...a, excluded: true }))];
}
/**
 * acquired: rt_time_acquired (epoch en segundos), cuándo entró a la biblioteca.
 * excluded: solo aparece al pedir las excluidas del préstamo; aporta la fecha, no el origen.
 */
export interface FamilyApp { appid: number; owners: string[]; name?: string; acquired?: number; excluded?: boolean }
export const parseFamilyApps = (j: any): FamilyApp[] =>
  (j?.response?.apps ?? []).map((a: any) => ({
    appid: a.appid,
    owners: (a.owner_steamids ?? []).map(String),
    ...(a.name ? { name: String(a.name) } : {}),
    ...(a.rt_time_acquired > 0 ? { acquired: Number(a.rt_time_acquired) } : {}),
  }));

// ---------- Horas jugadas ----------

export async function fetchPlaytimesWithToken(token: string): Promise<Playtime[]> {
  const j = await getJson(`${API}/IPlayerService/ClientGetLastPlayedTimes/v1/?access_token=${encodeURIComponent(token)}&min_last_played=0`);
  return parsePlaytimes(j);
}

export async function fetchPlaytimesWithKey(apiKey: string, steamid: string): Promise<Playtime[]> {
  const q = new URLSearchParams({ key: apiKey, steamid, include_appinfo: '1', include_played_free_games: '1', format: 'json' });
  const j = await getJson(`${API}/IPlayerService/GetOwnedGames/v1/?${q}`);
  return parsePlaytimes(j);
}

export const parsePlaytimes = (j: any): Playtime[] =>
  (j?.response?.games ?? []).map((g: any) => ({
    appid: g.appid,
    minutes: g.playtime_forever ?? 0,
    lastPlayed: g.last_playtime ?? g.rtime_last_played ?? 0,
    ...(g.first_playtime > 0 ? { firstPlayed: Number(g.first_playtime) } : {}),
    ...(g.name ? { name: String(g.name) } : {}),
  }));

// ---------- Metadatos de la tienda (público) ----------

export async function fetchItems(appids: number[], lang = 'spanish', cc = 'AR'): Promise<GameMeta[]> {
  const out: GameMeta[] = [];
  for (let i = 0; i < appids.length; i += ITEMS_BATCH) {
    const body = {
      ids: appids.slice(i, i + ITEMS_BATCH).map((appid) => ({ appid })),
      context: { language: lang, country_code: cc },
      data_request: { include_tag_count: 20, include_reviews: true, include_platforms: true, include_assets: true },
    };
    const j = await getJson(`${API}/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(body))}`);
    out.push(...parseItems(j));
  }
  return out;
}

export function parseItems(j: any, now = Date.now()): GameMeta[] {
  return (j?.response?.store_items ?? [])
    .filter((it: any) => it.success === 1)
    .map((it: any) => {
      const r = it.reviews?.summary_filtered ?? {};
      return {
        appid: it.appid ?? it.id,
        name: it.name ?? `App ${it.appid}`,
        type: it.type ?? 0,
        tags: Object.fromEntries((it.tags ?? []).map((t: any) => [t.tagid, t.weight])),
        reviewCount: r.review_count ?? 0,
        percentPositive: r.percent_positive ?? 0,
        reviewLabel: r.review_score_label ?? '',
        deck: it.platforms?.steam_deck_compat_category ?? 0,
        descriptors: Array.isArray(it.content_descriptorids) ? it.content_descriptorids : [],
        free: !!it.is_free,
        vrOnly: !!it.platforms?.vr_support?.vrhmd_only,
        icon: typeof it.assets?.community_icon === 'string' ? it.assets.community_icon : '',
        fetchedAt: now,
      } satisfies GameMeta;
    });
}

/** Ícono de 32×32 del juego (el hash viene de GetItems). */
export const iconUrl = (appid: number, hash: string) =>
  `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg`;

/** Imagen de cabecera del juego (460×215); no necesita metadatos. */
export const headerUrl = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;

export async function fetchTagNames(lang = 'spanish'): Promise<Record<number, string>> {
  return parseTagNames(await getJson(`${API}/IStoreService/GetTagList/v1/?language=${lang}`));
}
export const parseTagNames = (j: any): Record<number, string> =>
  Object.fromEntries((j?.response?.tags ?? []).map((t: any) => [t.tagid, t.name]));

// ---------- Reseñas (HTML de la comunidad, solo lectura) ----------

/** Todas las reseñas del usuario (appid y pulgar), página por página. */
export async function fetchReviewList(steamid: string, maxPages = 50): Promise<ReviewRef[]> {
  const all: ReviewRef[] = [];
  const seen = new Set<number>();
  let pageSize = 0;
  for (let p = 1; p <= maxPages; p++) {
    const res = await fetch(`${COMMUNITY}/profiles/${steamid}/recommended/?p=${p}`, { credentials: 'include' });
    if (!res.ok) throw new Error(`${res.status} en recommended`);
    const html = await res.text();
    // Si Steam limita los pedidos responde 200 con otra página: mejor fallar que guardar una lista incompleta.
    if (!html.includes('workshopBrowsePaging')) throw new Error('recommended: página inesperada');
    const items = parseReviewList(html).filter((r) => !seen.has(r.appid));
    items.forEach((r) => { seen.add(r.appid); all.push(r); });
    pageSize ||= items.length;
    if (!items.length || items.length < pageSize) break; // última página
  }
  return all;
}

/** Texto completo de la reseña de un juego. null si no hay reseña. */
export async function fetchReviewText(steamid: string, appid: number): Promise<string | null> {
  const res = await fetch(`${COMMUNITY}/profiles/${steamid}/recommended/${appid}/`, { credentials: 'include' });
  if (!res.ok) throw new Error(`${res.status} en recommended/${appid}`);
  return parseReviewText(await res.text());
}
