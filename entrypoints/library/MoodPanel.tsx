import { useEffect, useRef, useState } from 'react';
import {
  candidates, DEFAULT_MOODS, markShown, pickFresh, pickVaried, steamRunUrl, storeUrl, type CustomMood, type Mood, type Pick, type Reason, type TimeSlot,
} from '@/lib/mood';
import { customMoodsItem, moodFeedbackItem, settingsItem, shownItem, snoozedItem } from '@/lib/storage';
import { foundSummary, type ChatRequest, type Found } from '@/lib/chatBot';
import { pendingSet, playingEstado } from '@/lib/taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from '@/lib/types';
import { useI18n, type I18n } from '@/components/i18n';
import { Tip } from '@/components/Tip';
import { GameChat } from './GameChat';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  tagNames: Record<number, string>;
  onUpdate: (appid: number, patch: Partial<Tracking>) => Promise<void>;
  /** Asistente activado: el chip "Contame" reemplaza a "Sorprendeme". */
  chatEnabled: boolean;
  chatOpen: boolean;
  onChatOpenChange: (open: boolean) => void;
}

const TIMES: TimeSlot[] = ['corto', 'sesion', 'largo'];
const SNOOZE_DAYS = 7;
/** Cartas por mano: 4 llenan la fila ancha y quedan 2×2 en ventanas medianas (con 3 quedaba una sola abajo). */
const CARDS = 4;

/** "Reducir movimiento" del sistema: con eso activo, las cartas salen ya reveladas. */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Nombre visible de un mood: el propio, "Tu pedido" (chat) o el del diccionario. */
export function moodName({ t }: { t: I18n['t'] }, m: Mood): string {
  if (m.label) return m.label;
  if (m.id === 'chat') return t('mood.chat');
  return t(`mood.${m.id}` as 'mood.relajado');
}

/** Texto de una razón de sugerencia en el idioma de la interfaz. */
function reasonText({ t, locale }: I18n, r: Reason, mood: Mood): string {
  switch (r.kind) {
    case 'moodTags': return `${moodName({ t }, mood)}: ${r.tags.join(', ')}`;
    case 'reviews': return t('mood.reason.reviews', { percent: r.percent, count: r.count.toLocaleString(locale) });
    case 'likeYourFavorites': return t('mood.reason.likeYourFavorites');
    case 'shortSession': return t('mood.reason.shortSession');
    case 'longSession': return t('mood.reason.longSession');
    case 'inState': return t('mood.reason.inState', { estado: r.estado });
    case 'neverStarted': return t('mood.reason.neverStarted');
  }
}

