# Backlog Manager

> A free, open-source browser extension to manage your Steam backlog: see which **similar games you already own** before buying, and pick **what to play today** based on your mood.

Created by **[Guillermo Yarull](https://github.com/Gyarull)** · [MIT](LICENSE) license · [☕ Cafecito](https://cafecito.app/livier) · *Not affiliated with Valve or Steam.*

🌐 **English** · [Español](README.es.md)

> The extension is available in **English and Spanish**: it follows your browser's language, and you can switch it under ⚙ Settings → Language.

---

## Features

- **Do you really need it?** — On every Steam store page, a panel lists the **similar games you already own**, with hours played, status, roles and shared tags. Before buying, you know whether you already have something just like it sitting unplayed.
- **Your library, no spreadsheets** — Syncs games, hours, last played date and reviews using your own Steam session. Tells apart games you **own**, games from your **Steam Family**, and others (demos, refunds).
- **Your own statuses and roles** — Backlog, In progress, Paused… and roles such as Main, Filler or With friends (a game can have several). All editable, with descriptions. Choose which statuses get recommended, and hide the ones you never want to see again (they stay one filter away).
- **Personal rating** — Rate any game from 1 to 5 stars and keep your own notes. Filter by status, role or games you bought and **never opened**, and sort by any column. No VR headset? Hide VR-only games with one option.
- **Notes ⇄ Steam reviews** — Notes hold up to 8,000 characters, like a Steam review. Import a review you already wrote into its note (or all of them at once), or turn a note into a review: the store page opens with the form filled in, and you pick 👍 or 👎 and publish. The extension never publishes for you.
- **What should I play today?** — Pick a mood (Relaxed, Story, Adrenaline, Challenge, Think, With friends, Surprise me) and how much time you have; it deals 4 games **from your own library** as face-down cards to reveal (or turn that off), each with its % match and the reasons behind it.
- **Game assistant** — Click "Tell me" and write what you feel like playing ("30 minutes to unwind, no horror", "something like Hades"), then keep refining it ("shorter", "with friends"). The cards flip over by themselves and it tells you which game in your library fits best and why. No AI and nothing leaves your browser: it understands Spanish and English with its own dictionaries and your library's tags. If it doesn't understand you, it says which word it didn't get and offers a few quick questions to help you choose. Save a request as your own mood, or turn the assistant off.
- **Notifications and status reminders** — A bell at the bottom right gathers sync results, backup messages and status suggestions; new ones pop up for a few seconds and wait there unread. Suggestions show up when a game seems to be in the wrong status: "You opened Hades yesterday and it isn't in Playing. Move it?" or "You haven't opened Celeste in 45 days. Did you finish it?". It also spots games you just got: "Got something new? Move it to Playing?". One click answers; nothing changes on its own.
- **Private by design** — No servers, no accounts, no analytics. Your data stays in your browser. See [PRIVACY.md](PRIVACY.md).
- **Automatic backup** — Statuses, roles, ratings and notes are backed up to your browser account (Firefox Sync, Google or Microsoft) when sync is enabled, and offered for restore if you reinstall. Without browser sync, uninstalling the extension deletes them: use **Export** from time to time. The download button (next to the game count) or **Excel** downloads your whole library as a spreadsheet (statuses, hours, ratings, reviews and notes) to read or keep outside the extension.

The extension suggests; **you decide**. It never changes a status or role on its own.

## Install

| Browser | Download | How |
|---|---|---|
| **Firefox** | [⬇ backlog-manager-firefox.xpi](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi) | Open it with Firefox and click **Add**. Updates install automatically. |
| **Chrome, Edge, Brave** | [Chrome Web Store](https://chromewebstore.google.com/detail/backlog-manager/mgiikfbjmajjjgkcjhedhinnppppfpla) | Click **Add to Chrome**. Updates install automatically. |
| **Opera** or without the store | [⬇ backlog-manager-chrome.zip](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) | Unzip it and load it in developer mode. |

Step by step: **[INSTALL.md](INSTALL.md)** · [en español](INSTALAR.md).

### From source

Requires Node.js 20 or later.

```bash
npm install
npm run build            # Chrome → .output/chrome-mv3
npm run build:firefox    # Firefox → .output/firefox-mv2
```

- **Chrome**: `chrome://extensions` → Developer mode → *Load unpacked* → pick `.output/chrome-mv3`.
- **Firefox**: `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → pick `.output/firefox-mv2/manifest.json`.

With your Steam session signed in on that browser, click the extension icon, then your account (top right) and **Link this account**. If you'd rather not use your session, you can add a Steam Web API key under ⚙ (there's a short guide right there).

## Ideas, bugs and contributions

- 💡 **Want a new feature?** [Suggest it here](https://github.com/Gyarull/backlog-manager/issues/new?template=feature_request.yml).
- 🐞 **Found a bug?** [Report it here](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml).
- 💬 **Questions or loose ideas?** [Discussions](https://github.com/Gyarull/backlog-manager/discussions).
- 🛠️ **Want to code something?** Read [CONTRIBUTING.md](CONTRIBUTING.md).

Issues and discussions are welcome in English or Spanish.

## Support the project

Backlog Manager is and will stay free. If you find it useful, you can **[buy me a coffee ☕](https://cafecito.app/livier)** (Cafecito). Sharing it or leaving a review helps a lot too.

## How it works (technical)

- **Stack**: [WXT](https://wxt.dev) + React + TypeScript. One codebase for Chrome (MV3) and Firefox (MV2).
- **Steam data**: library and playtime are read through the browser's Steam session; tags, reviews and Steam Deck compatibility come from `IStoreBrowseService/GetItems` (50 games per request). Some endpoints are unofficial and may change; an API key is available as a fallback.
- **Similarity**: cosine similarity over IDF-weighted community tag vectors.
- **Mood picker**: an explainable score (mood match, affinity with what you played most, Wilson-score quality, time fit and a small nudge), plus some randomness for variety.
- **Releases**: GitHub Actions runs the tests, builds both browsers, signs the Firefox package with Mozilla and publishes bilingual release notes from [CHANGELOG.md](CHANGELOG.md).
- **Tests**: `npm test` runs against real, recorded Steam responses in `fixtures/` — no network.

Design notes (in Spanish) live in [`docs/`](docs/). The project was built with [Claude Code](https://claude.com/claude-code); product decisions and review are the author's.

## Legal

Backlog Manager is an independent project. **It is not affiliated with, associated with, or endorsed by Valve Corporation.** Steam and the Steam logo are trademarks of Valve Corporation. Game data comes from Steam and belongs to its respective owners.

## License

[MIT](LICENSE) © 2026 Guillermo Yarull. You may use, modify and redistribute the code as long as the copyright notice and attribution are kept.
