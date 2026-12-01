import { logoutSteam, similarTo, sync, unlinkAccount } from '@/lib/service';
import type { Request, Response } from '@/lib/messages';
import { writeBackup } from '@/lib/cloudBackup';
import { settingsItem, taxonomyItem, trackingItem } from '@/lib/storage';

// Las páginas de la extensión solo se abren desde acá: Firefox bloquea abrirlas desde un content script.
const openLibrary = async () => {
  await browser.tabs.create({ url: browser.runtime.getURL('/library.html') });
};

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((msg: Request, _sender, sendResponse: (r: Response<unknown>) => void) => {
    const job =
      msg.type === 'sync' ? sync({ switchAccount: msg.switchAccount })
      : msg.type === 'similar' ? similarTo(msg.appid)
      : msg.type === 'openLibrary' ? openLibrary()
      : msg.type === 'logout' ? logoutSteam()
      : msg.type === 'unlink' ? unlinkAccount()
      : null;
    if (!job) return false;
    job.then(
      (data) => sendResponse({ ok: true, data }),
      (e) => sendResponse({ ok: false, error: e instanceof Error ? e.message : String(e) }),
    );
    return true; // respuesta asíncrona
  });

  // MV3 (Chrome) usa `action`; MV2 (Firefox) usa `browserAction`.
  (browser.action ?? browser.browserAction).onClicked.addListener(openLibrary);

  // Respaldo automático en la cuenta del navegador: se agrupan los cambios seguidos en una sola escritura
  // (storage.sync limita la cantidad de escrituras por minuto). Se usa una alarma y no un setTimeout:
  // en Chrome (MV3) el segundo plano se apaga tras ~30 s sin actividad y el temporizador se perdería.
  // Crear la alarma con el mismo nombre reemplaza la anterior, así que los cambios seguidos se agrupan.
  const scheduleBackup = () => void browser.alarms.create(BACKUP_ALARM, { delayInMinutes: BACKUP_DELAY_MIN });
  trackingItem.watch(scheduleBackup);
  taxonomyItem.watch(scheduleBackup);
  settingsItem.watch(scheduleBackup);
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === BACKUP_ALARM) void writeBackup();
  });
});

const BACKUP_ALARM = 'cloud-backup';
/** Chrome no permite alarmas de menos de 30 segundos. */
const BACKUP_DELAY_MIN = 0.5;
