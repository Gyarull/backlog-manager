import { useEffect, useRef, useState } from 'react';
import {
  countShown, IDLE_DAYS, pendingReminders, remainingToday, reminderKey, type Reminder, type ReminderMemory,
} from '@/lib/reminders';
import { remindersItem, settingsItem } from '@/lib/storage';
import { iconUrl } from '@/lib/steam';
import { estadoOfKind, playingEstado } from '@/lib/taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from '@/lib/types';
import { useI18n } from '@/components/i18n';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  /** Biblioteca cargada y sin sincronización en curso. */
  active: boolean;
  onUpdate: (appid: number, patch: Partial<Tracking>) => Promise<void>;
}

const DAY = 86400_000;
const UNDO_MS = 5000;

/**
 * Recordatorio de estado: un toast chico, uno por vez y como máximo unos pocos por día.
 * Nunca cambia nada solo: cada cambio sale de un click y se puede deshacer.
 */
export function ReminderToast({ library, games, tracking, taxonomy, active, onUpdate }: Props) {
  const { t, tn, rich } = useI18n();
  const [enabled, setEnabled] = useState(true);
  const [chosen, setChosen] = useState<string | undefined>();
  const [memory, setMemory] = useState<ReminderMemory | null>(null);
  const [current, setCurrent] = useState<Reminder | null>(null);
  const [done, setDone] = useState<{ appid: number; kind: Reminder['kind']; prev: string; next: string } | null>(null);
  // La × cierra los recordatorios por esta visita; lo ya mostrado en esta visita no se repite.
  const [closed, setClosed] = useState(false);
  const seen = useRef(new Set<string>());
  const undoTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    settingsItem.getValue().then((s) => { setEnabled(s.reminders !== false); setChosen(s.playingEstado); });
    const off = settingsItem.watch((s) => { setEnabled(s?.reminders !== false); setChosen(s?.playingEstado); });
    remindersItem.getValue().then(setMemory);
    return () => { off(); window.clearTimeout(undoTimer.current); };
  }, []);

  const playing = playingEstado(taxonomy, chosen);
  const saveMemory = async (m: ReminderMemory) => { setMemory(m); await remindersItem.setValue(m); };

  // Elige el próximo cuando no hay nada en pantalla.
  useEffect(() => {
    if (!active || !enabled || closed || current || done || !memory || !playing) return;
    const now = Date.now();
    if (!remainingToday(memory, now)) return;
    const next = pendingReminders({ library, tracking, taxonomy, games, playing, memory, now })
      .find((r) => !seen.current.has(reminderKey(r)));
    if (!next) return;
    seen.current.add(reminderKey(next));
    setCurrent(next);
    void saveMemory(countShown(memory, now));
  }, [active, enabled, closed, current, done, memory, playing, library, tracking, taxonomy, games]);

  if (!enabled || !playing || (!current && !done)) return null;

  const name = (appid: number) => games[appid]?.name ?? String(appid);
  const icon = (appid: number) => {
    const hash = games[appid]?.icon;
    return hash ? <img className="toast-icon" src={iconUrl(appid, hash)} alt="" width={32} height={32} /> : <span className="toast-icon" />;
  };

  /** Respuesta "no": no vuelve a preguntar hasta que haya actividad nueva (A) o pasen otros días (B). */
  const silence = async (r: { appid: number; kind: Reminder['kind'] }) => {
    const m = memory!;
    const lp = library[r.appid]?.lastPlayed ?? 0;
    await saveMemory(r.kind === 'started'
      ? { ...m, answered: { ...m.answered, [reminderKey(r)]: lp } }
      : { ...m, until: { ...m.until, [r.appid]: Date.now() + IDLE_DAYS * DAY } });
  };

  const move = async (r: Reminder, estado: string) => {
    const prev = tracking[r.appid]?.estado ?? '';
    await onUpdate(r.appid, { estado });
    setCurrent(null);
    setDone({ appid: r.appid, kind: r.kind, prev, next: estado });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setDone(null), UNDO_MS);
  };

  const no = async (r: Reminder) => { await silence(r); setCurrent(null); };

  const undo = async () => {
    if (!done) return;
    window.clearTimeout(undoTimer.current);
    await onUpdate(done.appid, { estado: done.prev });
    // Deshacer cuenta como "no": no se vuelve a preguntar por la misma actividad.
    await silence(done);
    setDone(null);
  };

  const close = () => { window.clearTimeout(undoTimer.current); setClosed(true); setCurrent(null); setDone(null); };

  if (done) {
    return (
      <aside className="toast" role="status">
        {icon(done.appid)}
        <div className="toast-body">
          <p>✓ {rich('reminders.moved', { game: name(done.appid), estado: done.next })}</p>
          <div className="toast-actions single">
            <button className="ghost" onClick={undo}>{t('common.undo')}</button>
          </div>
        </div>
        <button className="toast-close" onClick={close} aria-label={t('common.close')}>✕</button>
      </aside>
    );
  }

  const r = current!;
  const when = r.days === 0 ? t('reminders.today') : r.days === 1 ? t('reminders.yesterday') : t('reminders.daysAgo', { n: r.days });
  // Tiempo sin abrirlo: días hasta dos meses, después meses y desde el año, años.
  const span = r.days < 60 ? t('reminders.span.days', { n: r.days })
    : r.days < 365 ? t('reminders.span.months', { n: Math.floor(r.days / 30) })
    : tn('reminders.span.years', Math.floor(r.days / 365));
  const answers = (['finished', 'paused', 'dropped'] as const)
    .map((k) => estadoOfKind(taxonomy, k)).filter((e): e is string => !!e && e !== playing);

  return (
    <aside className="toast" role="status" aria-label={t('reminders.label')}>
      {icon(r.appid)}
      <div className="toast-body">
        {r.kind === 'started' ? (
          <>
            <p>{rich(r.isNew ? 'reminders.new' : 'reminders.started', { game: name(r.appid), when, estado: playing })}</p>
            <div className="toast-actions confirm-row">
              <button onClick={() => move(r, playing)}>{t('reminders.moveTo', { estado: playing })}</button>
              <button className="ghost" onClick={() => no(r)} title={t('reminders.noHelp')}>{t('common.no')}</button>
            </div>
          </>
        ) : (
          <>
            <p>{rich('reminders.idle', { game: name(r.appid), span, estado: playing })}</p>
            {/* Las respuestas en columnas iguales; "Sigo jugando" (la opción de no cambiar) abajo, a lo ancho y en gris. */}
            <div className="toast-actions" style={{ '--cols': answers.length || 1 } as React.CSSProperties}>
              {answers.length ? answers.map((e) => (
                <button key={e} onClick={() => move(r, e)} title={e}>{e}</button>
              )) : (
                <select defaultValue="" onChange={(ev) => ev.target.value && move(r, ev.target.value)} aria-label={t('reminders.moveToAny')}>
                  <option value="" disabled>{t('reminders.moveToAny')}</option>
                  {taxonomy.estados.filter((e) => e.name !== playing).map((e) => <option key={e.name}>{e.name}</option>)}
                </select>
              )}
              <button className="ghost span-all" onClick={() => no(r)} title={t('reminders.keepHelp', { n: IDLE_DAYS })}>{t('reminders.keep')}</button>
            </div>
          </>
        )}
      </div>
      <button className="toast-close" onClick={close} aria-label={t('reminders.later')} title={t('reminders.later')}>✕</button>
    </aside>
  );
}
