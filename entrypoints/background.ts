import { ensureTagNames, reviewText, sessionStatus, similarTo, sync, unlinkAccount } from '@/lib/service';
import { toErrorInfo } from '@/lib/errors';
import { browserLanguage, resolveLang } from '@/lib/i18n';
import { DEFAULT_TAXONOMY_EN } from '@/lib/types';
import type { Request, Response } from '@/lib/messages';
import { writeBackup } from '@/lib/cloudBackup';
import { customMoodsItem, settingsItem, taxonomyItem, trackingItem } from '@/lib/storage';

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
      : msg.type === 'unlink' ? unlinkAccount()
      : msg.type === 'session' ? sessionStatus()
      : msg.type === 'reviewText' ? reviewText(msg.appid)
      : null;
    if (!job) return false;
    job.then(
      (data) => sendResponse({ ok: true, data }),
      (e) => sendResponse({ ok: false, error: toErrorInfo(e) }),
    );
    return true; // respuesta asíncrona
  });

  // Instalación nueva en inglés: estados y roles iniciales en inglés. Quien ya la tenía conserva los suyos
  // (sus juegos usan esos nombres); el valor por defecto sin guardar es el español.
  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason !== 'install') return;
    const { language } = await settingsItem.getValue();
    if (resolveLang(language, browserLanguage()) === 'en') await taxonomyItem.setValue(DEFAULT_TAXONOMY_EN);
  });

  // Al cambiar el idioma se traen los nombres de etiquetas en el idioma nuevo (los datos de la tienda,
  // en la próxima sincronización).
  settingsItem.watch((s, old) => {
    if (s.language !== old?.language) void ensureTagNames().catch(() => {});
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
  customMoodsItem.watch(scheduleBackup);
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === BACKUP_ALARM) void writeBackup();
  });
});

const BACKUP_ALARM = 'cloud-backup';
/** Chrome no permite alarmas de menos de 30 segundos. */
const BACKUP_DELAY_MIN = 0.5;
