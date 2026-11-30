import { useEffect, useState } from 'react';
import {
  candidates, DEFAULT_MOODS, pickVaried, steamLibraryUrl, storeUrl, type Mood, type Pick, type TimeSlot,
} from '@/lib/mood';
import { moodFeedbackItem, snoozedItem } from '@/lib/storage';
import { pendingSet } from '@/lib/taxonomy';
import type { GameMeta, LibraryEntry, Taxonomy, Tracking } from '@/lib/types';

interface Props {
  library: Record<number, LibraryEntry>;
  games: Record<number, GameMeta>;
  tracking: Record<number, Tracking>;
  taxonomy: Taxonomy;
  tagNames: Record<number, string>;
  onUpdate: (appid: number, patch: Partial<Tracking>) => Promise<void>;
}

const TIMES: [TimeSlot, string][] = [['corto', 'Un rato'], ['sesion', '1–2 horas'], ['largo', 'Largo']];
const SNOOZE_DAYS = 7;
const horas = (min: number) => (min ? `${(min / 60).toFixed(1)} h jugadas` : 'sin empezar');

export function MoodPanel({ library, games, tracking, taxonomy, tagNames, onUpdate }: Props) {
  const [mood, setMood] = useState<Mood>(DEFAULT_MOODS[0]!);
  const [time, setTime] = useState<TimeSlot>('sesion');
  const [rol, setRol] = useState('');
  const [deckOnly, setDeckOnly] = useState(false);
  const [includeFamily, setIncludeFamily] = useState(true);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [rest, setRest] = useState<Pick[]>([]);
  const [played, setPlayed] = useState<number | null>(null);

  // Sugiere al abrir la pestaña y cada vez que cambia el mood o un filtro.
  useEffect(() => { void suggest(); }, [mood, time, rol, deckOnly, includeFamily]);

  const suggest = async (m = mood, t = time) => {
    const [snoozed, fb] = await Promise.all([snoozedItem.getValue(), moodFeedbackItem.getValue()]);
    const list = candidates(
      {
        library, games, tracking, tagNames, pending: pendingSet(taxonomy), snoozed, now: Date.now(),
        blocked: new Set(fb[m.id]?.blocked ?? []), liked: new Set(fb[m.id]?.liked ?? []),
      },
      { mood: m, time: t, rol: rol || undefined, deckOnly, includeFamily },
    );
    const chosen = pickVaried(list, 3, m.id === 'sorpresa' ? 30 : 10);
    const ids = new Set(chosen.map((p) => p.appid));
    setPicks(chosen);
    setRest(list.filter((p) => !ids.has(p.appid)));
    setPlayed(null);
  };

  /** Reemplaza una tarjeta por otra del resto (variada). */
  const replace = (appid: number) => {
    const [next] = pickVaried(rest, 1, 10);
    setPicks((cur) => (cur ?? []).flatMap((p) => (p.appid !== appid ? [p] : next ? [next] : [])));
    if (next) setRest((r) => r.filter((p) => p.appid !== next.appid));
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

  const hasEnCurso = taxonomy.estados.some((e) => e.name === 'En curso');

  return (
    <section className="mood">
      <div className="mood-row">
        {DEFAULT_MOODS.map((m) => (
          <button key={m.id} className={`mood-btn ${m.id === mood.id ? 'on' : ''}`} onClick={() => setMood(m)}>
            <span className="emoji">{m.emoji}</span>{m.name}
          </button>
        ))}
      </div>
      <div className="filters">
        <span className="muted">Tiempo:</span>
        {TIMES.map(([v, l]) => (
          <button key={v} className={`chip ${time === v ? 'on' : ''}`} onClick={() => setTime(v)}>{l}</button>
        ))}
        <span className="sep" />
        <select value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Cualquier rol</option>
          {taxonomy.roles.map((r) => <option key={r.name} title={r.desc}>{r.name}</option>)}
        </select>
        <button className={`chip ${deckOnly ? 'on' : ''}`} aria-pressed={deckOnly} onClick={() => setDeckOnly((v) => !v)}
          title="Solo juegos verificados o jugables en Steam Deck">Steam Deck</button>
        <button className={`chip ${includeFamily ? 'on' : ''}`} aria-pressed={includeFamily} onClick={() => setIncludeFamily((v) => !v)}
          title="Incluir juegos compartidos por tu grupo familiar">Familia</button>
        <span className="spacer" />
        <button className="ghost" onClick={() => suggest()} title="Mismos filtros, otras sugerencias">🎲 Otras</button>
      </div>

      {picks && !picks.length && (
        <p className="status">
          No encontré juegos para este mood. Revisá que tengas estados marcados como <b>por jugar</b> en
          ⚙ Configuración y que hayas sincronizado.
        </p>
      )}

      <div className="cards">
        {picks?.map((p) => (
          <article key={p.appid} className="card">
            <img src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${p.appid}/header.jpg`} alt="" loading="lazy" />
            <div className="card-body">
              <h3>{p.name} <span className="score">{p.score}</span></h3>
              <p className="muted">{horas(p.minutes)} · {p.estado || 'Sin clasificar'}</p>
              <ul>{p.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              {played === p.appid && hasEnCurso && p.estado !== 'En curso' ? (
                <div className="confirm">
                  ¿Lo pasamos a <b>En curso</b>?
                  <button className="small" onClick={async () => { await onUpdate(p.appid, { estado: 'En curso' }); setPlayed(null); }}>Sí</button>
                  <button className="ghost small" onClick={() => setPlayed(null)}>No</button>
                </div>
              ) : (
                <div className="actions">
                  <a className="btn" href={steamLibraryUrl(p.appid)} title="Abre el juego en tu biblioteca de Steam"
                    onClick={() => { feedback(p.appid, 'liked'); setPlayed(p.appid); }}>Jugar</a>
                  <a className="btn ghost" href={storeUrl(p.appid)} target="_blank">Tienda</a>
                  <button className="ghost small" onClick={() => replace(p.appid)}>Otro</button>
                  <button className="ghost small" onClick={() => snooze(p.appid)} title={`No sugerirlo por ${SNOOZE_DAYS} días`}>Hoy no</button>
                  <button className="ghost small" onClick={() => { feedback(p.appid, 'blocked'); replace(p.appid); }} title="No volver a sugerirlo con este mood">No para este mood</button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
