import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { send } from '@/lib/messages';
import {
  exportBackup, gamesItem, importBackup, lastSyncItem, libraryItem, reviewsItem, tagNamesItem, taxonomyItem, trackingItem,
} from '@/lib/storage';
import type { ReviewsCache } from '@/lib/reviews';
import { acquiredAt, displayName, neverOpened } from '@/lib/library';
import {
  DEFAULT_TAXONOMY, type GameMeta, type LibraryEntry, type Origin, type Taxonomy, type Tracking,
} from '@/lib/types';
import { AboutPanel, Footer } from './AboutPanel';
import { applyBulk, type BulkOp } from '@/lib/bulk';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
import { LanguagePanel } from './LanguagePanel';
import { AccountMenu } from './AccountPanel';
import { BackupSection } from './BackupSection';
import { STEAM_LOGIN_URL } from '@/lib/account';
import { BulkBar } from './BulkBar';
import { ConfigDrawer } from './ConfigDrawer';
import { UpdateBanner } from './UpdateBanner';
import { UpdatesPanel } from './UpdatesPanel';
import { usePersistentState } from './usePersistentState';
import { DataNotices } from './DataNotices';
import { ApiKeyPanel } from './ApiKeyPanel';
import { Pager, PAGE_SIZE } from './Pager';
import { MoodPanel } from './MoodPanel';
import { NoteCell } from './NoteCell';
import { StarRating } from './StarRating';
import { RolePicker } from './RolePicker';
import { TaxonomyPanel } from './TaxonomyPanel';
import { hiddenSet, matchesEstados } from '@/lib/taxonomy';
import { iconUrl } from '@/lib/steam';
import { useGamePreview } from './GamePreview';
import { RecsPanel } from './RecsPanel';
import { MoodOptionsPanel } from './MoodOptionsPanel';
import { RemindersPanel } from './RemindersPanel';
import { ReminderToast } from './ReminderToast';
import { isAdult } from '@/lib/similarity';
import { Tip } from '@/components/Tip';

/** Al abrir la biblioteca se sincroniza solo si pasó más que esto desde la última vez. */
const AUTO_SYNC_AFTER_MS = 15 * 60 * 1000;

type Tab = 'biblioteca' | 'mood';
/** Filtros por defecto (el orden no cuenta como filtro: se recuerda aunque se reinicien). */
const DEFAULT_FILTERS = { origin: 'mios' as const, rol: '*' };
/** Selección de estados guardada antes de que fuera múltiple (un solo valor, '*' = todos). */
const legacyEstados = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem('bm:fEstado') ?? '"*"');
    return typeof v === 'string' && v !== '*' ? [v] : [];
  } catch { return []; }
};
type Sort = 'horas' | 'nombre' | 'reciente' | 'puntaje' | 'agregado';
type OriginFilter = 'mios' | Origin | '*';
type Panel = 'none' | 'config' | 'account';

const horas = (min: number) => (min ? `${(min / 60).toFixed(1)} h` : '—');
const ORIGIN_FILTERS: OriginFilter[] = ['mios', 'propio', 'familia', 'otro', '*'];
/** Valor del filtro de origen → clave de su texto (el asterisco no puede ir en una clave). */
const originFilterKey = (o: OriginFilter) => `library.origin.${o === '*' ? 'all' : o}` as const;

