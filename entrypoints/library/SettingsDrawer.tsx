import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Notify } from './Notifications';
import { CONFIG_CATEGORIES, type ConfigCategory } from '@/lib/configCategories';
import { matchCategory } from '@/lib/configSearch';
import { backupStatusItem, settingsItem, type BackupStatus } from '@/lib/storage';
import type { Settings, Taxonomy } from '@/lib/types';
import { useI18n } from '@/components/i18n';
import { usePersistentState } from './usePersistentState';
import { LanguagePanel } from './LanguagePanel';
import { RecsPanel } from './RecsPanel';
import { MoodOptionsPanel } from './MoodOptionsPanel';
import { RemindersPanel } from './RemindersPanel';
import { ReviewsImportPanel } from './ReviewsImportPanel';
import { ago, BackupSection } from './BackupSection';
import { UpdatesPanel } from './UpdatesPanel';
import { ApiKeyPanel } from './ApiKeyPanel';
import { WipeSection } from './WipeData';

const ICON: Record<ConfigCategory, string> = { general: '🌐', mood: '🎲', library: '🔔', data: '💾', updates: '🔄', advanced: '🛠' };

interface Props {
  taxonomy: Taxonomy;
  canExport: boolean;
  onExport: () => void;
  onExportXlsx: () => void;
  onImport: (file?: File) => void;
  onStatus: Notify;
  onChanged: () => void;
  /** Categoría para abrir y mostrar (p.ej. "Ver opciones" de los avisos de datos). Cambia `n` para repetirlo. */
  focus?: { id: ConfigCategory; n: number } | null;
}

/**
 * Contenido de ⚙: buscador y categorías desplegables (arrancan cerradas; se recuerda cuáles dejaste abiertas).
 * Cada encabezado resume el estado actual para no tener que abrirla. "Borrar mis datos" queda al fondo de Avanzado.
 */
export function SettingsDrawer({ taxonomy, canExport, onExport, onExportXlsx, onImport, onStatus, onChanged, focus }: Props) {
  const i = useI18n();
  const { t } = i;
  const [open, setOpen] = usePersistentState<ConfigCategory[]>('configOpen', []);
  const [q, setQ] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [backup, setBackup] = useState<BackupStatus | null>(null);
  const refs = useRef(new Map<ConfigCategory, HTMLElement>());

  useEffect(() => {
    settingsItem.getValue().then(setSettings);
    backupStatusItem.getValue().then(setBackup);
    const a = settingsItem.watch(setSettings);
    const b = backupStatusItem.watch(setBackup);
    return () => { a(); b(); };
  }, []);

  useEffect(() => {
    if (!focus) return;
    setQ('');
    setOpen((cur) => (cur.includes(focus.id) ? cur : [...cur, focus.id]));
    requestAnimationFrame(() => refs.current.get(focus.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }, [focus, setOpen]);

  const s = settings ?? {};
  const join = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' · ');
  const summary: Record<ConfigCategory, string> = {
    general: join([t(`config.sum.lang.${s.language ?? 'auto'}`), s.hideAdult !== false && t('config.sum.noAdult'), s.hideVr === true && t('config.sum.noVr')]),
    mood: join([t(s.cardGame !== false ? 'config.sum.cardsOn' : 'config.sum.cardsOff'), t(s.chatBot !== false ? 'config.sum.botOn' : 'config.sum.botOff')]),
    library: join([t(s.reminders !== false ? 'config.sum.remindersOn' : 'config.sum.remindersOff'), t('config.sum.reviews')]),
    data: join([
      s.cloudBackup === false ? t('config.sum.backupOff')
        : backup?.ok ? t('config.sum.backupOk', { ago: ago(i, backup.at) }) : backup ? `⚠ ${t('config.sum.backupWarn')}` : undefined,
      t('config.sum.export'),
    ]),
    updates: t('config.sum.version', { version: browser.runtime.getManifest().version }),
    advanced: join([t(s.apiKey ? 'config.sum.apiOn' : 'config.sum.apiOff'), t('config.sum.wipe')]),
  };

  const body: Record<ConfigCategory, ReactNode> = {
    general: <><LanguagePanel /><RecsPanel /></>,
    mood: <MoodOptionsPanel />,
    library: <><RemindersPanel taxonomy={taxonomy} /><ReviewsImportPanel onStatus={onStatus} onChanged={onChanged} /></>,
    data: <section className="panel"><BackupSection canExport={canExport} onExport={onExport} onExportXlsx={onExportXlsx} onImport={onImport} onStatus={onStatus} onChanged={onChanged} /></section>,
    updates: <UpdatesPanel />,
    advanced: <><ApiKeyPanel onSaved={onStatus} /><WipeSection onExport={onExport} canExport={canExport} /></>,
  };

  const searching = q.trim() !== '';
  const shown = CONFIG_CATEGORIES.filter((id) => matchCategory(q, [t(`config.cat.${id}`), summary[id], t(`config.kw.${id}`)]));
  const toggle = (id: ConfigCategory) => setOpen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div className="config">
      <input type="search" className="config-search" placeholder={t('config.search')} title={t('config.searchHelp')} aria-label={t('config.search')}
        value={q} onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setQ(''); } }} />
      {searching && !shown.length && <p className="muted config-empty">{t('config.noResults', { q: q.trim() })}</p>}
      {CONFIG_CATEGORIES.map((id) => {
        const visible = shown.includes(id);
        const isOpen = searching ? visible : open.includes(id);
        return (
          <section key={id} className={`cfg-cat ${isOpen ? 'open' : ''}`} hidden={!visible}
            ref={(el) => { if (el) refs.current.set(id, el); else refs.current.delete(id); }}>
            <button className="cfg-head" aria-expanded={isOpen} aria-controls={`cfg-${id}`} onClick={() => toggle(id)} disabled={searching}>
              <span className="cfg-icon" aria-hidden="true">{ICON[id]}</span>
              <span className="cfg-title">{t(`config.cat.${id}`)}</span>
              <span className="cfg-sum">{summary[id]}</span>
              <span className="cfg-chev" aria-hidden="true">›</span>
            </button>
            <div className="cfg-body" id={`cfg-${id}`} inert={!isOpen}>
              <div className="cfg-inner">{body[id]}</div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