export function MoodPanel({ library, games, tracking, taxonomy, tagNames, onUpdate, chatEnabled, chatOpen, onChatOpenChange }: Props) {
  const i = useI18n();
  const { t, rich } = i;
  const [mood, setMood] = useState<Mood>(DEFAULT_MOODS[0]!);
  const [time, setTime] = useState<TimeSlot>('sesion');
  const [rol, setRol] = useState('');
  const [deckOnly, setDeckOnly] = useState(false);
  const [includeFamily, setIncludeFamily] = useState(true);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [rest, setRest] = useState<Pick[]>([]);
  const [played, setPlayed] = useState<number | null>(null);
  // Minijuego de cartas: las sugerencias salen boca abajo y se revelan con un click.
  const [cardSetting, setCardSetting] = useState(true);
  const [chosenPlaying, setChosenPlaying] = useState<string | undefined>();
  const [hideVr, setHideVr] = useState(false);
  const [customMoods, setCustomMoods] = useState<CustomMood[]>([]);
  const reducedMotion = useReducedMotion();
  const cardGame = cardSetting && !reducedMotion;
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [deal, setDeal] = useState(0);
  const revealTimers = useRef<number[]>([]);
  const cardRefs = useRef(new Map<number, HTMLElement>());
  const clearRevealTimers = () => { revealTimers.current.forEach((id) => window.clearTimeout(id)); revealTimers.current = []; };

  useEffect(() => {
    settingsItem.getValue().then((s) => { setCardSetting(s.cardGame !== false); setChosenPlaying(s.playingEstado); setHideVr(s.hideVr === true); });
    const off = settingsItem.watch((s) => { setCardSetting(s?.cardGame !== false); setChosenPlaying(s?.playingEstado); setHideVr(s?.hideVr === true); });
    customMoodsItem.getValue().then(setCustomMoods);
    const offMoods = customMoodsItem.watch((v) => setCustomMoods(v ?? []));
    return () => { off(); offMoods(); clearRevealTimers(); };
  }, []);

  /** Mood que pidió el chat: cuando salgan sus cartas, se dan vuelta solas y se le cuenta al chat. */
  const chatMood = useRef<Mood | null>(null);
  /** Juegos que el pedido del chat deja afuera ("parecido a X" no repite X). */
  const exclude = useRef<number[]>([]);
  const [found, setFound] = useState<{ f: Found; seq: number } | null>(null);

  /** Mood elegido a mano (fila de moods): sin exclusiones del chat. */
  const pickMood = (m: Mood) => { exclude.current = []; chatMood.current = null; setMood(m); };
  const fromChat = (m: Mood, tm?: TimeSlot, ex: number[] = []) => {
    exclude.current = ex;
    chatMood.current = m;
    setMood(m);
    if (tm) setTime(tm);
  };
  const chatAgain = () => { chatMood.current = mood; void suggest(mood, time, true); };

  const removeMood = async (m: CustomMood) => {
    await customMoodsItem.setValue((await customMoodsItem.getValue()).filter((x) => x.id !== m.id));
    if (mood.id === m.id) pickMood(DEFAULT_MOODS[0]!);
  };

  // Sugiere al abrir la pestaña y cada vez que cambia el mood o un filtro.
  useEffect(() => { void suggest(); }, [mood, time, rol, deckOnly, includeFamily, hideVr]);

  /**
   * Reparte una mano. `renew` (Renovar): no repite lo que salió hace poco y las cartas se dan vuelta solas;
   * la primera mano de cada mood sale boca abajo.
   */
  const suggest = async (m = mood, tm = time, renew = false) => {
    const [snoozed, fb, shown] = await Promise.all([snoozedItem.getValue(), moodFeedbackItem.getValue(), shownItem.getValue()]);
    const now = Date.now();
    const list = candidates(
      {
        library, games, tracking, tagNames, pending: pendingSet(taxonomy), snoozed, shown, now,
        blocked: new Set(fb[m.id]?.blocked ?? []), liked: new Set(fb[m.id]?.liked ?? []),
      },
      { mood: m, time: tm, rol: rol || undefined, deckOnly, includeFamily, hideVr, exclude: new Set(exclude.current) },
    );
    const chosen = renew ? pickFresh(list, CARDS, shown, now, m.id === 'sorpresa' ? 30 : 12) : pickVaried(list, CARDS, m.id === 'sorpresa' ? 30 : 10);
    void shownItem.setValue(markShown(shown, chosen.map((p) => p.appid), now));
    const ids = new Set(chosen.map((p) => p.appid));
    clearRevealTimers();
    setRevealed(new Set());
    setDeal((d) => d + 1);
    setPicks(chosen);
    setRest(list.filter((p) => !ids.has(p.appid)));
    setPlayed(null);
    const fromChatNow = chatMood.current === m;
    // Renovar o pedido del chat: las cartas se dan vuelta solas, una tras otra.
    if (renew || fromChatNow) {
      chosen.forEach((p, n) => revealTimers.current.push(window.setTimeout(() => setRevealed((s) => new Set(s).add(p.appid)), 450 + n * 220)));
    }
    if (fromChatNow) {
      chatMood.current = null;
      setFound((f) => ({ f: foundSummary(chosen), seq: (f?.seq ?? 0) + 1 }));
    }
  };

  /** Reemplaza una tarjeta por otra del resto (variada). La nueva llega ya revelada. */
  const replace = async (appid: number) => {
    const shown = await shownItem.getValue();
    const now = Date.now();
    const [next] = pickFresh(rest, 1, shown, now);
    if (next) void shownItem.setValue(markShown(shown, [next.appid], now));
    setPicks((cur) => (cur ?? []).flatMap((p) => (p.appid !== appid ? [p] : next ? [next] : [])));
    if (next) {
      setRest((r) => r.filter((p) => p.appid !== next.appid));
      setRevealed((s) => new Set(s).add(next.appid));
    }
  };

  const isRevealed = (appid: number) => !cardGame || revealed.has(appid);
  const hiddenCards = (picks ?? []).filter((p) => !isRevealed(p.appid));

  /** Da vuelta una carta y lleva el foco a su botón Jugar (para seguir con el teclado). */
  const reveal = (appid: number, focus = false) => {
    setRevealed((s) => new Set(s).add(appid));
    if (focus) window.setTimeout(() => cardRefs.current.get(appid)?.querySelector<HTMLElement>('.card-front .actions .btn')?.focus(), 60);
  };

  /** Para los impacientes: da vuelta las que faltan, una tras otra. */
  const revealAll = () => {
    clearRevealTimers();
    hiddenCards.forEach((p, n) => {
      revealTimers.current.push(window.setTimeout(() => reveal(p.appid), n * 120));
    });
  };

  const feedback = async (appid: number, kind: 'blocked' | 'liked') => {
    const fb = await moodFeedbackItem.getValue();
    const cur = fb[mood.id] ?? { blocked: [], liked: [] };
    if (!cur[kind].includes(appid)) cur[kind].push(appid);
    await moodFeedbackItem.setValue({ ...fb, [mood.id]: cur });
  };

  const snooze = async (appid: number) => {
    const s = await snoozedItem.getValue();
    await snoozedItem.setValue({ ...s, [appid]: Date.now() + SNOOZE_DAYS * 86400_000 });
    void replace(appid);
  };

  /** Estado "en curso" de esta taxonomía (En curso / In progress), si existe. */
  const inProgress = playingEstado(taxonomy, chosenPlaying);
  const played_ = (min: number) => (min ? t('mood.hoursPlayed', { n: (min / 60).toFixed(1) }) : t('mood.notStarted'));

  const iconTip = (label: string, help?: string) => (help ? <><b>{label}</b><br />{help}</> : label);
  const total = (picks?.length ?? 0) + rest.length;

  return (
    <section className={`mood ${chatEnabled && chatOpen ? 'chat-open' : ''}`}>
      <nav className="chips mood-chips" aria-label={t('mood.pick')}>
        {DEFAULT_MOODS.filter((m) => !(chatEnabled && m.id === 'sorpresa')).map((m) => (
          <button key={m.id} className={m.id === mood.id ? 'on' : ''} aria-pressed={m.id === mood.id} onClick={() => pickMood(m)}>
            <span className="emoji" aria-hidden="true">{m.emoji}</span>{moodName(i, m)}
          </button>
        ))}
        {customMoods.map((m) => (
          <span key={m.id} className={`chip-custom ${m.id === mood.id ? 'on' : ''}`}>
            <button className="chip-pick" aria-pressed={m.id === mood.id} onClick={() => pickMood(m)}>
              <span className="emoji" aria-hidden="true">{m.emoji}</span>{m.label}
            </button>
            <button className="chip-x" onClick={() => removeMood(m)} aria-label={t('bot.removeMood', { name: m.label })}
              title={t('bot.removeMood', { name: m.label })}>✕</button>
          </span>
        ))}
        {chatEnabled && (
          <button className={`chat-chip ${chatOpen ? 'on' : ''}`} aria-expanded={chatOpen} onClick={() => onChatOpenChange(!chatOpen)}
            title={t('bot.chipHelp')}>
            <span className="emoji" aria-hidden="true">💬</span>{t('bot.chip')}
          </button>
        )}
      </nav>

      <div className="filters mood-filters">
        <div className="seg" role="group" aria-label={t('mood.time')}>
          {TIMES.map((v) => (
            <button key={v} className={time === v ? 'on' : ''} aria-pressed={time === v} onClick={() => setTime(v)}>{t(`mood.time.${v}`)}</button>
          ))}
        </div>
        <select value={rol} onChange={(e) => setRol(e.target.value)} aria-label={t('mood.anyRole')}>
          <option value="">{t('mood.anyRole')}</option>
          {taxonomy.roles.map((r) => <option key={r.name} title={r.desc}>{r.name}</option>)}
        </select>
        <button className={`chip ${deckOnly ? 'on' : ''}`} aria-pressed={deckOnly} onClick={() => setDeckOnly((v) => !v)}
          title={t('mood.deckHelp')}>Steam Deck</button>
        <button className={`chip ${includeFamily ? 'on' : ''}`} aria-pressed={includeFamily} onClick={() => setIncludeFamily((v) => !v)}
          title={t('mood.familyHelp')}>{t('mood.family')}</button>
        <span className="spacer" />
        {hiddenCards.length > 0 && (
          <button className="ghost reveal-all" onClick={revealAll}>✨ {t('mood.revealAll')}</button>
        )}
        <button className="ghost" onClick={() => { chatMood.current = null; void suggest(mood, time, true); }} title={t('mood.othersHelp')}>🔄 {t('mood.others')}</button>
      </div>

      <div className="mood-body">
      {chatEnabled && (
        <div className="chat-anchor">
          <GameChat library={library} games={games} tagNames={tagNames} open={chatOpen} onClose={() => onChatOpenChange(false)}
            found={found} onRequest={(r: ChatRequest) => fromChat(r.mood, r.time, r.exclude)} onAgain={chatAgain}
            onMood={(m) => fromChat(m)} onSaved={(m) => pickMood(m)} />
        </div>
      )}

      <div className="mood-main">
      {picks && picks.length > 0 && (
        <p className="chips-showing muted">
          {rich('mood.showing', { mood: `${mood.emoji} ${moodName(i, mood)}`, time: t(`mood.time.${time}`), n: picks.length, total })}
        </p>
      )}
      {picks && !picks.length && <p className="status">{rich('mood.empty')}</p>}

      <div className={`cards ${cardGame ? 'game' : ''}`} key={deal}>
        {picks?.map((p, n) => {
          const open = isRevealed(p.appid);
          return (
          <article key={p.appid} ref={(el) => { if (el) cardRefs.current.set(p.appid, el); else cardRefs.current.delete(p.appid); }}
            className={`card ${cardGame ? 'flip' : ''} ${open ? 'open' : ''}`} style={{ '--i': n } as React.CSSProperties}>
            {cardGame && (
              <button className="card-back" onClick={() => reveal(p.appid, true)} aria-label={t('mood.revealCard', { n: n + 1 })}
                tabIndex={open ? -1 : 0} aria-hidden={open || undefined}>
                <span className="card-back-emoji" aria-hidden="true">{mood.emoji}</span>
                <span className="card-back-q" aria-hidden="true">?</span>
                <span className="card-back-hint">{t('mood.cardBack')}</span>
              </button>
            )}
            <div className="card-front" inert={!open || undefined} aria-hidden={!open || undefined}>
            <img src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${p.appid}/header.jpg`} alt="" />
            <div className="card-body">
              <h3>
                <span className="card-title">{p.name}</span>
                <Tip text={t('mood.affinityHelp')} align="right">
                  <span className="score" tabIndex={0}>{t('mood.affinity', { n: Math.min(100, p.score) })}</span>
                </Tip>
              </h3>
              <p className="card-meta">
                <span className="muted">{played_(p.minutes)}</span>
                <span className="pill static">{p.estado || t('common.unclassified')}</span>
              </p>
              <ul className="reasons">{p.reasons.map((r) => { const s = reasonText(i, r, mood); return <li key={s}>{s}</li>; })}</ul>
              {played === p.appid && inProgress && p.estado !== inProgress ? (
                <div className="confirm">
                  {rich('mood.moveToInProgress', { estado: inProgress })}
                  <button className="small" onClick={async () => { await onUpdate(p.appid, { estado: inProgress }); setPlayed(null); }}>{t('common.yes')}</button>
                  <button className="ghost small" onClick={() => setPlayed(null)}>{t('common.no')}</button>
                </div>
              ) : (
                <div className="actions">
                  <a className="btn play" href={steamRunUrl(p.appid)} title={t('mood.playHelp')}
                    onClick={() => { feedback(p.appid, 'liked'); setPlayed(p.appid); }}>▶ {t('mood.play')}</a>
                  <div className="card-icons">
                    <Tip text={iconTip(t('mood.store'), t('mood.storeHelp'))}>
                      <a className="icon-btn" href={storeUrl(p.appid)} target="_blank" aria-label={t('mood.store')}>🛒</a>
                    </Tip>
                    <Tip text={iconTip(t('mood.another'), t('mood.anotherHelp'))}>
                      <button className="icon-btn" onClick={() => void replace(p.appid)} aria-label={t('mood.another')}>🎲</button>
                    </Tip>
                    <Tip text={iconTip(t('mood.snooze', { n: SNOOZE_DAYS }), t('mood.snoozeHelp', { n: SNOOZE_DAYS }))} align="right">
                      <button className="icon-btn" onClick={() => snooze(p.appid)} aria-label={t('mood.snooze', { n: SNOOZE_DAYS })}>⏰</button>
                    </Tip>
                    <Tip text={iconTip(t('mood.block'), t('mood.blockHelp'))} align="right">
                      <button className="icon-btn" onClick={() => { feedback(p.appid, 'blocked'); void replace(p.appid); }} aria-label={t('mood.block')}>🚫</button>
                    </Tip>
                  </div>
                </div>
              )}
            </div>
            </div>
          </article>
          );
        })}
      </div>
      </div>
      </div>
    </section>
  );
}
