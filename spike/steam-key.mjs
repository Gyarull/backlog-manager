// Spike Etapa 0: endpoints que requieren Steam Web API key.
// Uso: node --env-file=.env spike/steam-key.mjs
// Graba respuestas en fixtures/steam/private/ (gitignored: contienen datos personales).
// Imprime solo conteos, nunca datos personales.
import { mkdir, writeFile } from 'node:fs/promises';

const { STEAM_API_KEY: KEY, STEAM_ID, STEAM_VANITY } = process.env;
if (!KEY) { console.error('Falta STEAM_API_KEY en .env'); process.exit(1); }
const OUT = new URL('../fixtures/steam/private/', import.meta.url);
await mkdir(OUT, { recursive: true });
const API = 'https://api.steampowered.com';

async function call(name, path, params = {}) {
  const url = new URL(API + path);
  url.search = new URLSearchParams({ key: KEY, format: 'json', ...params });
  const t0 = Date.now();
  const res = await fetch(url);
  const text = await res.text();
  await writeFile(new URL(`${name}.json`, OUT), text);
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, ms: Date.now() - t0, j, text };
}
const log = (name, r, msg) => console.log(`[${r.status}] ${name} (${r.ms} ms) -> ${msg}`);

let steamid = STEAM_ID;
if (!steamid && STEAM_VANITY) {
  const r = await call('ResolveVanityURL', '/ISteamUser/ResolveVanityURL/v1/', { vanityurl: STEAM_VANITY });
  steamid = r.j?.response?.steamid; log('ResolveVanityURL', r, steamid ? 'ok' : 'no resuelto');
}
if (!steamid) { console.error('Falta STEAM_ID o STEAM_VANITY en .env'); process.exit(1); }

const owned = await call('GetOwnedGames', '/IPlayerService/GetOwnedGames/v1/', {
  steamid, include_appinfo: 1, include_played_free_games: 1, include_extended_appinfo: 1,
});
const games = owned.j?.response?.games ?? [];
const played = games.filter((g) => g.playtime_forever > 0);
log('GetOwnedGames', owned, `juegos=${owned.j?.response?.game_count ?? 'n/d'}; con horas=${played.length}; campos=${Object.keys(games[0] ?? {}).join(',')}`);

const recent = await call('GetRecentlyPlayedGames', '/IPlayerService/GetRecentlyPlayedGames/v1/', { steamid });
log('GetRecentlyPlayedGames', recent, `total=${recent.j?.response?.total_count ?? 'n/d'}`);

const top = [...games].sort((a, b) => b.playtime_forever - a.playtime_forever)[0];
if (top) {
  const ach = await call('GetPlayerAchievements', '/ISteamUserStats/GetPlayerAchievements/v1/', { steamid, appid: top.appid });
  const list = ach.j?.playerstats?.achievements ?? [];
  log('GetPlayerAchievements(top)', ach, `logros=${list.length}; desbloqueados=${list.filter((a) => a.achieved).length}; err=${ach.j?.playerstats?.error ?? '-'}`);
  const glob = await call('GetGlobalAchievementPercentages', '/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/', { gameid: top.appid });
  log('GetGlobalAchievementPercentages', glob, `logros=${glob.j?.achievementpercentages?.achievements?.length ?? 'n/d'}`);
}

const wish = await call('GetWishlist', '/IWishlistService/GetWishlist/v1/', { steamid });
log('GetWishlist', wish, `items=${wish.j?.response?.items?.length ?? 'n/d'}`);

const friends = await call('GetFriendList', '/ISteamUser/GetFriendList/v1/', { steamid, relationship: 'friend' });
log('GetFriendList', friends, `amigos=${friends.j?.friendslist?.friends?.length ?? 'n/d (perfil privado?)'}`);

const fam = await call('GetFamilyGroupForUser', '/IFamilyGroupsService/GetFamilyGroupForUser/v1/', { steamid });
log('GetFamilyGroupForUser', fam, fam.text.slice(0, 120).replace(/\d{17}/g, '<id>'));

const applist = await call('GetAppList', '/IStoreService/GetAppList/v1/', { max_results: 1000 });
log('GetAppList', applist, `apps=${applist.j?.response?.apps?.length ?? 'n/d'}; more=${applist.j?.response?.have_more_results}`);