export function App() {
  const i = useI18n();
  const { t, tn, rich, locale } = i;
  const fecha = (s: number) => (s ? new Date(s * 1000).toLocaleDateString(locale) : '—');
  const [library, setLibrary] = useState<Record<number, LibraryEntry>>({});
  const [games, setGames] = useState<Record<number, GameMeta>>({});
  const [tracking, setTracking] = useState<Record<number, Tracking>>({});
  const [taxonomy, setTaxonomy] = useState<Taxonomy>(DEFAULT_TAXONOMY);
  const [tagNames, setTagNames] = useState<Record<number, string>>({});
  /** Reseñas del usuario en Steam (se actualizan también al abrir la página de un juego en la tienda). */
  const [reviews, setReviews] = useState<ReviewsCache | null>(null);
  useEffect(() => { void reviewsItem.getValue().then(setReviews); return reviewsItem.watch(setReviews); }, []);
  const [tab, setTab] = useState<Tab>('biblioteca');
  const [lastSync, setLastSync] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  // El último error de sincronización fue "sin sesión": el mensaje ofrece iniciar sesión en Steam.
  // Guarda el texto de ese mensaje: si después se muestra otro, el botón desaparece.
  const [loginFor, setLoginFor] = useState('');
  const [panel, setPanel] = useState<Panel>('none');
  const [q, setQ] = useState('');
  const [fOrigin, setFOrigin] = usePersistentState<OriginFilter>('fOrigin', DEFAULT_FILTERS.origin);
  // Estados elegidos en los chips; vacío = "Todos" (sin los ocultos).
  const [fEstadosRaw, setFEstados] = usePersistentState<string[]>('fEstados', legacyEstados());
  const fEstados = Array.isArray(fEstadosRaw) ? fEstadosRaw : [];
  const toggleEstado = (e: string) => setFEstados((cur) => {
    const list = Array.isArray(cur) ? cur : [];
    return list.includes(e) ? list.filter((x) => x !== e) : [...list, e];
  });
  const [fRol, setFRol] = usePersistentState<string>('fRol', DEFAULT_FILTERS.rol);
  const [sort, setSort] = usePersistentState<Sort>('sort', 'horas');
  // Solo comprados y nunca abiertos (ver neverOpened).
  const [fNever, setFNever] = usePersistentState('fNever', false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const [showUnknown, setShowUnknown] = usePersistentState('showUnknown', false);
  // Editor de estados y roles, debajo de los filtros (ya no es configuración).
  const [showTaxo, setShowTaxo] = useState(false);
  const taxoRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (showTaxo) taxoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [showTaxo]);
  /** SteamID de otra cuenta detectada al sincronizar (pide confirmación). */
  const [switchTo, setSwitchTo] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // Alto del bloque fijo superior, para que el encabezado de la tabla quede pegado justo debajo.
  const stickyRef = useRef<HTMLDivElement>(null);
  const [stickyH, setStickyH] = useState(0);
  useEffect(() => {
    const el = stickyRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStickyH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [undo, setUndo] = useState<{ prev: Record<number, Tracking>; label: string } | null>(null);
  // Hasta leer el almacenamiento por primera vez no se sabe si hay biblioteca: se muestra la carga, no el cartel de vincular.
  const [loaded, setLoaded] = useState(false);
  // Entrada escalonada de filas: solo la primera vez que se ve la tabla (paginar o filtrar no anima).
  const [rowsEnter, setRowsEnter] = useState(true);

  // Al cambiar de idioma se borran los avisos en pantalla (quedaron escritos en el idioma anterior).
  const firstLang = useRef(true);
  useEffect(() => {
    if (firstLang.current) { firstLang.current = false; return; }
    setStatus('');
    setUndo(null);
  }, [i.lang]);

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
    load().then((last) => { setLoaded(true); if (Date.now() - last > AUTO_SYNC_AFTER_MS) doSync(true); });
  }, []);

  const doSync = async (auto = false, switchAccount = false) => {
    setBusy(true);
    setSwitchTo(null);
    setStatus(auto ? t('sync.auto') : t('sync.running'));
    try {
      const r = await send({ type: 'sync', switchAccount });
      if (!r.ok && r.error.code === 'otherAccount') {
        setSwitchTo(String(r.error.params?.steamid ?? ''));
        setStatus('');
      } else if (r.ok) {
        const d = r.data;
        setStatus([
          t('sync.done', { total: d.total, own: d.byOrigin.propio, family: d.byOrigin.familia, other: d.byOrigin.otro, new: d.newGames }),
          t('sync.hours', { source: t(`sync.source.${d.playtimeSource}`) }),
          d.family === 'ok' ? '' : t(d.family === 'sin-grupo' ? 'sync.noFamily' : 'sync.familyUnavailable'),
        ].filter(Boolean).join(' '));
        await load();
      } else {
        const msg = t('common.error', { error: errorMessage(i, r.error) });
        setLoginFor(r.error.code === 'noSession' ? msg : '');
        setStatus(msg);
      }
    } catch (e) {
      setStatus(t('common.error', { error: errorMessage(i, e) }));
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

  const hidden = useMemo(() => hiddenSet(taxonomy), [taxonomy]);

  const [rows, neverCount] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = base
      .map((l) => ({
        ...l,
        origin: l.origin ?? 'propio',
        known: displayName(l, games[l.appid]) !== null,
        name: displayName(l, games[l.appid]) ?? t('library.unknownApp', { appid: l.appid }),
        meta: games[l.appid],
        estado: tracking[l.appid]?.estado ?? '',
        roles: tracking[l.appid]?.roles ?? [],
        notas: tracking[l.appid]?.notas ?? '',
        score: tracking[l.appid]?.personalScore,
        never: neverOpened({ ...l, origin: l.origin ?? 'propio' }, games[l.appid]),
        added: acquiredAt(l),
      }))
      .filter((r) =>
        (showUnknown || r.known) &&
        (!needle || r.name.toLowerCase().includes(needle)) &&
        matchesEstados(r.estado, fEstados, hidden) &&
        (fRol === '*' || (fRol === '' ? !r.roles.length : r.roles.includes(fRol))));
    type Row = (typeof list)[number];
    const cmp: Record<Sort, (a: Row, b: Row) => number> = {
      horas: (a, b) => b.minutes - a.minutes,
      nombre: (a, b) => a.name.localeCompare(b.name),
      reciente: (a, b) => b.lastPlayed - a.lastPlayed,
      // Sin puntuar al final; a igual puntaje, por nombre.
      puntaje: (a, b) => (b.score ?? 0) - (a.score ?? 0) || a.name.localeCompare(b.name),
      // Sin fecha conocida al final; a igual fecha, por nombre.
      agregado: (a, b) => (b.added ?? 0) - (a.added ?? 0) || a.name.localeCompare(b.name),
    };
    // El contador del chip cuenta lo que verías al activarlo (con los demás filtros aplicados).
    const never = list.filter((r) => r.never);
    return [(fNever ? never : list).sort(cmp[sort]), never.length] as const;
  }, [base, games, tracking, q, fEstados, hidden, fRol, sort, showUnknown, fNever, t]);
  /** Sin horas (sincronizado sin token ni API key) todo daría 0 minutos: el chip no tendría sentido. */
  const hasHours = useMemo(() => Object.values(library).some((l) => l.minutes > 0), [library]);

  /** Juegos sin datos de la tienda ni nombre de respaldo (retirados, bloqueados por región…). */
  const unknownCount = useMemo(
    () => base.filter((l) => displayName(l, games[l.appid]) === null).length, [base, games]);

  useEffect(() => { setPage(1); setSelected(new Set()); }, [q, fEstados.join('|'), fRol, sort, fOrigin, showUnknown, fNever]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtersActive = !!q || fOrigin !== DEFAULT_FILTERS.origin || fEstados.length > 0 || fRol !== DEFAULT_FILTERS.rol || fNever;
  const resetFilters = () => {
    setQ(''); setFOrigin(DEFAULT_FILTERS.origin); setFEstados([]); setFRol(DEFAULT_FILTERS.rol); setFNever(false);
  };

  // ---- Selección y cambios en lote ----
  const pageAllSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.appid));
  const pageSomeSelected = pageRows.some((r) => selected.has(r.appid));
  const toggleOne = (appid: number) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(appid)) n.delete(appid); else n.add(appid);
    return n;
  });
  const setMany = (appids: number[], value: boolean) => setSelected((s) => {
    const n = new Set(s);
    for (const id of appids) { if (value) n.add(id); else n.delete(id); }
    return n;
  });

  // Gestos: Shift+click selecciona el rango desde el último marcado; arrastrar marca (o desmarca) todo lo que recorre.
  const anchorRef = useRef<number | null>(null);
  const dragRef = useRef<boolean | null>(null);
  useEffect(() => {
    const stop = () => { dragRef.current = null; };
    document.addEventListener('mouseup', stop);
    return () => document.removeEventListener('mouseup', stop);
  }, []);
  const onSelDown = (e: React.MouseEvent, appid: number) => {
    if (e.button !== 0) return;
    e.preventDefault(); // evita seleccionar texto al arrastrar
    const anchor = anchorRef.current;
    if (e.shiftKey && anchor !== null) {
      const ids = rows.map((r) => r.appid);
      const [a, b] = [ids.indexOf(anchor), ids.indexOf(appid)].sort((x, y) => x - y);
      if (a! >= 0) { setMany(ids.slice(a, b! + 1), selected.has(anchor)); return; }
    }
    const value = !selected.has(appid);
    setMany([appid], value);
    dragRef.current = value;
    anchorRef.current = appid;
  };
  const onSelEnter = (appid: number) => {
    if (dragRef.current !== null) setMany([appid], dragRef.current);
  };
  const togglePage = () => setSelected((s) => {
    const n = new Set(s);
    for (const r of pageRows) { if (pageAllSelected) n.delete(r.appid); else n.add(r.appid); }
    return n;
  });
  const applyBulkOp = async (op: BulkOp) => {
    const prev = await trackingItem.getValue();
    const next = applyBulk(prev, selected, op);
    await trackingItem.setValue(next);
    setTracking(next);
    const gamesText = tn('common.games', selected.size);
    const label = op.type === 'estado' ? t('bulk.done.status', { games: gamesText, estado: op.value || t('common.unclassified') })
      : op.type === 'addRol' ? t('bulk.done.addRole', { games: gamesText, role: op.value })
      : t('bulk.done.removeRole', { games: gamesText, role: op.value });
    setUndo({ prev, label });
  };
  const undoBulk = async () => {
    if (!undo) return;
    await trackingItem.setValue(undo.prev);
    setTracking(undo.prev);
    setUndo(null);
  };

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
      setStatus(tn('backup.imported', await importBackup(JSON.parse(await file.text()))));
      await load();
    } catch (e) {
      setStatus(t('backup.importError', { error: errorMessage(i, e) }));
    }
  };

  const togglePanel = (p: Panel) => setPanel((cur) => (cur === p ? 'none' : p));
  const closePanel = useCallback(() => setPanel('none'), []);
  const total = Object.keys(library).length;
  const hasLibrary = loaded && total > 0;

  // Atajos: "/" enfoca la búsqueda; Esc la borra (o le saca el foco) y si no, cierra el editor de estados.
  // Los paneles que ya cierran con Esc (⚙, cuenta) tienen prioridad: con uno abierto no se hace nada acá.
  useEffect(() => {
    const editable = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
    const onKey = (e: KeyboardEvent) => {
      if (panel !== 'none' || !hasLibrary || e.ctrlKey || e.altKey || e.metaKey) return;
      const search = searchRef.current;
      if (e.key === '/' && !editable(e.target)) {
        e.preventDefault();
        if (tab !== 'biblioteca') setTab('biblioteca');
        // Si hubo que cambiar de pestaña, el input recién aparece en el próximo render.
        window.setTimeout(() => { searchRef.current?.focus(); searchRef.current?.select(); }, 0);
      } else if (e.key === 'Escape') {
        if (search && e.target === search) {
          e.preventDefault();
          if (q) setQ(''); else search.blur();
        } else if (!editable(e.target) && showTaxo) {
          setShowTaxo(false);
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panel, hasLibrary, tab, q, showTaxo]);
  useEffect(() => {
    if (!hasLibrary) return;
    const id = window.setTimeout(() => setRowsEnter(false), 1000);
    return () => window.clearTimeout(id);
  }, [hasLibrary]);
  const estadoNames = taxonomy.estados.map((e) => e.name);
  const preview = useGamePreview((appid) => t('library.previewAlt', { name: games[appid]?.name ?? String(appid) }));
  /** "Todos": la biblioteca sin los estados ocultos. */
  const visibleCount = base.length - [...hidden].reduce((n, e) => n + (counts[e] ?? 0), 0);
  // Valores huérfanos (p.ej. importados) se siguen mostrando para no perderlos.
  const options = (list: string[], current: string) => (current && !list.includes(current) ? [...list, current] : list);

  return (
    <main style={{ '--sticky-h': `${stickyH}px` } as React.CSSProperties}>
      {/* Bloque fijo: encabezado, pestañas y filtros quedan visibles al recorrer la tabla. */}
      <div className="sticky-top" ref={stickyRef}>
      <header className="top">
        <h1 className="brand"><img src="/icon/48.png" alt="" width={28} height={28} />Backlog Manager</h1>
        <span className="spacer" />
        <AccountMenu open={panel === 'account'} onToggle={() => togglePanel('account')} onClose={closePanel}
          onOpenConfig={() => setPanel('config')} lastSync={lastSync} busy={busy}
          onSync={(switchAccount) => doSync(false, switchAccount)} onStatus={setStatus} onChanged={load} />
        <button className={`icon ghost ${panel === 'config' ? 'on' : ''}`} onClick={() => togglePanel('config')}
          title={t('config.help')} aria-label={t('config.title')}>⚙</button>
      </header>
      {status && (
        <p className="status confirm">
          <span className="grow">{status}</span>
          {loginFor === status && <a className="btn small" href={STEAM_LOGIN_URL} target="_blank" rel="noreferrer">{t('account.login')}</a>}
          <button className="ghost small" onClick={() => setStatus('')} aria-label={t('common.close')}>✕</button>
        </p>
      )}
      <UpdateBanner />
      <DataNotices onRestored={(m) => { setStatus(m); load(); }} onOpenConfig={() => setPanel('config')} />
      {switchTo && (
        <div className="status confirm">
          {rich('sync.otherAccount')}
          <button className="small" onClick={() => doSync(false, true)}>{t('sync.useThisAccount')}</button>
          <button className="ghost small" onClick={() => setSwitchTo(null)}>{t('common.cancel')}</button>
        </div>
      )}
      {total > 0 && (
        <nav className="tabs">
          <button className={tab === 'biblioteca' ? 'on' : ''} onClick={() => setTab('biblioteca')}>{t('tabs.library')}</button>
          <button className={tab === 'mood' ? 'on' : ''} onClick={() => setTab('mood')}>{t('tabs.mood')}</button>
        </nav>
      )}
      {total > 0 && tab === 'biblioteca' && (
        <>
          <nav className="chips">
            <button className={fEstados.length ? '' : 'on'} onClick={() => setFEstados([])} title={t('library.allHelp')}>
              {t('library.all')} {visibleCount}
            </button>
            {[...estadoNames, ''].map((e) => (
              <button key={e || 'none'} aria-pressed={fEstados.includes(e)}
                className={[fEstados.includes(e) ? 'on' : '', hidden.has(e) ? 'is-hidden' : ''].filter(Boolean).join(' ')}
                title={hidden.has(e) ? t('library.hiddenChipHelp') : undefined}
                onClick={() => toggleEstado(e)}>
                {hidden.has(e) && <EyeOff />}{e || t('common.unclassified')} {counts[e] ?? 0}
              </button>
            ))}
            <button className={`edit-taxo ${showTaxo ? 'on' : ''}`} onClick={() => setShowTaxo((v) => !v)} aria-expanded={showTaxo}
              title={t('taxonomy.editHelp')}>✎ {t('taxonomy.edit')}</button>
          </nav>
          <div className="filters">
            <input ref={searchRef} type="search" placeholder={t('library.search')} title={t('library.searchHelp')} value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={fOrigin} onChange={(e) => setFOrigin(e.target.value as OriginFilter)}>
              {ORIGIN_FILTERS.map((v) => <option key={v} value={v}>{t(originFilterKey(v))}</option>)}
            </select>
            <select value={fRol} onChange={(e) => setFRol(e.target.value)}>
              <option value="*">{t('library.allRoles')}</option>
              {taxonomy.roles.map((r) => <option key={r.name} title={r.desc}>{r.name}</option>)}
              <option value="">{t('library.noRole')}</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} title={sort === 'agregado' ? t('library.sort.addedHelp') : undefined}>
              <option value="horas">{t('library.sort.hours')}</option>
              <option value="reciente">{t('library.sort.recent')}</option>
              <option value="agregado" title={t('library.sort.addedHelp')}>{t('library.sort.added')}</option>
              <option value="nombre">{t('library.sort.name')}</option>
              <option value="puntaje">{t('library.sort.rating')}</option>
            </select>
            {hasHours && (
              <button className={`chip never-chip ${fNever ? 'on' : ''}`} aria-pressed={fNever} onClick={() => setFNever((v) => !v)}
                title={t('library.neverOpenedHelp')}>
                {t('library.neverOpened')} {neverCount}
              </button>
            )}
            <span className="muted">{tn('common.games', rows.length)}</span>
            {filtersActive && (
              <button className="ghost small reset" onClick={resetFilters} title={t('library.resetHelp')}>
                ✕ {t('library.reset')}
              </button>
            )}
          </div>
          {undo && (
            <div className="status confirm">
              ✓ {undo.label}.
              <button className="ghost small" onClick={undoBulk}>{t('common.undo')}</button>
              <button className="ghost small" onClick={() => setUndo(null)} aria-label={t('common.close')}>✕</button>
            </div>
          )}
          {selected.size > 0 && (
            <BulkBar count={selected.size} totalFiltered={rows.length} taxonomy={taxonomy}
              onSelectAllFiltered={() => setSelected(new Set(rows.map((r) => r.appid)))}
              onClear={() => setSelected(new Set())} onApply={applyBulkOp} />
          )}
          <Pager page={page} total={rows.length} onPage={setPage} />
        </>
      )}
      </div>

      {showTaxo && total > 0 && tab === 'biblioteca' && (
        <div ref={taxoRef} className="taxo-inline">
          <TaxonomyPanel taxonomy={taxonomy} tracking={tracking} unclassifiedCount={counts[''] ?? 0} onChange={load} />
          <button className="ghost small" onClick={() => setShowTaxo(false)}>{t('common.close')}</button>
        </div>
      )}

      <ConfigDrawer open={panel === 'config'} onClose={closePanel}>
        <LanguagePanel />
        <section className="panel">
          <BackupSection canExport={total > 0} onExport={doExport} onImport={doImport} onStatus={setStatus} onChanged={load} />
        </section>
        <RecsPanel />
        <MoodOptionsPanel />
        <RemindersPanel taxonomy={taxonomy} />
        <ApiKeyPanel onSaved={setStatus} />
        <UpdatesPanel />
        <AboutPanel />
      </ConfigDrawer>

      {!loaded || (!total && busy) ? (
        <LoadingTable label={t('library.loading')} />
      ) : !total ? (
        <section className="empty">
          <p>{rich('library.empty')}</p>
          <button onClick={() => setPanel('account')}>{t('library.linkCta')}</button>
        </section>
      ) : tab === 'mood' ? (
        <div key="mood" className="fade-in">
          <MoodPanel library={library} games={games} tracking={tracking} taxonomy={taxonomy} tagNames={tagNames} onUpdate={update} />
        </div>
      ) : (
        <div key="lib" className="fade-in">
          <table>
            <thead>
              <tr>
                <th className="sel">
                  <input type="checkbox" checked={pageAllSelected} aria-label={t('library.selectPage')}
                    ref={(el) => { if (el) el.indeterminate = !pageAllSelected && pageSomeSelected; }}
                    onChange={togglePage} title={t('library.selectPageHelp')} />
                </th>
                <th>{t('library.col.game')}</th><th>{t('library.col.hours')}</th>{sort === 'agregado' ? <th title={t('library.sort.addedHelp')}>{t('library.col.added')}</th> : <th>{t('library.col.last')}</th>}<th>{t('library.col.reviews')}</th>
                <th>{t('library.col.status')}</th><th>{t('library.col.roles')}</th><th title={t('library.col.myRatingHelp')}>{t('library.col.myRating')}</th><th className="note-col">{t('library.col.notes')}</th></tr>
            </thead>
            <tbody className={rowsEnter ? 'rows-enter' : undefined}>
              {pageRows.map((r, idx) => (
                <tr key={r.appid} className={selected.has(r.appid) ? 'selected' : ''} style={{ '--i': idx } as React.CSSProperties}>
                  <td className="sel" onMouseDown={(e) => onSelDown(e, r.appid)} onMouseEnter={() => onSelEnter(r.appid)}
                    title={t('library.selectHelp')}>
                    {/* El mouse lo maneja la celda; la casilla queda para el teclado (Espacio). */}
                    <input type="checkbox" checked={selected.has(r.appid)} onChange={() => toggleOne(r.appid)} aria-label={t('library.selectGame', { name: r.name })} />
                  </td>
                  <td>
                    <span className="game-name">
                      <GameIcon appid={r.appid} hash={r.meta?.icon} />
                      <a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank" {...preview.bind(r.appid)}>{r.name}</a>
                    </span>
                    {r.origin !== 'propio' && <span className={`badge ${r.origin}`}>{t(`library.badge.${r.origin}`)}</span>}
                    {games[r.appid] && isAdult(games[r.appid]!) && <span className="badge adult" title={t('library.adultHelp')}>+18</span>}
                  </td>
                  <td className="num">{horas(r.minutes)}</td>
                  {sort !== 'agregado' ? <td>{fecha(r.lastPlayed)}</td>
                    : r.added && r.acquiredGuess ? (
                      <td className="added-guess">
                        {fecha(r.added / 1000)}{' '}
                        <Tip text={t(r.acquiredGuess === 'family' ? 'library.addedFamily' : 'library.addedFirstPlay')}>
                          <span className="info-icon" tabIndex={0} aria-label={t(r.acquiredGuess === 'family' ? 'library.addedFamily' : 'library.addedFirstPlay')}>i</span>
                        </Tip>
                      </td>
                    )
                    : <td>{r.added ? fecha(r.added / 1000) : '—'}</td>}
                  <td className="num" title={r.meta?.reviewCount ? tn('library.reviewsHelp', r.meta.reviewCount, { percent: r.meta.percentPositive }) : undefined}>{r.meta?.reviewCount ? `${r.meta.percentPositive}%` : '—'}</td>
                  <td>
                    <select className={`estado-select ${hidden.has(r.estado) ? 'is-hidden' : ''}`} value={r.estado}
                      title={hidden.has(r.estado) ? t('library.hiddenRowHelp', { estado: r.estado || t('common.unclassified') }) : r.estado || undefined} onChange={(e) => update(r.appid, { estado: e.target.value })}>
                      <option value="">—</option>
                      {options(estadoNames, r.estado).map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td>
                    <RolePicker value={r.roles} roles={taxonomy.roles} onChange={(roles) => update(r.appid, { roles })} />
                  </td>
                  <td>
                    <StarRating value={r.score} onChange={(personalScore) => update(r.appid, { personalScore })} />
                  </td>
                  <td className="note-col">
                    <NoteCell appid={r.appid} value={r.notas} onSave={(notas) => update(r.appid, { notas })}
                      review={reviews?.byApp[r.appid]} canReview={r.origin === 'propio'} steamid={reviews?.steamid} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={rows.length} onPage={(p) => { setPage(p); window.scrollTo({ top: 0 }); }} />
          {unknownCount > 0 && (
            <p className="muted hint unknown-foot">
              {tn(showUnknown ? 'library.unknownShown' : 'library.unknownHidden', unknownCount)}{' '}
              <button className="link-btn" onClick={() => setShowUnknown((s) => !s)}>{showUnknown ? t('library.hideThem') : t('library.showThem')}</button>
            </p>
          )}
          {preview.node}
        </div>
      )}
      <ReminderToast library={library} games={games} tracking={tracking} taxonomy={taxonomy}
        active={hasLibrary && !busy} onUpdate={update} />
      <Footer />
    </main>
  );
}

/** Ojo tachado: marca de estado oculto en los chips. */
function EyeOff() {
  return (
    <svg className="eye-off" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

/** Ícono del juego; si no hay o no carga, el mismo espacio vacío (los nombres quedan alineados). */
function GameIcon({ appid, hash }: { appid: number; hash?: string }) {
  const [failed, setFailed] = useState(false);
  if (!hash || failed) return <span className="game-icon no-icon" aria-hidden="true" />;
  return <img className="game-icon" src={iconUrl(appid, hash)} alt="" width={20} height={20} loading="lazy" onError={() => setFailed(true)} />;
}

/** Primera carga: una tabla de mentira desenfocada con un spinner encima. */
function LoadingTable({ label }: { label: string }) {
  return (
    <div className="loading-table" role="status" aria-live="polite">
      <div className="skeleton" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="sk-row">
            <span className="sk sk-icon" /><span className="sk sk-name" style={{ width: `${30 + ((i * 17) % 25)}%` }} />
            <span className="sk sk-num" /><span className="sk sk-num" /><span className="sk sk-sel" /><span className="sk sk-stars" />
          </div>
        ))}
      </div>
      <div className="loading-over">
        <span className="spinner" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}
