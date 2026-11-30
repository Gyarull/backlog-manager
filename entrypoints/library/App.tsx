import { useEffect, useMemo, useState } from 'react';
import { send } from '@/lib/messages';
import {
  exportBackup, gamesItem, importBackup, lastSyncItem, libraryItem, tagNamesItem, taxonomyItem, trackingItem,
} from '@/lib/storage';
import { displayName } from '@/lib/library';
import {
  DEFAULT_TAXONOMY, OTHER_ACCOUNT, type GameMeta, type LibraryEntry, type Origin, type Taxonomy, type Tracking,
} from '@/lib/types';
import { AboutPanel, Footer } from './AboutPanel';
import { AccountPanel } from './AccountPanel';
import { DataNotices } from './DataNotices';
import { ApiKeyPanel } from './ApiKeyPanel';
import { Pager, PAGE_SIZE } from './Pager';
import { MoodPanel } from './MoodPanel';
import { NoteCell } from './NoteCell';
import { RolePicker } from './RolePicker';
import { TaxonomyPanel } from './TaxonomyPanel';

/** Al abrir la biblioteca se sincroniza solo si pasó más que esto desde la última vez. */
const AUTO_SYNC_AFTER_MS = 15 * 60 * 1000;

type Tab = 'biblioteca' | 'mood';
type Sort = 'horas' | 'nombre' | 'reciente';
type OriginFilter = 'mios' | Origin | '*';
type Panel = 'none' | 'config';

const horas = (min: number) => (min ? `${(min / 60).toFixed(1)} h` : '—');
const fecha = (s: number) => (s ? new Date(s * 1000).toLocaleDateString('es-AR') : '—');
const PLAYTIME_SRC = { token: 'sesión de Steam', apiKey: 'API key', none: 'no disponibles' } as const;
const FAMILY_MSG = { ok: '', 'sin-grupo': ' No pertenecés a un grupo familiar.', 'no-disponible': ' Biblioteca familiar no disponible.' } as const;
const ORIGIN_LABEL: Record<Origin, string> = { propio: 'Propio', familia: 'Familia', otro: 'Otro' };
const ORIGIN_FILTERS: [OriginFilter, string][] = [
  ['mios', 'Propios + familia'], ['propio', 'Solo propios'], ['familia', 'Solo familia'], ['otro', 'Otros (demos, reembolsados…)'], ['*', 'Todo'],
];

