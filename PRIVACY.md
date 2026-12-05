# Privacy policy — Backlog Manager

🌐 **English** · [Español](PRIVACIDAD.md)

_Last updated: December 2, 2026_

Backlog Manager is a browser extension created by Guillermo Yarull. This policy explains what data it uses and why. In short: **your data never leaves your browser, except for requests made directly to Steam.**

## Data it uses

| Data | Purpose | Where it's stored |
|---|---|---|
| Game list, playtime, last played date and when each game was added to your library | Show your library and compute suggestions | Only in the extension's local storage in your browser |
| Statuses, roles, ratings, notes and settings you enter | Manage your backlog | Only in your browser |
| Which games you reviewed on Steam (thumbs up or down) and, when you ask for it, the text of a review | Offer to import a review into a note, or to turn a note into a review | Only in your browser |
| Public store data (name, tags, reviews, Steam Deck compatibility) | Compare games and explain suggestions | Local cache in your browser |
| Your Steam account ID (SteamID) | Know which account is linked and avoid mixing libraries | Only in your browser |
| Steam Web API key (optional) | Sync without being signed in | Only in your browser. Never exported or sent anywhere other than Steam |

## Who it talks to

### Backup in your browser account

Your statuses, roles, ratings, notes and settings (**never** the API key or the library) are backed up through the browser's own synced storage (`storage.sync`). If browser sync is enabled (Firefox Sync, a Google account in Chrome or a Microsoft account in Edge), **your browser** stores them in your account so they survive a reinstall and appear on your other devices. That service is provided by the browser vendor under its own privacy policy; Backlog Manager has no access to those servers. You can turn it off under ⚙ → **Your data and backup**.

### New version check

At most once a day, when you open the library, the extension checks the latest published version through GitHub's public API (`api.github.com/repos/Gyarull/backlog-manager/releases/latest`). It's an anonymous request: **no data about you is sent**. In Chrome, updates are installed by the browser from the Chrome Web Store. In Firefox, the browser itself checks `raw.githubusercontent.com/Gyarull/backlog-manager/main/updates.json` to install updates.

### Other connections

Apart from the above, the extension connects **only to Steam / Valve servers** (`store.steampowered.com`, `api.steampowered.com`, `steamcommunity.com` and their images), using your own browser session or your API key. There is no Backlog Manager server.

**Steam reviews**: the extension reads your own review list on `steamcommunity.com`. It can fill Steam's review form with your note, but it **never publishes** anything: you choose 👍 or 👎 and click Publish yourself.

We do **not** collect, sell or share data with third parties. There are **no** analytics, ads or tracking.

## Permissions

- **storage**: keep your library and settings locally.
- **alarms**: schedule the automatic backup shortly after your last change.
- **Access to Steam sites**: read your library with your session, query public store data and show the panel on game pages.
- **cookies**: read the access token inside your Steam session cookie (`steamLoginSecure`) to request your playtime and Steam Family library from Steam's API. Cookies are only read, never changed or removed. The token is only sent to Steam (`api.steampowered.com`) and is never stored or exported.

## Controlling your data

- **Export**: ⚙ → **Your data and backup** → **Export**.
- **Delete the synced library**: ⚙ → **Unlink account**.
- **Delete everything**: ⚙ → **Delete my data** (also offered when unlinking the account). It wipes everything the extension keeps in this browser and, if you tick it, the backup in your browser account. Uninstalling the extension also removes its local data.

## Contact

Privacy questions or requests: open an issue at [github.com/Gyarull/backlog-manager](https://github.com/Gyarull/backlog-manager/issues).

_Backlog Manager is not affiliated with Valve Corporation. Steam is a trademark of Valve Corporation._
