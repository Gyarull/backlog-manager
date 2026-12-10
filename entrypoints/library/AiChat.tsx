import { useEffect, useMemo, useRef, useState } from 'react';
import { AI_LIMITS, buildAiRequest, buildVocabulary, parseAiResponse, type AiMood, type ChatTurn, type Found } from '@/lib/aiMood';
import { AppError, toErrorInfo } from '@/lib/errors';
import { AI_COOLDOWN_S, AI_MODEL, AI_PRIVACY_URL, askAi } from '@/lib/pollinations';
import type { CustomMood } from '@/lib/mood';
import { customMoodsItem } from '@/lib/storage';
import type { GameMeta, LibraryEntry } from '@/lib/types';
import { useI18n, type I18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
import { requestAiConsent } from './aiConsent';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tagNames: Record<number, string>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pedido interpretado: la página lo usa como mood en "¿Qué juego hoy?" y reparte cartas. */
  onResult: (ai: AiMood) => void;
  /** Mood guardado desde el chat: la página lo selecciona. */
  onSaved: (m: CustomMood) => void;
  /** Lo que salió en las cartas después del último pedido (el chat lo cuenta). */
  found: { f: Found; seq: number } | null;
}

interface Bubble { role: 'user' | 'model'; text: React.ReactNode; ai?: AiMood }

const EXAMPLES = ['ai.example1', 'ai.example2', 'ai.example3'] as const;

/** "¡Mirá lo que encontré!": el juego que mejor encaja y por qué (armado acá, sin otra consulta a la IA). */
function foundText({ t, rich }: I18n, f: Found): React.ReactNode {
  if (f.kind === 'none') return t('ai.foundNone');
  const why = f.tags.length ? t('ai.foundWhy', { tags: f.tags.join(', ').toLowerCase() }) : '';
  const extra = f.extra?.kind === 'new' ? t('ai.foundNew') : f.extra?.kind === 'state' ? t('ai.foundState', { estado: f.extra.estado }) : '';
  return (
    <>
      {rich('ai.found', { game: f.name })}{why}{extra}.
      {f.others.length > 0 && <> {t('ai.foundOthers', { games: f.others.join(' · ') })}</>}
    </>
  );
}

