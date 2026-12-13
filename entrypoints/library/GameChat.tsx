import { useEffect, useMemo, useRef, useState } from 'react';
import { BOT_LIMITS, buildMood, conceptEmoji, conceptTime, interpret, type ChatRequest, type Found, type Term, type Understood } from '@/lib/chatBot';
import { QUIZ_COMPANY, QUIZ_STEPS, QUIZ_TIMES, QUIZ_VIBES, quizThemes, quizUnderstood, type QuizAnswers } from '@/lib/chatQuiz';
import { DEFAULT_MOODS, type CustomMood, type Mood } from '@/lib/mood';
import { customMoodsItem } from '@/lib/storage';
import type { GameMeta, LibraryEntry } from '@/lib/types';
import { useI18n, type I18n } from '@/components/i18n';
import type { MessageKey } from '@/lib/i18n';
import { moodName } from './MoodPanel';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tagNames: Record<number, string>;
  open: boolean;
  onClose: () => void;
  /** Pedido entendido: el panel lo usa como mood (con su tiempo y los juegos a excluir) y reparte cartas. */
  onRequest: (r: ChatRequest) => void;
  /** "Otras": repartir de nuevo con el mismo pedido. */
  onAgain: () => void;
  /** Un mood de la fila (por "sorprendeme" o desde los botones de "¿es algo de esto?"). */
  onMood: (m: Mood) => void;
  /** Mood guardado desde el chat: el panel lo selecciona. */
  onSaved: (m: CustomMood) => void;
  /** Lo que salió en las cartas después del último pedido (el chat lo cuenta). */
  found: { f: Found; seq: number } | null;
}

/** Botón rápido: manda ese texto, elige un mood o hace algo (las respuestas del cuestionario). */
type Quick = { label: string } | { mood: Mood } | { label: string; run: () => void };
interface Bubble { role: 'user' | 'bot'; text: React.ReactNode; request?: ChatRequest; quick?: Quick[] }

const EXAMPLES = ['bot.example1', 'bot.example2', 'bot.example3', 'bot.example4', 'bot.example5'] as const;
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "tranqui, de un rato, sin terror": lo que entendió, armado con las palabras del idioma de la interfaz. */
export function describe({ t, locale }: I18n, u: Understood): string {
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });
  const term = (x: Term, avoid: boolean) => (x.kind === 'tag'
    ? (avoid ? x.name.toLowerCase() : t('bot.tag', { name: x.name.toLowerCase() }))
    : t(`bot.${avoid ? 'n' : 'c'}.${x.id}` as MessageKey));
  const what = [...u.plus.map((x) => term(x, false)), ...(u.similarTo ? [t('bot.like', { game: u.similarTo.name })] : [])];
  const avoid = u.minus.map((x) => term(x, true));
  return (what.length ? list.format(what) : t('bot.anything'))
    + (u.time && !u.plus.some((x) => x.kind === 'concept' && conceptTime(x.id) === u.time) ? t(`bot.time.${u.time}`) : '')
    + (avoid.length ? t('bot.without', { list: list.format(avoid) }) : '');
}

/** "¡Mirá lo que encontré!": el juego que mejor encaja y por qué. */
function foundText({ t, rich }: I18n, f: Found): React.ReactNode {
  if (f.kind === 'none') return t('bot.foundNone');
  const why = f.tags.length ? t('bot.foundWhy', { tags: f.tags.join(', ').toLowerCase() }) : '';
  const extra = f.extra?.kind === 'new' ? t('bot.foundNew') : f.extra?.kind === 'state' ? t('bot.foundState', { estado: f.extra.estado }) : '';
  return (
    <>
      {rich('bot.found', { game: f.name })}{why}{extra}.
      {f.others.length > 0 && <> {t('bot.foundOthers', { games: f.others.join(' · ') })}</>}
    </>
  );
}

