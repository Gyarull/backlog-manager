import { libraryRows, storeUrl, summarize, type ExportInput } from '@/lib/exportSheet';
import { writeXlsx, type Cell, type Column, type Sheet } from '@/lib/xlsx';
import type { Translator } from '@/lib/i18n';

/** Arma la planilla (hojas "Biblioteca" y "Resumen") con los textos en el idioma de la interfaz. */
export function buildWorkbook(i: Pick<Translator, 't'>, data: ExportInput, now = Date.now()): { bytes: Uint8Array; count: number } {
  const { t } = i;
  const rows = libraryRows(data);
  const col = (key: Parameters<typeof t>[0], width: number, kind: Column['kind'] = 'text'): Column => ({ header: t(key), width, kind });

  const library: Sheet = {
    name: t('export.sheet.library'),
    table: true,
    columns: [
      col('export.col.game', 40), col('export.col.status', 16), col('export.col.roles', 22), col('export.col.score', 11, 'int'),
      col('export.col.review', 12), col('export.col.notes', 50), col('export.col.hours', 10, 'decimal'),
      col('export.col.lastPlayed', 14, 'date'), col('export.col.firstPlayed', 14, 'date'), col('export.col.added', 14, 'date'),
      col('export.col.origin', 12), col('export.col.steamRating', 12, 'percent'), col('export.col.steamReviews', 12, 'int'),
      col('export.col.deck', 14), col('export.col.tags', 45), col('export.col.updated', 14, 'date'),
      col('export.col.store', 10, 'link'), col('export.col.appid', 10, 'int'),
    ],
    rows: rows.map((r): Cell[] => [
      r.name,
      r.estado || t('common.unclassified'),
      r.roles.join(', '),
      r.score,
      r.review == null ? null : r.review ? `👍 ${t('export.review.up')}` : `👎 ${t('export.review.down')}`,
      r.notes,
      r.hours,
      r.lastPlayed ? { date: r.lastPlayed } : null,
      r.firstPlayed ? { date: r.firstPlayed } : null,
      r.added ? { date: r.added } : null,
      t(`export.origin.${r.origin}`),
      r.steamPositive != null ? r.steamPositive / 100 : null,
      r.steamReviews,
      r.deck ? t(`export.deck.${r.deck}`) : null,
      r.tags.join(', '),
      r.updated ? { date: r.updated } : null,
      { link: storeUrl(r.appid), text: t('export.storeLink') },
      r.appid,
    ]),
  };

  const s = summarize(rows, data.taxonomy);
  const summaryRows: Cell[][] = [
    [t('export.sum.exported'), { date: now }],
    [t('export.sum.games'), s.games],
    [t('export.sum.hours'), s.hours],
    [t('export.sum.scored'), s.scored],
    ...(s.avgScore != null ? [[t('export.sum.avgScore'), s.avgScore] as Cell[]] : []),
    [t('export.sum.reviewed'), s.reviewed],
    [],
    [t('export.sum.byStatus')],
    ...s.byEstado.map(([e, n]): Cell[] => [e || t('common.unclassified'), n]),
    ...(s.byRol.length ? [[] as Cell[], [t('export.sum.byRole')] as Cell[], ...s.byRol.map(([r, n]): Cell[] => [r, n])] : []),
  ];
  const summary: Sheet = {
    name: t('export.sheet.summary'),
    columns: [col('export.sum.item', 30), col('export.sum.value', 16, 'int')],
    rows: summaryRows,
  };
  return { bytes: writeXlsx([library, summary]), count: rows.length };
}