/** Asistente de "¿Qué juego hoy?": un globo de chat a un costado. Lo que escribís → mood → cartas de tu biblioteca. */
export function AiChat({ library, games, tagNames, open, onOpenChange, onResult, onSaved, found }: Props) {
  const i = useI18n();
  const { t, rich, lang } = i;
  const [text, setText] = useState('');
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState<{ emoji: string; label: string; ai: AiMood } | null>(null);
  /** Respuestas ya guardadas como mood (para no guardarlas dos veces). */
  const [savedAi, setSavedAi] = useState<Set<AiMood>>(new Set());
  /** El plan gratuito responde de a una cada tanto: hasta cuándo hay que esperar (epoch ms). */
  const [readyAt, setReadyAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const wait = Math.max(0, Math.ceil((readyAt - now) / 1000));
  useEffect(() => {
    if (readyAt <= Date.now()) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [readyAt]);

  // Lo que encontró en las cartas llega después de la respuesta: se suma como otro globo de la IA.
  useEffect(() => {
    if (found) setBubbles((b) => [...b, { role: 'model', text: foundText(i, found.f) }]);
  }, [found?.seq]);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [bubbles, busy, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const vocab = useMemo(() => buildVocabulary(library, games, tagNames), [library, games, tagNames]);
  /** Solo los pedidos (no los globos de "encontré") van a la IA como charla. */
  const turns = bubbles.filter((b) => b.role === 'user' || b.ai);
  const full = turns.filter((b) => b.role === 'user').length >= AI_LIMITS.turns;

  const send = async (raw: string) => {
    const msg = raw.trim().slice(0, AI_LIMITS.text);
    if (!msg || busy || full || wait > 0) return;
    const consent = requestAiConsent(); // primero, mientras dura el click
    setError('');
    setBusy(true);
    setSaving(null);
    const before = bubbles;
    const mine: Bubble = { role: 'user', text: msg };
    setBubbles([...before, mine]);
    setText('');
    try {
      if (!(await consent)) throw new AppError('aiNoPermission');
      // A la IA, la charla: lo que pediste y lo que entendió (su JSON), para poder refinar.
      const history: ChatTurn[] = [...turns, mine].map((b) => ({ role: b.role, text: b.ai?.raw ?? String(b.text) }));
      const ai = parseAiResponse(await askAi(buildAiRequest(history, vocab, lang, AI_MODEL)), vocab);
      setBubbles([...before, mine, { role: 'model', text: ai.reply, ai }]);
      setReadyAt(Date.now() + AI_COOLDOWN_S * 1000);
      setNow(Date.now());
      if (!ai.offTopic) onResult(ai);
    } catch (e) {
      setBubbles(before); // el mensaje vuelve al cuadro para reintentar
      setText(msg);
      if (e instanceof AppError && e.code === 'aiWait') {
        setReadyAt(Date.now() + Number(e.params.s ?? AI_COOLDOWN_S) * 1000);
        setNow(Date.now());
      } else {
        setError(errorMessage(i, toErrorInfo(e)));
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setBubbles([]); setError(''); setSaving(null); setText(''); inputRef.current?.focus(); };

  const save = async () => {
    if (!saving) return;
    const m: CustomMood = {
      ...saving.ai.mood,
      id: `custom:${Date.now().toString(36)}`,
      emoji: saving.emoji.trim() || saving.ai.emoji,
      label: saving.label.trim() || saving.ai.title || t('mood.chat'),
    };
    await customMoodsItem.setValue([...(await customMoodsItem.getValue()), m]);
    setSavedAi((s) => new Set(s).add(saving.ai));
    setSaving(null);
    onSaved(m);
  };

  const lastAi = [...bubbles].reverse().find((b) => b.ai && !b.ai.offTopic)?.ai;
  const privacyLink = (c: React.ReactNode) => <a href={AI_PRIVACY_URL} target="_blank" rel="noreferrer">{c}</a>;

  return (
    <div className="ai-chat">
      {open && (
        <section className="ai-window" role="dialog" aria-label={t('ai.title')}>
          <header>
            <span className="ai-avatar" aria-hidden="true">🎮</span>
            <div className="ai-head">
              <strong>{t('ai.title')}</strong>
              <span className="muted">{t('ai.subtitle')}</span>
            </div>
            {bubbles.length > 0 && <button className="ghost small" onClick={reset} title={t('ai.resetHelp')}>{t('ai.reset')}</button>}
            <button className="ai-close" onClick={() => onOpenChange(false)} aria-label={t('common.close')}>✕</button>
          </header>

          <div className="chat-log" ref={logRef} aria-live="polite">
            <div className="bubble model">{t('ai.greeting')}</div>
            {bubbles.map((b, n) => (
              <div key={n} className={`bubble ${b.role} ${b.ai?.offTopic ? 'off' : ''}`}>
                <span>{b.ai && !b.ai.offTopic && <span className="bubble-emoji" aria-hidden="true">{b.ai.emoji} </span>}{b.text}</span>
                {b.ai && b.ai === lastAi && !saving && !savedAi.has(b.ai) && (
                  <button className="ghost small" onClick={() => setSaving({ emoji: b.ai!.emoji, label: b.ai!.title, ai: b.ai! })}
                    title={t('ai.saveHelp')}>☆ {t('ai.save')}</button>
                )}
              </div>
            ))}
            {busy && <div className="bubble model thinking" aria-label={t('ai.thinking')}><span /><span /><span /></div>}
            {!bubbles.length && !busy && (
              <div className="chat-examples">
                {EXAMPLES.map((k) => (
                  <button key={k} className="chip" disabled={wait > 0} onClick={() => send(t(k))}>{t(k)}</button>
                ))}
              </div>
            )}
          </div>

          {saving && (
            <div className="chat-save">
              <input className="emoji-input" value={saving.emoji} maxLength={8} aria-label={t('ai.saveEmoji')}
                onChange={(e) => setSaving({ ...saving, emoji: e.target.value })} />
              <input value={saving.label} maxLength={30} aria-label={t('ai.saveName')} placeholder={t('ai.saveName')} autoFocus
                onChange={(e) => setSaving({ ...saving, label: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') void save(); if (e.key === 'Escape') { e.stopPropagation(); setSaving(null); } }} />
              <button className="small" onClick={save}>{t('common.save')}</button>
              <button className="ghost small" onClick={() => setSaving(null)}>{t('common.cancel')}</button>
            </div>
          )}

          {error && <p className="chat-error" role="alert">{error}</p>}
          {wait > 0 && !busy && <p className="muted chat-note" role="status">{t('ai.wait', { s: wait })}</p>}
          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={AI_LIMITS.text} disabled={busy || full}
              placeholder={full ? t('ai.full') : turns.length ? t('ai.placeholderMore') : t('ai.placeholder')} aria-label={t('ai.placeholder')} />
            <button type="submit" disabled={busy || full || wait > 0 || !text.trim()} aria-label={t('ai.send')}>
              {wait > 0 && !busy ? t('ai.waitButton', { s: wait }) : t('ai.send')}
            </button>
          </form>
          <p className="muted chat-note">{rich('ai.note', undefined, { link: privacyLink })}</p>
        </section>
      )}
      <button className={`ai-fab ${open ? 'on' : ''}`} onClick={() => onOpenChange(!open)} aria-expanded={open}
        aria-label={t('ai.open')} title={t('ai.open')}>
        <ChatIcon />
      </button>
    </div>
  );
}

const ChatIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
  </svg>
);
