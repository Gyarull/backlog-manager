import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { send } from '@/lib/messages';
import {
  exportBackup, gamesItem, importBackup, lastSyncItem, libraryItem, mutateTracking, reviewsItem, settingsItem, tagNamesItem, taxonomyItem, trackingItem,
} from '@/lib/storage';
import type { ReviewsCache } from '@/lib/reviews';
import { acquiredAt, displayName, neverOpened } from '@/lib/library';
import {
  DEFAULT_TAXONOMY, type GameMeta, type LibraryEntry, type Origin, type Taxonomy, type Tracking,
} from '@/lib/types';
import { AboutStrip, Footer } from './AboutPanel';
import { SettingsDrawer } from './SettingsDrawer';
import type { ConfigCategory } from '@/lib/configCategories';
import { applyBulkWithUndo, type BulkOp, type BulkUndo, undoBulk } from '@/lib/bulk';
import { useI18n } from '@/components/i18n';
import { errorMessage } from '@/components/errorMessage';
import { AccountMenu } from './AccountPanel';
import { buildWorkbook } from './excelExport';
import { STEAM_LOGIN_URL } from '@/lib/account';
import { BulkBar } from './BulkBar';
import { Drawer } from './Drawer';
import { UpdateBanner } from './UpdateBanner';
import { usePersistentState } from './usePersistentState';
import { DataNotices } from './DataNotices';
import { Pager, PAGE_SIZE } from './Pager';
import { MoodPanel } from './MoodPanel';
import { NoteCell } from './NoteCell';
import { StarRating } from './StarRating';
import { RolePicker } from './RolePicker';
import { TaxonomyPanel } from './TaxonomyPanel';
import { hiddenSet, matchesEstados, pickEstado } from '@/lib/taxonomy';
import { iconUrl } from '@/lib/steam';
import { useGamePreview } from './GamePreview';
import { NotificationCenter, useNotify } from './Notifications';
import { isAdult, isVrOnly } from '@/lib/similarity';
import { compareRows, DEFAULT_SORT, nextSort, type SortKey, type SortState } from '@/lib/sort';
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
type OriginFilter = 'mios' | Origin | '*';
type Panel = 'none' | 'config' | 'account' | 'taxonomy';

