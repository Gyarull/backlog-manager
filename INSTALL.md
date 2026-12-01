# How to install Backlog Manager

🌐 **English** · [Español](INSTALAR.md)

Download the file for your browser from the **[latest release](https://github.com/Gyarull/backlog-manager/releases/latest)** and follow the steps. It takes less than a minute.

> The extension's interface is currently in Spanish; button names are quoted below with a translation.

| Browser | File |
|---|---|
| Firefox | [`backlog-manager-firefox.xpi`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi) |
| Chrome, Edge, Brave, Opera | [`backlog-manager-chrome.zip`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) |

---

## Firefox

1. Download [`backlog-manager-firefox.xpi`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-firefox.xpi). If Firefox asks, choose **Allow**.
2. Click **Add** in the prompt.
3. Done: it stays installed permanently and updates itself.

> Firefox didn't open it? Go to `about:addons`, click the gear ⚙ → **Install Add-on From File…** and pick the `.xpi` you downloaded.

## Chrome, Edge, Brave or Opera

These browsers only allow one-click installs from their own stores. Until the extension is listed there, install it like this:

1. Download [`backlog-manager-chrome.zip`](https://github.com/Gyarull/backlog-manager/releases/latest/download/backlog-manager-chrome.zip) and **unzip it** (right click → *Extract All…*). Keep the folder somewhere permanent, e.g. `Documents\Backlog Manager`: **if you delete or move it, the extension stops working**.
2. Open the extensions page:
   - Chrome / Brave: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera: `opera://extensions`
3. Turn on **Developer mode** (top right; on Edge, on the left).
4. Click **Load unpacked** and choose the unzipped folder (the one that contains `manifest.json`).
5. Done. Pin the icon to your toolbar (puzzle-piece icon → 📌).

> Chrome may occasionally warn about "developer mode extensions". That's normal for extensions installed this way; you can dismiss it.

## First use

1. Sign in to [the Steam store](https://store.steampowered.com) in that browser.
2. Click the Backlog Manager icon → **Sincronizar con Steam** (*Sync with Steam*).
3. Open any game page on the store: you'll see the **¿Lo necesitás?** (*Do you really need it?*) panel with similar games you already own.

## Updating to a new version

When a new version is out, the Backlog Manager library shows a notice, with the release notes.

- **Firefox**: updates **automatically** (since v0.1.3), usually within a day. To update right away: `about:addons` → ⚙ → **Check for Updates**. On a version older than 0.1.3, install the latest `.xpi` manually once.
- **Chrome and others**: download the new `.zip`, replace the contents of the same folder and click ↻ (*Reload*) on the extension's card in the extensions page. Don't remove the extension to update it: removing it deletes its data from this browser.

Your statuses, roles, ratings and notes are kept when updating. Still, before **uninstalling**, use **Exportar** (*Export*) under ⚙ → *Cuenta y datos* (Account & data).

## Problems?

[Report it here](https://github.com/Gyarull/backlog-manager/issues/new?template=bug_report.yml) — English or Spanish is fine.
