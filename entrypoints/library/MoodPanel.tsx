import { useEffect, useRef, useState } from 'react';
import {
  candidates, DEFAULT_MOODS, pickVaried, steamRunUrl, storeUrl, type Mood, type Pick, type Reason, type TimeSlot,
} from '@/lib/mood';
import { moodFeedbackItem, settingsItem, snoozedItem } from '@/lib/storage';
import { pendingSet, playingEstado } from '@/lib/taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from '@/lib/types';
import { useI18n, type I18n } from '@/components/i18n';
import { Tip } from '@/components/Tip';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  tagNames: Record<number, string>;
  onUpdate: (appid: number, patch: Partial<Tracking>) => Promise<void>;
}

const TIMES: TimeSlot[] = ['corto', 'sesion', 'largo'];
const SNOOZE_DAYS = 7;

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

/** Texto de una razón de sugerencia en el idioma de la interfaz. */
function reasonText({ t, locale }: I18n, r: Reason): string {
  switch (r.kind) {
    case 'moodTags': return `${t(`mood.${r.mood}`)}: ${r.tags.join(', ')}`;
    case 'reviews': return t('mood.reason.reviews', { percent: r.percent, count: r.count.toLocaleString(locale) });
    case 'likeYourFavorites': return t('mood.reason.likeYourFavorites');
    case 'shortSession': return t('mood.reason.shortSession');
    case 'longSession': return t('mood.reason.longSession');
    case 'inState': return t('mood.reason.inState', { estado: r.estado });
    case 'neverStarted': return t('mood.reason.neverStarted');
  }
}

export function MoodPanel({ library, games, tracking, taxonomy, tagNames, onUpdate }: Props) {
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
    return () => { off(); clearRevealTimers(); };
  }, []);

  // Sugiere al abrir la pestaña y cada vez que cambia el mood o un filtro.
  useEffect(() => { void suggest(); }, [mood, time, rol, deckOnly, includeFamily, hideVr]);

  const suggest = async (m = mood, tm = time) => {
    const [snoozed, fb] = await Promise.all([snoozedItem.getValue(), moodFeedbackItem.getValue()]);
    const list = candidates(
      {
        library, games, tracking, tagNames, pending: pendingSet(taxonomy), snoozed, now: Date.now(),
        blocked: new Set(fb[m.id]?.blocked ?? []), liked: new Set(fb[m.id]?.liked ?? []),
      },
      { mood: m, time: tm, rol: rol || undefined, deckOnly, includeFamily, hideVr },
    );
    const chosen = pickVaried(list, 3, m.id === 'sorpresa' ? 30 : 10);
    const ids = new Set(chosen.map((p) => p.appid));
    clearRevealTimers();
    setRevealed(new Set());
    setDeal((d) => d + 1);
    setPicks(chosen);
    setRest(list.filter((p) => !ids.has(p.appid)));
    setPlayed(null);
  };

  /** Reemplaza una tarjeta por otra del resto (variada). La nueva llega ya revelada. */
  const replace = (appid: number) => {
    const [next] = pickVaried(rest, 1, 10);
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
    replace(appid);
  };

  /** Estado "en curso" de esta taxonomía (En curso / In progress), si existe. */
  const inProgress = playingEstado(taxonomy, chosenPlaying);
  const played_ = (min: number) => (min ? t('mood.hoursPlayed', { n: (min / 60).toFixed(1) }) : t('mood.notStarted'));

  return (
    <section className="mood">
      <div className="mood-row">
        {DEFAULT_MOODS.map((m) => (
          <button key={m.id} className={`mood-btn ${m.id === mood.id ? 'on' : ''}`} onClick={() => setMood(m)}>
            <span className="emoji">{m.emoji}</span>{t(`mood.${m.id}`)}
          </button>
        ))}
      </div>
      <div className="filters">
        <span className="muted">{t('mood.time')}</span>
        {TIMES.map((v) => (
          <button key={v} className={`chip ${time === v ? 'on' : ''}`} onClick={() => setTime(v)}>{t(`mood.time.${v}`)}</button>
        ))}
        <span className="sep" />
        <select value={rol} onChange={(e) => setRol(e.target.value)}>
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
        <button className="ghost" onClick={() => suggest()} title={t('mood.othersHelp')}>🎲 {t('mood.others')}</button>
      </div>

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
              <p className="muted">{played_(p.minutes)} · {p.estado || t('common.unclassified')}</p>
              <ul>{p.reasons.map((r) => { const s = reasonText(i, r); return <li key={s}>{s}</li>; })}</ul>
              {played === p.appid && inProgress && p.estado !== inProgress ? (
                <div className="confirm">
                  {rich('mood.moveToInProgress', { estado: inProgress })}
                  <button className="small" onClick={async () => { await onUpdate(p.appid, { estado: inProgress }); setPlayed(null); }}>{t('common.yes')}</button>
                  <button className="ghost small" onClick={() => setPlayed(null)}>{t('common.no')}</button>
                </div>
              ) : (
                <div className="actions">
                  <div className="actions-main">
                    <a className="btn" href={steamRunUrl(p.appid)} title={t('mood.playHelp')}
                      onClick={() => { feedback(p.appid, 'liked'); setPlayed(p.appid); }}>▶ {t('mood.play')}</a>
                    <a className="btn ghost" href={storeUrl(p.appid)} target="_blank">{t('mood.store')}</a>
                  </div>
                  <div className="actions-more">
                    <button className="ghost small" onClick={() => replace(p.appid)} title={t('mood.anotherHelp')}>{t('mood.another')}</button>
                    <button className="ghost small" onClick={() => snooze(p.appid)} title={t('mood.snoozeHelp', { n: SNOOZE_DAYS })}>{t('mood.snooze', { n: SNOOZE_DAYS })}</button>
                    <button className="ghost small" onClick={() => { feedback(p.appid, 'blocked'); replace(p.appid); }} title={t('mood.blockHelp')}>{t('mood.block')}</button>
                  </div>
                </div>
              )}
            </div>
            </div>
          </article>
          );
        })}
      </div>
    </section>
  );
}
