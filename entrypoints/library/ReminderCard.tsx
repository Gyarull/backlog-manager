import { IDLE_DAYS, type Reminder } from '@/lib/reminders';
import { iconUrl } from '@/lib/steam';
import { estadoOfKind } from '@/lib/taxonomy';
import type { GameMeta, Taxonomy } from '@/lib/types';
import { useI18n } from '@/components/i18n';

export function GameIcon({ appid, games }: { appid: number; games: Record<number, GameMeta> }) {
  const hash = games[appid]?.icon;
  return hash ? <img className="toast-icon" src={iconUrl(appid, hash)} alt="" width={32} height={32} /> : <span className="toast-icon" />;
}

const gameName = (games: Record<number, GameMeta>, appid: number) => games[appid]?.name ?? String(appid);

/**
 * Sugerencia de estado: "¿lo pasamos a jugando?" o "¿ya lo terminaste?". Nunca cambia nada sola:
 * cada cambio sale de un click y se puede deshacer.
 */
export function ReminderCard({ r, games, taxonomy, playing, onMove, onNo, onLater }: {
  r: Reminder;
  games: Record<number, GameMeta>;
  taxonomy: Taxonomy;
  playing: string;
  onMove: (estado: string) => void;
  /** "No" / "Sigo jugando": no vuelve a preguntar hasta que haya actividad nueva (o pasen otros días). */
  onNo: () => void;
  /** ×: se oculta por esta visita. */
  onLater: () => void;
}) {
  const { t, tn, rich } = useI18n();
  const name = gameName(games, r.appid);
  const when = r.days === 0 ? t('reminders.today') : r.days === 1 ? t('reminders.yesterday') : t('reminders.daysAgo', { n: r.days });
  // Tiempo sin abrirlo: días hasta dos meses, después meses y desde el año, años.
  const span = r.days < 60 ? t('reminders.span.days', { n: r.days })
    : r.days < 365 ? t('reminders.span.months', { n: Math.floor(r.days / 30) })
    : tn('reminders.span.years', Math.floor(r.days / 365));
  const answers = (['finished', 'paused', 'dropped'] as const)
    .map((k) => estadoOfKind(taxonomy, k)).filter((e): e is string => !!e && e !== playing);

  return (
    <div className="toast" role="group" aria-label={t('reminders.label')}>
      <GameIcon appid={r.appid} games={games} />
      <div className="toast-body">
        {r.kind === 'started' ? (
          <>
            <p>{rich(r.isNew ? 'reminders.new' : 'reminders.started', { game: name, when, estado: playing })}</p>
            <div className="toast-actions confirm-row">
              <button onClick={() => onMove(playing)}>{t('reminders.moveTo', { estado: playing })}</button>
              <button className="ghost" onClick={onNo} title={t('reminders.noHelp')}>{t('common.no')}</button>
            </div>
          </>
        ) : (
          <>
            <p>{rich('reminders.idle', { game: name, span, estado: playing })}</p>
            {/* Las respuestas en columnas iguales; "Sigo jugando" (la opción de no cambiar) abajo, a lo ancho y en gris. */}
            <div className="toast-actions" style={{ '--cols': answers.length || 1 } as React.CSSProperties}>
              {answers.length ? answers.map((e) => (
                <button key={e} onClick={() => onMove(e)} title={e}>{e}</button>
              )) : (
                <select defaultValue="" onChange={(ev) => ev.target.value && onMove(ev.target.value)} aria-label={t('reminders.moveToAny')}>
                  <option value="" disabled>{t('reminders.moveToAny')}</option>
                  {taxonomy.estados.filter((e) => e.name !== playing).map((e) => <option key={e.name}>{e.name}</option>)}
                </select>
              )}
              <button className="ghost span-all" onClick={onNo} title={t('reminders.keepHelp', { n: IDLE_DAYS })}>{t('reminders.keep')}</button>
            </div>
          </>
        )}
      </div>
      <button className="toast-close" onClick={onLater} aria-label={t('reminders.later')} title={t('reminders.later')}>✕</button>
    </div>
  );
}

/** Confirmación de una sugerencia respondida, con Deshacer. */
export function MovedCard({ appid, estado, games, onUndo, onClose }: {
  appid: number; estado: string; games: Record<number, GameMeta>; onUndo: () => void; onClose: () => void;
}) {
  const { t, rich } = useI18n();
  return (
    <div className="toast" role="status">
      <GameIcon appid={appid} games={games} />
      <div className="toast-body">
        <p>✓ {rich('reminders.moved', { game: gameName(games, appid), estado })}</p>
        <div className="toast-actions single">
          <button className="ghost" onClick={onUndo}>{t('common.undo')}</button>
        </div>
      </div>
      <button className="toast-close" onClick={onClose} aria-label={t('common.close')}>✕</button>
    </div>
  );
}
