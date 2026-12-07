import { useEffect, useState } from 'react';
import { send } from '@/lib/messages';
import { IMPORT_DELAY_MS, IMPORT_RETRY_MS, reviewsToImport } from '@/lib/reviews';
import { libraryItem, mutateTracking, reviewsItem, trackingItem } from '@/lib/storage';
import { NOTE_MAX } from '@/lib/types';
import { useI18n } from '@/components/i18n';
import type { Notify } from './Notifications';

/**
 * Importar todas las reseñas de Steam a las notas vacías, de a una con pausa (Steam frena los pedidos seguidos).
 * La tarea vive fuera del componente: si se cierra ⚙ sigue corriendo y al volver se ve el progreso.
 */
interface Job { done: number; total: number; imported: number; failed: number; skipped: number; cancelled: boolean }
let job: Job | null = null;
const listeners = new Set<(j: Job | null) => void>();
const emit = () => listeners.forEach((l) => l(job && { ...job }));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function run(onDone: (j: Job) => void) {
  const [reviews, tracking, library] = await Promise.all([reviewsItem.getValue(), trackingItem.getValue(), libraryItem.getValue()]);
  const { todo, skipped } = reviewsToImport(reviews?.byApp ?? {}, tracking, library);
  job = { done: 0, total: todo.length, imported: 0, failed: 0, skipped: skipped.length, cancelled: false };
  emit();
  for (const appid of todo) {
    if (job.cancelled) break;
    let text: string | null = null;
    for (let attempt = 0; attempt < 2 && !job.cancelled; attempt++) {
      if (attempt) await sleep(IMPORT_RETRY_MS);
      try {
        const r = await send({ type: 'reviewText', appid });
        text = r.ok ? r.data : null;
      } catch { text = null; }
      if (text) break;
    }
    if (text) {
      // Sobre lo guardado en ese momento: si mientras tanto escribiste una nota en ese juego, no se pisa.
      let wrote = false;
      const note = text.slice(0, NOTE_MAX);
      await mutateTracking((t) => {
        if (!t[appid]?.notas?.trim()) {
          t[appid] = { estado: '', roles: [], ...t[appid], notas: note, updatedAt: Date.now() };
          wrote = true;
        }
        return t;
      });
      if (wrote) job.imported++; else job.skipped++;
    } else if (!job.cancelled) job.failed++;
    job.done++;
    emit();
    if (job.done < job.total && !job.cancelled) await sleep(IMPORT_DELAY_MS);
  }
  const finished = job;
  job = null;
  emit();
  onDone(finished);
}

export function ReviewsImportPanel({ onStatus, onChanged }: { onStatus: Notify; onChanged: () => void }) {
  const { t, tn } = useI18n();
  const [state, setState] = useState<Job | null>(job && { ...job });
  const [pending, setPending] = useState<{ todo: number; skipped: number } | null>(null);

  useEffect(() => {
    listeners.add(setState);
    const count = () => Promise.all([reviewsItem.getValue(), trackingItem.getValue(), libraryItem.getValue()])
      .then(([r, tr, lib]) => r ? reviewsToImport(r.byApp, tr, lib) : null)
      .then((x) => setPending(x && { todo: x.todo.length, skipped: x.skipped.length }));
    void count();
    const offR = reviewsItem.watch(() => void count());
    const offT = trackingItem.watch(() => void count());
    return () => { listeners.delete(setState); offR(); offT(); };
  }, []);

  const start = () => {
    if (job) return;
    void run((j) => {
      onChanged();
      const parts = [tn('reviews.bulk.imported', j.imported)];
      if (j.skipped) parts.push(tn('reviews.bulk.skipped', j.skipped));
      if (j.failed) parts.push(tn('reviews.bulk.failed', j.failed));
      onStatus(`${j.cancelled ? t('reviews.bulk.stopped') : t('reviews.bulk.done')} ${parts.join(' · ')}`, { error: j.failed > 0 && !j.imported });
    });
  };

  return (
    <section className="panel">
      <h2>{t('reviews.bulk.title')}</h2>
      <p className="muted small-text">{t('reviews.bulk.help')}</p>
      {state ? (
        <div className="bulk-import">
          <progress max={state.total || 1} value={state.done} />
          <span className="muted">{t('reviews.bulk.progress', { done: state.done, total: state.total })}</span>
          <button className="ghost small" onClick={() => { if (job) job.cancelled = true; }} disabled={state.cancelled}>
            {t('reviews.bulk.stop')}
          </button>
        </div>
      ) : pending === null ? (
        <p className="muted small-text">{t('reviews.bulk.none')}</p>
      ) : (
        <div className="bulk-import">
          <button className="small" onClick={start} disabled={!pending.todo}>{t('reviews.bulk.start')}</button>
          <span className="muted small-text">
            {pending.todo ? tn('reviews.bulk.ready', pending.todo) : t('reviews.bulk.nothing')}
            {pending.skipped > 0 && <> · {tn('reviews.bulk.willSkip', pending.skipped)}</>}
          </span>
        </div>
      )}
    </section>
  );
}
