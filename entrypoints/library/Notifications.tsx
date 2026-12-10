import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  IDLE_DAYS, markSeen, pendingReminders, REMINDERS_MAX, reminderKey, unseenReminders, type Reminder, type ReminderMemory,
} from '@/lib/reminders';
import { remindersItem, settingsItem } from '@/lib/storage';
import { playingEstado } from '@/lib/taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from '@/lib/types';
import { useI18n } from '@/components/i18n';
import { MovedCard, ReminderCard } from './ReminderCard';

// Centro de notificaciones de la biblioteca: una campanita abajo a la derecha con las que no leíste.
// Cada aviso nuevo salta unos segundos como toast y queda en la pila; al hacer click se abre la pila completa.
// Las sugerencias de estado también viven acá: nunca cambian nada solas (cada cambio sale de un click).

/** Botón del aviso: un link (`href`) o una acción (`onClick`, que además cierra el aviso). */
export interface NoticeAction { label: string; href?: string; onClick?: () => void }
export type Notify = (text: string, opts?: { error?: boolean; action?: NoticeAction }) => void;
interface Notice { id: number; text: string; error?: boolean; action?: NoticeAction; read: boolean }

const Ctx = createContext<{ notices: Notice[]; setNotices: React.Dispatch<React.SetStateAction<Notice[]>>; notify: Notify }>({
  notices: [], setNotices: () => {}, notify: () => {},
});

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const nextId = useRef(1);
  const notify = useCallback<Notify>((text, opts = {}) => {
    const id = nextId.current++;
    // La más nueva primero. Un mismo texto repetido (p.ej. sincronizar dos veces) reemplaza al anterior.
    setNotices((list) => [{ id, text, ...opts, read: false }, ...list.filter((n) => n.text !== text)]);
  }, []);
  const value = useMemo(() => ({ notices, setNotices, notify }), [notices, notify]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useNotify = () => useContext(Ctx).notify;

const DAY = 86400_000;
const POP_MS = 6000;
const UNDO_MS = 8000;

type Pop = { type: 'notice'; id: number } | { type: 'reminder'; key: string } | { type: 'done'; appid: number };
interface Done { appid: number; kind: Reminder['kind']; prev: string; next: string }

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  /** Biblioteca cargada y sin sincronización en curso: recién ahí se calculan las sugerencias. */
  active: boolean;
  /** Sincronizando: la campanita gira. */
  busy: boolean;
  onUpdate: (appid: number, patch: Partial<Tracking>) => Promise<void>;
}