export function App() {
  const [library, setLibrary] = useState<Record<number, LibraryEntry>>({});
  const [games, setGames] = useState<Record<number, GameMeta>>({});
  const [tracking, setTracking] = useState<Record<number, Tracking>>({});
  const [taxonomy, setTaxonomy] = useState<Taxonomy>(DEFAULT_TAXONOMY);
  const [tagNames, setTagNames] = useState<Record<number, string>>({});
  const [tab, setTab] = useState<Tab>('biblioteca');
  const [lastSync, setLastSync] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<Panel>('none');
  const [q, setQ] = useState('');
  const [fOrigin, setFOrigin] = useState<OriginFilter>('mios');
  const [fEstado, setFEstado] = useState<string>('*');
  const [fRol, setFRol] = useState<string>('*');
  const [sort, setSort] = useState<Sort>('horas');
  const [page, setPage] = useState(1);
  const [showUnknown, setShowUnknown] = useState(false);
  /** SteamID de otra cuenta detectada al sincronizar (pide confirmación). */
  const [switchTo, setSwitchTo] = useState<string | null>(null);

  const load = async () => {
    setLibrary(await libraryItem.getValue());
    setGames(await gamesItem.getValue());
    setTracking(await trackingItem.getValue());
    setTaxonomy(await taxonomyItem.getValue());
    setTagNames(await tagNamesItem.getValue());
    const last = await lastSyncItem.getValue();
    setLastSync(last);
    return last;
  };
  useEffect(() => {
    load().then((last) => { if (Date.now() - last > AUTO_SYNC_AFTER_MS) doSync(true); });
  }, []);

  const doSync = async (auto = false, switchAccount = false) => {
    setBusy(true);
    setSwitchTo(null);
    setStatus(auto ? 'Actualizando tu biblioteca con Steam…' : 'Sincronizando con Steam…');
    try {
      const r = await send({ type: 'sync', switchAccount });
      if (!r.ok && r.error.startsWith(OTHER_ACCOUNT)) {
        setSwitchTo(r.error.slice(OTHER_ACCOUNT.length));
        setStatus('');
      } else if (r.ok) {
        const d = r.data;
        setStatus(
          `${d.total} juegos: ${d.byOrigin.propio} propios, ${d.byOrigin.familia} de la familia, ${d.byOrigin.otro} otros ` +
          `(${d.newGames} nuevos). Horas: ${PLAYTIME_SRC[d.playtimeSource]}.${FAMILY_MSG[d.family]}`,
        );
        await load();
      } else setStatus(`Error: ${r.error}`);
    } catch (e) {
      setStatus(`Error: ${e}`);
    }
    setBusy(false);
  };

  const update = async (appid: number, patch: Partial<Tracking>) => {
    const t = await trackingItem.getValue();
    t[appid] = { estado: '', roles: [], ...t[appid], ...patch, updatedAt: Date.now() };
    await trackingItem.setValue(t);
    setTracking({ ...t });
  };

  const inOrigin = (o: Origin) => fOrigin === '*' || (fOrigin === 'mios' ? o !== 'otro' : o === fOrigin);

  const base = useMemo(() => Object.values(library).filter((l) => inOrigin(l.origin ?? 'propio')), [library, fOrigin]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = base
      .map((l) => ({
        ...l,
        origin: l.origin ?? 'propio',
        known: displayName(l, games[l.appid]) !== null,
        name: displayName(l, games[l.appid]) ?? `App ${l.appid}`,
        meta: games[l.appid],
        estado: tracking[l.appid]?.estado ?? '',
        roles: tracking[l.appid]?.roles ?? [],
        notas: tracking[l.appid]?.notas ?? '',
      }))
      .filter((r) =>
        (showUnknown || r.known) &&
        (!needle || r.name.toLowerCase().includes(needle)) &&
        (fEstado === '*' || r.estado === fEstado) &&
        (fRol === '*' || (fRol === '' ? !r.roles.length : r.roles.includes(fRol))));
    type Row = (typeof list)[number];
    const cmp: Record<Sort, (a: Row, b: Row) => number> = {
      horas: (a, b) => b.minutes - a.minutes,
      nombre: (a, b) => a.name.localeCompare(b.name),
      reciente: (a, b) => b.lastPlayed - a.lastPlayed,
    };
    return list.sort(cmp[sort]);
  }, [base, games, tracking, q, fEstado, fRol, sort, showUnknown]);

  /** Juegos sin datos de la tienda ni nombre de respaldo (retirados, bloqueados por región…). */
  const unknownCount = useMemo(
    () => base.filter((l) => displayName(l, games[l.appid]) === null).length, [base, games]);

  useEffect(() => setPage(1), [q, fEstado, fRol, sort, fOrigin, showUnknown]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const l of base) {
      const e = tracking[l.appid]?.estado ?? '';
      c[e] = (c[e] ?? 0) + 1;
    }
    return c;
  }, [base, tracking]);

  const doExport = async () => {
    const blob = new Blob([JSON.stringify(await exportBackup(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `backlog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (file?: File) => {
    if (!file) return;
    try {
      setStatus(`Importados ${await importBackup(JSON.parse(await file.text()))} registros.`);
      await load();
    } catch (e) {
      setStatus(`Error al importar: ${e instanceof Error ? e.message : e}`);
    }
  };

  const togglePanel = (p: Panel) => setPanel((cur) => (cur === p ? 'none' : p));
  const total = Object.keys(library).length;
  const estadoNames = taxonomy.estados.map((e) => e.name);
  // Valores huérfanos (p.ej. importados) se siguen mostrando para no perderlos.
  const options = (list: string[], current: string) => (current && !list.includes(current) ? [...list, current] : list);

  return (
    <main>
      <header className="top">
        <h1>Backlog Manager</h1>
        {lastSync && total ? (
          <button className={`icon ${busy ? 'spin' : ''}`} onClick={() => doSync()} disabled={busy}
            title={`Actualizar desde Steam · última: ${new Date(lastSync).toLocaleString('es-AR')}`} aria-label="Actualizar desde Steam"><span className="glyph">↻</span></button>
        ) : (
          <button onClick={() => doSync()} disabled={busy}>{busy ? 'Sincronizando…' : 'Sincronizar con Steam'}</button>
        )}
        <span className="spacer" />
        <button className={`icon ghost ${panel === 'config' ? 'on' : ''}`} onClick={() => togglePanel('config')}
          title="Configuración: estados, roles, API key, backup y cuenta" aria-label="Configuración">⚙</button>
      </header>
      {status && <p className="status">{status}</p>}
      <DataNotices onRestored={(m) => { setStatus(m); load(); }} onOpenConfig={() => setPanel('config')} />
      {switchTo && (
        <div className="status confirm">
          La sesión de Steam de este navegador es de <b>otra cuenta</b> que la vinculada.
          ¿Usar esta cuenta? Se reemplaza la biblioteca; estados, roles y notas se conservan.
          <button className="small" onClick={() => doSync(false, true)}>Usar esta cuenta</button>
          <button className="ghost small" onClick={() => setSwitchTo(null)}>Cancelar</button>
        </div>
      )}
      {panel === 'config' && (
        <div className="config">
          <TaxonomyPanel taxonomy={taxonomy} tracking={tracking} onChange={load} />
          <AccountPanel onExport={doExport} onImport={doImport} onStatus={setStatus} onChanged={load} canExport={total > 0} />
          <ApiKeyPanel onSaved={setStatus} />
          <AboutPanel />
        </div>
      )}

      {!total ? (
        <section className="empty">
          <p>
            Iniciá sesión en <a href="https://store.steampowered.com" target="_blank">la tienda de Steam</a> en este
            navegador y tocá <b>Sincronizar con Steam</b>. ¿Preferís no usar tu sesión? Configurá una <b>API key</b> en <b>⚙ Configuración</b>.
          </p>
        </section>
      ) : (
        <>
          <nav className="tabs">
            <button className={tab === 'biblioteca' ? 'on' : ''} onClick={() => setTab('biblioteca')}>Biblioteca</button>
            <button className={tab === 'mood' ? 'on' : ''} onClick={() => setTab('mood')}>¿Qué juego hoy?</button>
          </nav>
          {tab === 'mood' ? (
            <MoodPanel library={library} games={games} tracking={tracking} taxonomy={taxonomy} tagNames={tagNames} onUpdate={update} />
          ) : (
          <>
          <nav className="chips">
            <button className={fEstado === '*' ? 'on' : ''} onClick={() => setFEstado('*')}>Todos {base.length}</button>
            {[...estadoNames, ''].map((e) => (
              <button key={e || 'none'} className={fEstado === e ? 'on' : ''} onClick={() => setFEstado(e)}>
                {e || 'Sin clasificar'} {counts[e] ?? 0}
              </button>
            ))}
          </nav>
          <div className="filters">
            <input placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={fOrigin} onChange={(e) => setFOrigin(e.target.value as OriginFilter)}>
              {ORIGIN_FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select value={fRol} onChange={(e) => setFRol(e.target.value)}>
              <option value="*">Todos los roles</option>
              {taxonomy.roles.map((r) => <option key={r.name} title={r.desc}>{r.name}</option>)}
              <option value="">Sin rol</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="horas">Más horas</option>
              <option value="reciente">Jugado recientemente</option>
              <option value="nombre">Nombre</option>
            </select>
            <span className="muted">{rows.length} juegos</span>
          </div>
          {unknownCount > 0 && (
            <p className="muted hint">
              {showUnknown
                ? <>Mostrando {unknownCount} juegos sin datos de la tienda (retirados o no disponibles en tu región). </>
                : <>{unknownCount} juegos sin datos de la tienda están ocultos (retirados o no disponibles en tu región). </>}
              <button className="link-btn" onClick={() => setShowUnknown((s) => !s)}>{showUnknown ? 'Ocultarlos' : 'Mostrarlos'}</button>
            </p>
          )}
          <Pager page={page} total={rows.length} onPage={setPage} />
          <table>
            <thead>
              <tr><th>Juego</th><th>Horas</th><th>Último</th><th>Reseñas</th><th>Estado</th><th>Roles</th><th>Notas</th></tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={r.appid}>
                  <td>
                    <a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank">{r.name}</a>
                    {r.origin !== 'propio' && <span className={`badge ${r.origin}`}>{ORIGIN_LABEL[r.origin]}</span>}
                  </td>
                  <td className="num">{horas(r.minutes)}</td>
                  <td>{fecha(r.lastPlayed)}</td>
                  <td className="num" title={r.meta?.reviewLabel}>{r.meta?.reviewCount ? `${r.meta.percentPositive}%` : '—'}</td>
                  <td>
                    <select value={r.estado} onChange={(e) => update(r.appid, { estado: e.target.value })}>
                      <option value="">—</option>
                      {options(estadoNames, r.estado).map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td>
                    <RolePicker value={r.roles} roles={taxonomy.roles} onChange={(roles) => update(r.appid, { roles })} />
                  </td>
                  <td>
                    <NoteCell value={r.notas} onSave={(notas) => update(r.appid, { notas })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={rows.length} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />
          </>
          )}
        </>
      )}
      <Footer />
    </main>
  );
}