/** Tecla para sumar estados al filtro: Cmd en Mac, Ctrl en el resto. */
const MOD_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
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
  /** Avisos (sincronización, respaldo, errores): van a la pila de notificaciones de abajo a la derecha. */
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<Panel>('none');
  const [q, setQ] = useState('');
  const [fOrigin, setFOrigin] = usePersistentState<OriginFilter>('fOrigin', DEFAULT_FILTERS.origin);
  // Estados elegidos en los chips; vacío = "Todos" (sin los ocultos).
  const [fEstadosRaw, setFEstados] = usePersistentState<string[]>('fEstados', legacyEstados());
  const fEstados = Array.isArray(fEstadosRaw) ? fEstadosRaw : [];
  // Clic: solo ese estado. Ctrl/Cmd+clic: lo suma o lo saca (selección múltiple).
  const toggleEstado = (e: string, multi: boolean) => setFEstados((cur) => pickEstado(Array.isArray(cur) ? cur : [], e, multi));
  const [fRol, setFRol] = usePersistentState<string>('fRol', DEFAULT_FILTERS.rol);
  // Orden por columna (clic en el encabezado). Arranca por "Último" (lo jugado hace menos primero) cada vez que se abre
  // la página, y vuelve a ese orden al tocar un chip de estado.
  const [sortRaw, setSort] = useState<SortState>(DEFAULT_SORT);
  const sort: SortState = sortRaw && typeof sortRaw === 'object' && 'key' in sortRaw ? sortRaw : DEFAULT_SORT;
  const sortBy = (key: SortKey) => setSort((cur) => nextSort(cur && typeof cur === 'object' ? cur : DEFAULT_SORT, key));
  const firstEstados = useRef(true);
  useEffect(() => {
    if (firstEstados.current) { firstEstados.current = false; return; }
    setSort(DEFAULT_SORT);
  }, [fEstados.join('|')]);
  // Solo comprados y nunca abiertos (ver neverOpened).
  const [fNever, setFNever] = usePersistentState('fNever', false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const [showUnknown, setShowUnknown] = usePersistentState('showUnknown', false);
  // Asistente de "¿Qué juego hoy?" (sin IA, local): activado salvo que se apague en ⚙.
  const [chatBot, setChatBot] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => {
    settingsItem.getValue().then((s) => setChatBot(s.chatBot !== false));
    return settingsItem.watch((s) => setChatBot(s?.chatBot !== false));
  }, []);
  // La primera vez que se abre "¿Qué juego hoy?", un aviso cuenta que existe (una sola vez).
  useEffect(() => {
    if (tab !== 'mood' || !chatBot || localStorage.getItem('bm:chatNew')) return;
    localStorage.setItem('bm:chatNew', '1');
    notify(t('bot.offer'), { action: { label: t('bot.try'), onClick: () => setChatOpen(true) } });
  }, [tab, chatBot]);
  // "No tengo VR" (⚙): los juegos que solo se juegan con casco se ocultan, salvo que se pida verlos desde el aviso al pie.
  const [hideVr, setHideVr] = useState(false);
  const [showVr, setShowVr] = usePersistentState('showVr', false);
  useEffect(() => {
    settingsItem.getValue().then((s) => setHideVr(s.hideVr === true));
    return settingsItem.watch((s) => setHideVr(s?.hideVr === true));
  }, []);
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
  const [undo, setUndo] = useState<{ data: BulkUndo; label: string } | null>(null);
  // Hasta leer el almacenamiento por primera vez no se sabe si hay biblioteca: se muestra la carga, no el cartel de vincular.
  const [loaded, setLoaded] = useState(false);
  // Entrada escalonada de filas: solo la primera vez que se ve la tabla (paginar o filtrar no anima).
  const [rowsEnter, setRowsEnter] = useState(true);

  // Al cambiar de idioma se borran los avisos en pantalla (quedaron escritos en el idioma anterior).
  const firstLang = useRef(true);
  useEffect(() => {
    if (firstLang.current) { firstLang.current = false; return; }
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
    try {
      const r = await send({ type: 'sync', switchAccount });
      if (!r.ok && r.error.code === 'otherAccount') {
        setSwitchTo(String(r.error.params?.steamid ?? ''));
      } else if (r.ok) {
        const d = r.data;
        notify([
          t('sync.done', { total: d.total, own: d.byOrigin.propio, family: d.byOrigin.familia, other: d.byOrigin.otro, new: d.newGames }),
          t('sync.hours', { source: t(`sync.source.${d.playtimeSource}`) }),
          d.family === 'ok' ? '' : t(d.family === 'sin-grupo' ? 'sync.noFamily' : 'sync.familyUnavailable'),
        ].filter(Boolean).join(' '));
        await load();
      } else {
        const msg = t('common.error', { error: errorMessage(i, r.error) });
        notify(msg, { error: true, ...(r.error.code === 'noSession' ? { action: { label: t('account.login'), href: STEAM_LOGIN_URL } } : {}) });
      }
    } catch (e) {
      notify(t('common.error', { error: errorMessage(i, e) }), { error: true });
    }
    setBusy(false);
  };

  // La tabla sigue a lo guardado: también lo que cambia otra pestaña, la importación de reseñas o un respaldo restaurado.
  useEffect(() => trackingItem.watch((v) => setTracking(v ?? {})), []);

  const update = async (appid: number, patch: Partial<Tracking>) => {
    const next = await mutateTracking((cur) => {
      cur[appid] = { estado: '', roles: [], ...cur[appid], ...patch, updatedAt: Date.now() };
      return cur;
    });
    setTracking(next);
  };

  const inOrigin = (o: Origin) => fOrigin === '*' || (fOrigin === 'mios' ? o !== 'otro' : o === fOrigin);

  const inOriginList = useMemo(() => Object.values(library).filter((l) => inOrigin(l.origin ?? 'propio')), [library, fOrigin]);
  /** Juegos VR ocultos (o mostrados a pedido) por la opción "No tengo VR". */
  const vrCount = useMemo(
    () => (hideVr ? inOriginList.filter((l) => games[l.appid] && isVrOnly(games[l.appid]!)).length : 0), [hideVr, inOriginList, games]);
  // Lo oculto por VR no entra en la tabla ni en los contadores de los chips.
  const base = useMemo(
    () => (hideVr && !showVr ? inOriginList.filter((l) => !(games[l.appid] && isVrOnly(games[l.appid]!))) : inOriginList),
    [hideVr, showVr, inOriginList, games]);

  const hidden = useMemo(() => hiddenSet(taxonomy), [taxonomy]);

  const estadoIndexOf = useMemo(() => new Map(taxonomy.estados.map((e, idx) => [e.name, idx])), [taxonomy]);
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
        reviews: games[l.appid]?.reviewCount ? games[l.appid]!.percentPositive : undefined,
        estadoIndex: estadoIndexOf.get(tracking[l.appid]?.estado ?? ''),
      }))
      .filter((r) =>
        (showUnknown || r.known) &&
        (!needle || r.name.toLowerCase().includes(needle)) &&
        matchesEstados(r.estado, fEstados, hidden) &&
        (fRol === '*' || (fRol === '' ? !r.roles.length : r.roles.includes(fRol))));
    const cmp = compareRows(sort);
    // El contador del chip cuenta lo que verías al activarlo (con los demás filtros aplicados).
    const never = list.filter((r) => r.never);
    return [(fNever ? never : list).sort(cmp), never.length] as const;
  }, [base, games, tracking, q, fEstados, hidden, fRol, sort.key, sort.dir, showUnknown, fNever, t, estadoIndexOf]);
  /** Sin horas (sincronizado sin token ni API key) todo daría 0 minutos: el chip no tendría sentido. */
  const hasHours = useMemo(() => Object.values(library).some((l) => l.minutes > 0), [library]);

  /** Juegos sin datos de la tienda ni nombre de respaldo (retirados, bloqueados por región…). */
  const unknownCount = useMemo(
    () => base.filter((l) => displayName(l, games[l.appid]) === null).length, [base, games]);

  useEffect(() => { setPage(1); setSelected(new Set()); }, [q, fEstados.join('|'), fRol, sort.key, sort.dir, fOrigin, showUnknown, fNever, hideVr, showVr]);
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
    const held: { undo?: BulkUndo } = {};
    const next = await mutateTracking((cur) => {
      const r = applyBulkWithUndo(cur, selected, op);
      held.undo = r.undo;
      return r.next;
    });
    setTracking(next);
    const gamesText = tn('common.games', selected.size);
    const label = op.type === 'estado' ? t('bulk.done.status', { games: gamesText, estado: op.value || t('common.unclassified') })
      : op.type === 'addRol' ? t('bulk.done.addRole', { games: gamesText, role: op.value })
      : t('bulk.done.removeRole', { games: gamesText, role: op.value });
    if (held.undo) setUndo({ data: held.undo, label });
  };
  const doUndo = async () => {
    if (!undo) return;
    setTracking(await mutateTracking((cur) => undoBulk(cur, undo.data)));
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

  /** Planilla de Excel con toda la biblioteca (para leer o guardar afuera; no se vuelve a importar). */
  const doExportXlsx = () => {
    try {
      const { bytes, count } = buildWorkbook(i, { library, games, tracking, reviews, taxonomy, tagNames });
      const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `backlog-manager-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify(t('export.done', { games: tn('common.games', count) }));
    } catch (e) {
      notify(t('export.error', { error: errorMessage(i, e) }), { error: true });
    }
  };

  const doImport = async (file?: File) => {
    if (!file) return;
    try {
      notify(tn('backup.imported', await importBackup(JSON.parse(await file.text()))));
      await load();
    } catch (e) {
      notify(t('backup.importError', { error: errorMessage(i, e) }), { error: true });
    }
  };

  const togglePanel = (p: Panel) => setPanel((cur) => (cur === p ? 'none' : p));
  /** Abre ⚙ y, si se indica, despliega y muestra esa categoría. */
  const [configFocus, setConfigFocus] = useState<{ id: ConfigCategory; n: number } | null>(null);
  const openConfig = (id?: ConfigCategory) => { setPanel('config'); if (id) setConfigFocus({ id, n: Date.now() }); };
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
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panel, hasLibrary, tab, q]);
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
          onOpenConfig={() => openConfig('advanced')} lastSync={lastSync} busy={busy} onExport={total > 0 ? doExport : undefined}
          onSync={(switchAccount) => doSync(false, switchAccount)} onStatus={notify} onChanged={load} />
        <button className={`icon ghost ${panel === 'config' ? 'on' : ''}`} onClick={() => togglePanel('config')}
          title={t('config.help')} aria-label={t('config.title')}>⚙</button>
      </header>
      <UpdateBanner />
      <DataNotices onRestored={(m) => { notify(m); load(); }} onOpenConfig={() => openConfig('data')} />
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
            {/* Abre el panel de estados y roles desde la izquierda (del lado del botón). No es un filtro: otro estilo y un separador. */}
            <button className={`taxo-btn ${panel === 'taxonomy' ? 'open' : ''}`} onClick={() => togglePanel('taxonomy')}
              aria-expanded={panel === 'taxonomy'} aria-label={t('taxonomy.editHelp')} title={t('taxonomy.editHelp')}>
              <PencilIcon />
            </button>
            <span className="chips-sep" aria-hidden="true" />
            <button className={fEstados.length ? '' : 'on'} aria-pressed={!fEstados.length} onClick={() => setFEstados([])}
              title={t('library.allHelp', { key: MOD_KEY })}>
              {!fEstados.length && <span className="chip-check" aria-hidden="true">✓</span>}{t('library.all')}<span className="chip-count">{visibleCount}</span>
            </button>
            {[...estadoNames, ''].map((e) => {
              const on = fEstados.includes(e);
              return (
                <button key={e || 'none'} aria-pressed={on}
                  className={[on ? 'on' : '', hidden.has(e) ? 'is-hidden' : ''].filter(Boolean).join(' ')}
                  title={hidden.has(e) ? t('library.hiddenChipHelp') : t(on ? 'library.chipOnHelp' : 'library.chipHelp', { key: MOD_KEY })}
                  onClick={(ev) => toggleEstado(e, ev.ctrlKey || ev.metaKey)}>
                  {on && <span className="chip-check" aria-hidden="true">✓</span>}
                  {hidden.has(e) && !on && <EyeOff />}{e || t('common.unclassified')}<span className="chip-count">{counts[e] ?? 0}</span>
                </button>
              );
            })}
            {fEstados.length > 0 && (
              <button className="ghost small chips-clear" onClick={() => setFEstados([])} title={t('library.clearEstadosHelp')}>
                ✕ {t('library.clearEstados')}
              </button>
            )}
          </nav>
          {fEstados.length > 0 && (
            <p className="chips-showing muted">
              {rich('library.showing', { list: fEstados.map((e) => e || t('common.unclassified')).join(' + ') })}
            </p>
          )}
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
            {hasHours && (
              <button className={`chip never-chip ${fNever ? 'on' : ''}`} aria-pressed={fNever} onClick={() => setFNever((v) => !v)}
                title={t('library.neverOpenedHelp')}>
                {t('library.neverOpened')}<span className="chip-count">{neverCount}</span>
              </button>
            )}
            <button className={`chip never-chip ${sort.key === 'agregado' ? 'on' : ''}`} aria-pressed={sort.key === 'agregado'}
              onClick={() => setSort(sort.key === 'agregado' ? DEFAULT_SORT : { key: 'agregado', dir: 'desc' })}
              title={t('library.sort.addedHelp')}>
              {t('library.sort.added')}
            </button>
            <span className="muted">{tn('common.games', rows.length)}</span>
            <Tip text={t('export.buttonHelp')} align="right">
              <button className="ghost small export-xlsx" onClick={doExportXlsx} aria-label={t('export.buttonHelp')}>
                <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 2.5v7.5M4.8 7 8 10.2 11.2 7M2.8 11.5v1.7h10.4v-1.7" />
                </svg>
              </button>
            </Tip>
            {filtersActive && (
              <button className="ghost small reset" onClick={resetFilters} title={t('library.resetHelp')}>
                ✕ {t('library.reset')}
              </button>
            )}
          </div>
          {undo && (
            <div className="status confirm">
              ✓ {undo.label}.
              <button className="ghost small" onClick={doUndo}>{t('common.undo')}</button>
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


      <Drawer open={panel === 'taxonomy' && total > 0} onClose={closePanel} title={t('taxonomy.title')} side="left">
        <TaxonomyPanel taxonomy={taxonomy} tracking={tracking} unclassifiedCount={counts[''] ?? 0} onChange={load} />
      </Drawer>

      <Drawer open={panel === 'config'} onClose={closePanel} title={t('config.title')} footer={<AboutStrip />}>
        <SettingsDrawer taxonomy={taxonomy} canExport={total > 0} onExport={doExport} onExportXlsx={doExportXlsx} onImport={doImport}
          onStatus={notify} onChanged={load} focus={configFocus} />
      </Drawer>

      {!loaded || (!total && busy) ? (
        <LoadingTable label={t('library.loading')} />
      ) : !total ? (
        <section className="empty">
          <p>{rich('library.empty')}</p>
          <button onClick={() => setPanel('account')}>{t('library.linkCta')}</button>
        </section>
      ) : tab === 'mood' ? (
        <div key="mood" className="fade-in">
          <MoodPanel library={library} games={games} tracking={tracking} taxonomy={taxonomy} tagNames={tagNames} onUpdate={update}
            chatEnabled={chatBot} chatOpen={chatOpen} onChatOpenChange={setChatOpen} />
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
                <SortTh k="nombre" sort={sort} onSort={sortBy}>{t('library.col.game')}</SortTh>
                <SortTh k="horas" sort={sort} onSort={sortBy} className="num">{t('library.col.hours')}</SortTh>
                {sort.key === 'agregado'
                  ? <SortTh k="agregado" sort={sort} onSort={sortBy} title={t('library.sort.addedHelp')}>{t('library.col.added')}</SortTh>
                  : <SortTh k="reciente" sort={sort} onSort={sortBy}>{t('library.col.last')}</SortTh>}
                <SortTh k="resenas" sort={sort} onSort={sortBy} className="num">{t('library.col.reviews')}</SortTh>
                <SortTh k="estado" sort={sort} onSort={sortBy}>{t('library.col.status')}</SortTh>
                <th>{t('library.col.roles')}</th>
                <SortTh k="puntaje" sort={sort} onSort={sortBy} title={t('library.col.myRatingHelp')}>{t('library.col.myRating')}</SortTh>
                <th className="note-col">{t('library.col.notes')}</th></tr>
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
                    {games[r.appid] && isVrOnly(games[r.appid]!) && <span className="badge vr" title={t('library.vrHelp')}>{t('library.vrBadge')}</span>}
                  </td>
                  <td className="num">{horas(r.minutes)}</td>
                  {sort.key !== 'agregado' ? <td>{fecha(r.lastPlayed)}</td>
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
          {vrCount > 0 && (
            <p className="muted hint unknown-foot">
              {tn(showVr ? 'library.vrShown' : 'library.vrHidden', vrCount)}{' '}
              <button className="link-btn" onClick={() => setShowVr((s) => !s)}>{showVr ? t('library.hideThem') : t('library.showThem')}</button>
            </p>
          )}
          {preview.node}
        </div>
      )}
      <NotificationCenter library={library} games={games} tracking={tracking} taxonomy={taxonomy}
        active={hasLibrary && !busy} busy={busy} onUpdate={update} />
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

/** Lápiz: editar la fila de estados (y los roles) en el panel lateral. */
function PencilIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  );
}

/** Encabezado que ordena la tabla: primer clic en el sentido natural, el segundo lo invierte. */
function SortTh({ k, sort, onSort, className, title, children }: {
  k: SortKey; sort: SortState; onSort: (k: SortKey) => void; className?: string; title?: string; children: React.ReactNode;
}) {
  const { t } = useI18n();
  const on = sort.key === k;
  return (
    <th className={[className, 'sortable', on ? 'sorted' : ''].filter(Boolean).join(' ')}
      aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} title={title}>
      <button type="button" className="th-sort" onClick={() => onSort(k)}
        title={t(on ? (sort.dir === 'asc' ? 'library.sortedAsc' : 'library.sortedDesc') : 'library.sortHelp')}>
        {children}<span className="sort-arrow" aria-hidden="true">{on ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
      </button>
    </th>
  );
}