export function NotificationCenter({ library, games, tracking, taxonomy, active, busy, onUpdate }: Props) {
  const { t } = useI18n();
  const { notices, setNotices } = useContext(Ctx);
  const [open, setOpen] = useState(false);
  const [pop, setPop] = useState<Pop | null>(null);
  const [hover, setHover] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLElement>(null);

  // ---- Sugerencias de estado ----
  const [enabled, setEnabled] = useState(true);
  const [chosen, setChosen] = useState<string | undefined>();
  const [memory, setMemory] = useState<ReminderMemory | null>(null);
  /** "Ahora no": ocultas por esta visita. */
  const [later, setLater] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<Done[]>([]);
  /** Las que ya saltaron en esta visita (cada una salta una sola vez). */
  const popped = useRef(new Set<string>());
  const timers = useRef<number[]>([]);

  useEffect(() => {
    settingsItem.getValue().then((s) => { setEnabled(s.reminders !== false); setChosen(s.playingEstado); });
    const off = settingsItem.watch((s) => { setEnabled(s?.reminders !== false); setChosen(s?.playingEstado); });
    remindersItem.getValue().then(setMemory);
    return () => { off(); timers.current.forEach((id) => window.clearTimeout(id)); };
  }, []);

  const playing = playingEstado(taxonomy, chosen);
  const saveMemory = async (m: ReminderMemory) => { setMemory(m); await remindersItem.setValue(m); };

  const all = useMemo(
    () => (active && enabled && playing && memory
      ? pendingReminders({ library, tracking, taxonomy, games, playing, memory, now: Date.now() }) : []),
    [active, enabled, playing, memory, library, tracking, taxonomy, games],
  );
  const pending = useMemo(() => all.filter((r) => !later.has(reminderKey(r))).slice(0, REMINDERS_MAX), [all, later]);
  const unseen = memory ? unseenReminders(pending, memory, library) : [];
  const unread = notices.filter((n) => !n.read).length + unseen.length;

  // ---- Qué salta ----
  const lastNotice = useRef(0);
  useEffect(() => {
    const newest = notices[0];
    if (!newest || newest.id <= lastNotice.current) return;
    lastNotice.current = newest.id;
    if (!open) setPop({ type: 'notice', id: newest.id });
  }, [notices, open]);

  useEffect(() => {
    if (open || pop) return;
    const r = unseen.find((x) => !popped.current.has(reminderKey(x)));
    if (!r) return;
    popped.current.add(reminderKey(r));
    setPop({ type: 'reminder', key: reminderKey(r) });
  }, [unseen, open, pop]);

  // Se va solo a los pocos segundos (no mientras el mouse está encima) y queda en la pila.
  useEffect(() => {
    if (!pop || hover) return;
    const id = window.setTimeout(() => setPop(null), POP_MS);
    return () => window.clearTimeout(id);
  }, [pop, hover]);

  // ---- La pila ----
  // Abierta: todo lo que se ve cuenta como leído.
  useEffect(() => {
    if (!open) return;
    if (notices.some((n) => !n.read)) setNotices((list) => list.map((n) => ({ ...n, read: true })));
    if (memory && unseen.length) void saveMemory(markSeen(memory, all, library));
  }, [open, notices, unseen.length]);

  // Cerrar solo esconde la pila: un aviso se borra con su ✕ o con "Limpiar todo".
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open, close]);

  // Al abrir, se ve lo más nuevo (abajo, junto a la campanita).
  useEffect(() => { if (open && stack.current) stack.current.scrollTop = stack.current.scrollHeight; }, [open]);

  const toggle = () => { if (open) close(); else { setPop(null); setOpen(true); } };

  // ---- Respuestas a las sugerencias ----
  /** "No": no vuelve a preguntar hasta que haya actividad nueva (A) o pasen otros días (B). */
  const silence = async (r: { appid: number; kind: Reminder['kind'] }) => {
    const m = memory!;
    const lp = library[r.appid]?.lastPlayed ?? 0;
    await saveMemory(r.kind === 'started'
      ? { ...m, answered: { ...m.answered, [reminderKey(r)]: lp } }
      : { ...m, until: { ...m.until, [r.appid]: Date.now() + IDLE_DAYS * DAY } });
  };
  const dropDone = (appid: number) => {
    setDone((list) => list.filter((d) => d.appid !== appid));
    setPop((p) => (p?.type === 'done' && p.appid === appid ? null : p));
  };
  const move = async (r: Reminder, estado: string) => {
    const prev = tracking[r.appid]?.estado ?? '';
    await onUpdate(r.appid, { estado });
    setDone((list) => [{ appid: r.appid, kind: r.kind, prev, next: estado }, ...list.filter((d) => d.appid !== r.appid)]);
    setPop((p) => (p?.type === 'reminder' && p.key === reminderKey(r) ? { type: 'done', appid: r.appid } : p));
    timers.current.push(window.setTimeout(() => dropDone(r.appid), UNDO_MS));
  };
  const undo = async (d: Done) => {
    await onUpdate(d.appid, { estado: d.prev });
    await silence(d); // deshacer cuenta como "no": no se vuelve a preguntar por la misma actividad
    dropDone(d.appid);
  };
  const hideForNow = (r: Reminder) => {
    setLater((s) => new Set(s).add(reminderKey(r)));
    setPop((p) => (p?.type === 'reminder' && p.key === reminderKey(r) ? null : p));
  };

  // ---- Dibujo ----
  const reminderCard = (r: Reminder) => (
    <ReminderCard key={reminderKey(r)} r={r} games={games} taxonomy={taxonomy} playing={playing!}
      onMove={(e) => void move(r, e)} onNo={() => void silence(r)} onLater={() => hideForNow(r)} />
  );
  const doneCard = (d: Done) => (
    <MovedCard key={`done-${d.appid}`} appid={d.appid} estado={d.next} games={games} onUndo={() => void undo(d)} onClose={() => dropDone(d.appid)} />
  );
  const noticeCard = (n: Notice, onClose: () => void) => (
    <div key={n.id} className={`toast msg ${n.error ? 'error' : ''}`} role={n.error ? 'alert' : 'status'}>
      <span className="msg-mark" aria-hidden="true">{n.error ? '!' : 'i'}</span>
      <div className="toast-body">
        <p>{n.text}</p>
        {n.action?.onClick ? (
          <button className="small" onClick={() => { n.action!.onClick!(); onClose(); removeNotice(n.id); }}>{n.action.label}</button>
        ) : n.action?.href ? (
          <a className="btn small" href={n.action.href} target="_blank" rel="noreferrer">{n.action.label}</a>
        ) : null}
      </div>
      <button className="toast-close" onClick={onClose} aria-label={t('common.close')}>✕</button>
    </div>
  );
  const removeNotice = (id: number) => setNotices((list) => list.filter((n) => n.id !== id));
  /** Borra los avisos; las sugerencias sin responder se esconden hasta la próxima visita (como su ✕). */
  const clearAll = () => {
    setNotices([]);
    setDone([]);
    setLater((s) => new Set([...s, ...all.map(reminderKey)])); // todas, también las que pasaban del tope
  };

  let popNode: ReactNode = null;
  if (pop?.type === 'notice') {
    const n = notices.find((x) => x.id === pop.id);
    if (n) popNode = noticeCard(n, () => setPop(null));
  } else if (pop?.type === 'reminder') {
    const r = pending.find((x) => reminderKey(x) === pop.key);
    if (r) popNode = reminderCard(r);
  } else if (pop?.type === 'done') {
    const d = done.find((x) => x.appid === pop.appid);
    if (d) popNode = doneCard(d);
  }

  const showSuggestions = !!playing && (done.length > 0 || pending.length > 0);
  const label = busy ? t('sync.running') : t('notif.open', { n: unread });

  return (
    <div className="notif" ref={root}>
      {open && (
        // Una pila de globitos sueltos arriba de la campanita (sin panel de fondo). Lo más nuevo, más cerca de ella.
        <section className="notif-stack" ref={stack} aria-label={t('notif.title')}>
          {showSuggestions || notices.length ? (
            <>
              <button className="notif-clear" onClick={clearAll}>{t('notif.clear')}</button>
              {done.map(doneCard)}
              {pending.map(reminderCard)}
              {[...notices].reverse().map((n) => noticeCard(n, () => removeNotice(n.id)))}
            </>
          ) : (
            <div className="toast msg"><div className="toast-body"><p className="muted">{t('notif.empty')}</p></div></div>
          )}
        </section>
      )}
      {!open && popNode && (
        <div className="notif-pop" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>{popNode}</div>
      )}
      <button className={`notif-bell ${unread ? 'unread' : ''} ${busy ? 'busy' : ''} ${open ? 'on' : ''}`} onClick={toggle}
        aria-label={label} title={label} aria-expanded={open}>
        <BellIcon />
        {unread > 0 && <span className="notif-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
    </div>
  );
}

const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </svg>
);