/** Asistente de "¿Qué juego hoy?": entiende lo que escribís (sin IA, dentro del navegador) y reparte cartas. */
export function GameChat({ library, games, tagNames, open, onClose, onRequest, onAgain, onMood, onSaved, found }: Props) {
  const i = useI18n();
  const { t } = i;
  const [text, setText] = useState('');
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [typing, setTyping] = useState(false);
  const [current, setCurrent] = useState<ChatRequest | null>(null);
  const [saving, setSaving] = useState<{ emoji: string; label: string; r: ChatRequest } | null>(null);
  const [saved, setSaved] = useState<Set<ChatRequest>>(new Set());
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const ctx = useMemo(() => ({ library, games, tagNames }), [library, games, tagNames]);
  const themes = useMemo(() => quizThemes(library, games, tagNames), [library, games, tagNames]);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Lo que salió en las cartas llega después de la respuesta: otro globo, con los botones rápidos.
  useEffect(() => {
    if (!found) return;
    setBubbles((b) => [...b, { role: 'bot', text: foundText(i, found.f), quick: quickReplies(current) }]);
  }, [found?.seq]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [bubbles, typing, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving]);

  /** Botones rápidos según el pedido vigente (mandan ese texto, así pasan por el mismo intérprete). */
  function quickReplies(r: ChatRequest | null): Quick[] {
    if (!r) return [{ label: t('bot.q.again') }];
    const u = r.understood;
    const out: MessageKey[] = [r.time === 'corto' ? 'bot.q.longer' : 'bot.q.shorter', 'bot.q.again'];
    if (!u.plus.some((x) => x.kind === 'concept' && (x.id === 'friends' || x.id === 'couch'))) out.push('bot.q.friends');
    if (!u.minus.some((x) => x.kind === 'concept' && x.id === 'scary') && !u.plus.some((x) => x.kind === 'concept' && x.id === 'scary')) out.push('bot.q.noScary');
    return out.map((k) => ({ label: t(k) }));
  }

  /** Responde con una pausa corta de "escribiendo…" (instantáneo se siente robótico). */
  const reply = (b: Bubble, then?: () => void) => {
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setTyping(false);
      setBubbles((list) => [...list, b]);
      then?.();
    }, 350 + Math.random() * 300);
  };

  /** Saca los botones de los globos anteriores y suma lo que eligió el usuario como su globo. */
  const said = (text: string) => setBubbles((b) => [...b.map((x) => ({ ...x, quick: undefined })), { role: 'user', text }]);

  // ---- "Ayudame a elegir": preguntas con botones ----
  const startQuiz = () => { setCurrent(null); reply({ role: 'bot', text: t('bot.quiz.start') }, () => askQuiz(0, {})); };

  const askQuiz = (step: number, answers: QuizAnswers) => {
    const s = QUIZ_STEPS[step];
    if (!s || (s === 'theme' && !themes.length)) { finishQuiz(answers); return; }
    const options: { label: string; value: Partial<QuizAnswers> }[] =
      s === 'time' ? QUIZ_TIMES.map((v) => ({ label: t(`mood.time.${v}`), value: { time: v } }))
      : s === 'company' ? QUIZ_COMPANY.map((c) => ({ label: `${conceptEmoji(c)} ${t(`bot.quiz.company.${c}`)}`, value: { company: c } }))
      : s === 'vibe' ? QUIZ_VIBES.map((v) => ({ label: `${conceptEmoji(v)} ${t(`bot.quiz.vibe.${v}`)}`, value: { vibe: v } }))
      : themes.map((x) => ({ label: x.name, value: { theme: x } }));
    options.push({ label: t(s === 'theme' ? 'bot.quiz.none' : 'bot.quiz.any'), value: {} });
    const pick = (o: (typeof options)[number]) => { said(o.label); askQuiz(step + 1, { ...answers, ...o.value }); };
    // La primera pregunta sale enseguida (ya hubo "escribiendo…"); las demás, con la pausa de siempre.
    const b: Bubble = { role: 'bot', text: t(`bot.quiz.${s}`), quick: options.map((o) => ({ label: o.label, run: () => pick(o) })) };
    if (step === 0) setBubbles((list) => [...list, b]); else reply(b);
  };

  const finishQuiz = (answers: QuizAnswers) => {
    const understood = quizUnderstood(answers);
    const mood = buildMood(understood, ctx, answers.vibe ? conceptEmoji(answers.vibe) : '💬');
    const r: ChatRequest = { mood, ...(understood.time ? { time: understood.time } : {}), exclude: [], understood };
    setCurrent(r);
    reply({ role: 'bot', text: t('bot.reply2', { what: describe(i, understood) }), request: r }, () => onRequest(r));
  };

  const send = (raw: string) => {
    const msg = raw.trim().slice(0, BOT_LIMITS.text);
    if (!msg || typing) return;
    setSaving(null);
    setText('');
    setBubbles((b) => [...b.map((x) => ({ ...x, quick: undefined })), { role: 'user', text: msg }]);
    const res = interpret(msg, current, ctx);
    switch (res.kind) {
      case 'request': {
        const r = res.request;
        const key = res.refined ? pick(['bot.refine1', 'bot.refine2'] as const) : pick(['bot.reply1', 'bot.reply2', 'bot.reply3'] as const);
        setCurrent(r);
        reply({ role: 'bot', text: t(key, { what: describe(i, r.understood) }), request: r }, () => onRequest(r));
        break;
      }
      case 'again':
        reply({ role: 'bot', text: t('bot.again') }, onAgain);
        break;
      case 'surprise':
        setCurrent(null);
        reply({ role: 'bot', text: t('bot.surprise') }, () => onMood(DEFAULT_MOODS.find((m) => m.id === 'sorpresa')!));
        break;
      case 'quiz':
        startQuiz();
        break;
      case 'unknown': {
        const words = res.words.map((w) => `«${w}»`).join(', ');
        reply({
          role: 'bot',
          text: words ? t('bot.unknownWords', { words }) : t('bot.unknown'),
          quick: [
            { label: t('bot.quiz.yes'), run: () => { said(t('bot.quiz.yes')); startQuiz(); } },
            { label: t('bot.quiz.retry'), run: () => { said(t('bot.quiz.retry')); reply({ role: 'bot', text: t('bot.quiz.retryReply') }); inputRef.current?.focus(); } },
          ],
        });
        break;
      }
      default:
        reply({ role: 'bot', text: t(`bot.${res.kind}`) });
    }
  };

  const choose = (m: Mood) => {
    setBubbles((b) => [...b.map((x) => ({ ...x, quick: undefined })), { role: 'user', text: `${m.emoji} ${moodName(i, m)}` }]);
    setCurrent(null);
    reply({ role: 'bot', text: t('bot.reply1', { what: moodName(i, m).toLowerCase() }) }, () => onMood(m));
  };

  const reset = () => { window.clearTimeout(timer.current); setTyping(false); setBubbles([]); setCurrent(null); setSaving(null); setText(''); inputRef.current?.focus(); };

  const startSave = (r: ChatRequest) => {
    const label = capitalize(describe(i, { plus: r.understood.plus, minus: [], ...(r.understood.similarTo ? { similarTo: r.understood.similarTo } : {}) })).slice(0, 30);
    setSaving({ emoji: r.mood.emoji, label, r });
  };

  const save = async () => {
    if (!saving) return;
    const m: CustomMood = {
      ...saving.r.mood,
      id: `custom:${Date.now().toString(36)}`,
      emoji: saving.emoji.trim() || saving.r.mood.emoji,
      label: saving.label.trim() || t('mood.chat'),
    };
    await customMoodsItem.setValue([...(await customMoodsItem.getValue()), m]);
    setSaved((s) => new Set(s).add(saving.r));
    setSaving(null);
    onSaved(m);
  };

  const lastRequest = [...bubbles].reverse().find((b) => b.request)?.request;

  return (
    <section className="game-chat" role="dialog" aria-label={t('bot.title')} hidden={!open}>
      <header>
        <span className="chat-avatar" aria-hidden="true">🎮</span>
        <div className="chat-head">
          <strong>{t('bot.title')}</strong>
          <span className="muted">{t('bot.subtitle')}</span>
        </div>
        {bubbles.length > 0 && <button className="ghost small" onClick={reset} title={t('bot.resetHelp')}>{t('bot.reset')}</button>}
        <button className="chat-close" onClick={onClose} aria-label={t('common.close')}>✕</button>
      </header>

      <div className="chat-log" ref={logRef} aria-live="polite">
        <div className="bubble bot">{t('bot.greeting')}</div>
        {bubbles.map((b, n) => (
          <div key={n} className={`bubble ${b.role}`}>
            <span>{b.request && <span aria-hidden="true">{b.request.mood.emoji} </span>}{b.text}</span>
            {b.request && b.request === lastRequest && !saving && !saved.has(b.request) && (
              <button className="ghost small" onClick={() => startSave(b.request!)} title={t('bot.saveHelp')}>☆ {t('bot.save')}</button>
            )}
            {b.quick && b.quick.length > 0 && (
              <div className="chat-quick">
                {b.quick.map((q) => ('mood' in q
                  ? <button key={q.mood.id} className="chip" onClick={() => choose(q.mood)}>{q.mood.emoji} {moodName(i, q.mood)}</button>
                  : 'run' in q
                    ? <button key={q.label} className="chip" onClick={q.run}>{q.label}</button>
                    : <button key={q.label} className="chip" onClick={() => send(q.label)}>{q.label}</button>))}
              </div>
            )}
          </div>
        ))}
        {typing && <div className="bubble bot typing" aria-label={t('bot.typing')}><span /><span /><span /></div>}
        {!bubbles.length && !typing && (
          <div className="chat-quick examples">
            {EXAMPLES.map((k) => <button key={k} className="chip" onClick={() => send(t(k))}>{t(k)}</button>)}
          </div>
        )}
      </div>

      {saving && (
        <div className="chat-save">
          <input className="emoji-input" value={saving.emoji} maxLength={8} aria-label={t('bot.saveEmoji')}
            onChange={(e) => setSaving({ ...saving, emoji: e.target.value })} />
          <input value={saving.label} maxLength={30} aria-label={t('bot.saveName')} placeholder={t('bot.saveName')} autoFocus
            onChange={(e) => setSaving({ ...saving, label: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') void save(); if (e.key === 'Escape') setSaving(null); }} />
          <button className="small" onClick={save}>{t('common.save')}</button>
          <button className="ghost small" onClick={() => setSaving(null)}>{t('common.cancel')}</button>
        </div>
      )}

      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={BOT_LIMITS.text}
          placeholder={current ? t('bot.placeholderMore') : t('bot.placeholder')} aria-label={t('bot.placeholder')} />
        <button type="submit" disabled={typing || !text.trim()}>{t('bot.send')}</button>
      </form>
    </section>
  );
}
