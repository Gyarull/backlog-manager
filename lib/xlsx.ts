/**
 * Escritor mínimo de planillas .xlsx, sin dependencias: un .xlsx es un zip de unos pocos XML.
 * Abre en Excel, Google Sheets, LibreOffice y Numbers. Se arma todo en el navegador.
 * Los textos van como cadenas en línea (nunca como fórmulas), así un "=…" en una nota no se ejecuta.
 */

/** Cómo se muestra cada columna. */
export type ColumnKind = 'text' | 'int' | 'decimal' | 'percent' | 'date' | 'link';

export interface Column {
  header: string;
  /** Ancho en caracteres. */
  width: number;
  kind: ColumnKind;
}

/** Fecha: epoch en ms. Link: dirección y texto visible. */
export type Cell = string | number | { date: number } | { link: string; text: string } | null | undefined;

export interface Sheet {
  /** Máx. 31 caracteres; se limpian los que Excel no admite. */
  name: string;
  columns: Column[];
  rows: Cell[][];
  /** Primera fila fija y con filtros. */
  table?: boolean;
}

// Estilos (índices de cellXfs en styles.xml).
const S_HEADER = 1;
const KIND_STYLE: Record<ColumnKind, number> = { text: 0, int: 0, decimal: 2, percent: 3, date: 4, link: 5 };

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="0.0"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B2838"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** Escapa para XML y saca los caracteres de control que Excel rechaza. */
export function xmlText(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** 0 → A, 25 → Z, 26 → AA. */
export function colName(n: number): string {
  let s = '';
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Fecha y hora local como número de serie de Excel (días desde 1899-12-30). */
export function excelDate(ms: number): number {
  const local = ms - new Date(ms).getTimezoneOffset() * 60000;
  return local / 86400000 + 25569;
}

/** Excel no admite \ / ? * [ ] : en el nombre de una hoja, ni más de 31 caracteres. */
export const sheetName = (s: string) => s.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';

const MAX_CELL = 32767;
const text = (s: string) => xmlText(s.length > MAX_CELL ? s.slice(0, MAX_CELL) : s);

function cellXml(ref: string, value: Cell, kind: ColumnKind): string {
  if (value == null || value === '') return '';
  // Las fechas y los links llevan su formato en cualquier columna; los números, el de su columna (decimal, %).
  const s = KIND_STYLE[kind];
  const style = s && (kind === 'decimal' || kind === 'percent') ? ` s="${s}"` : '';
  if (typeof value === 'number') return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${value}</v></c>` : '';
  if (typeof value === 'string') {
    const space = /^\s|\s$|\n/.test(value) ? ' xml:space="preserve"' : '';
    return `<c r="${ref}" t="inlineStr"><is><t${space}>${text(value)}</t></is></c>`;
  }
  if ('date' in value) return `<c r="${ref}" s="${KIND_STYLE.date}"><v>${excelDate(value.date)}</v></c>`;
  // Link: fórmula HYPERLINK con el valor ya calculado, para que se vea aunque no se recalcule.
  const q = (x: string) => xmlText(x.replace(/"/g, '""'));
  return `<c r="${ref}" t="str" s="${KIND_STYLE.link}"><f>HYPERLINK("${q(value.link)}","${q(value.text)}")</f><v>${text(value.text)}</v></c>`;
}

function sheetXml(sheet: Sheet): string {
  const last = colName(sheet.columns.length - 1);
  // Nunca más angosta que su título (+ lugar para la flecha del filtro).
  const cols = sheet.columns.map((c, n) =>
    `<col min="${n + 1}" max="${n + 1}" width="${Math.max(c.width, c.header.length * 1.1 + (sheet.table ? 5 : 2))}" customWidth="1"/>`).join('');
  const header = `<row r="1">${sheet.columns.map((c, n) =>
    `<c r="${colName(n)}1" t="inlineStr" s="${S_HEADER}"><is><t>${text(c.header)}</t></is></c>`).join('')}</row>`;
  const rows = sheet.rows.map((row, r) =>
    `<row r="${r + 2}">${row.map((v, n) => cellXml(`${colName(n)}${r + 2}`, v, sheet.columns[n]?.kind ?? 'text')).join('')}</row>`).join('');
  const view = sheet.table
    ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const filter = sheet.table && sheet.rows.length ? `<autoFilter ref="A1:${last}${sheet.rows.length + 1}"/>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${last}${sheet.rows.length + 1}"/>${view}<cols>${cols}</cols><sheetData>${header}${rows}</sheetData>${filter}</worksheet>`;
}

/** Arma el .xlsx completo. */
export function writeXlsx(sheets: Sheet[]): Uint8Array {
  const names = sheets.map((s) => sheetName(s.name));
  const files: [string, string][] = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${
      sheets.map((_, n) => `<Override PartName="/xl/worksheets/sheet${n + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${
      names.map((name, n) => `<sheet name="${xmlText(name)}" sheetId="${n + 1}" r:id="rId${n + 1}"/>`).join('')}</sheets>${
      sheets.some((s) => s.table && s.rows.length) ? `<definedNames>${sheets.map((s, n) => s.table && s.rows.length
        ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${n}" hidden="1">'${xmlText(names[n]!.replace(/'/g, "''"))}'!$A$1:$${colName(s.columns.length - 1)}$${s.rows.length + 1}</definedName>`
        : '').join('')}</definedNames>` : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${
      sheets.map((_, n) => `<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n + 1}.xml"/>`).join('')
    }<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, n): [string, string] => [`xl/worksheets/sheet${n + 1}.xml`, sheetXml(s)]),
  ];
  const enc = new TextEncoder();
  return zipStore(files.map(([name, body]) => ({ name, data: enc.encode(body) })));
}

// ---- Zip sin compresión ("stored") ----

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Zip con las entradas sin comprimir (nombres en UTF-8). */
export function zipStore(files: { name: string; data: Uint8Array }[], now = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true); lv.setUint16(12, date, true); lv.setUint32(14, crc, true);
    lv.setUint32(18, f.data.length, true); lv.setUint32(22, f.data.length, true); lv.setUint16(26, name.length, true);
    local.set(name, 30);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true); cv.setUint16(12, time, true); cv.setUint16(14, date, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local, f.data);
    centrals.push(central);
    offset += local.length + f.data.length;
  }
  const centralSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let p = 0;
  for (const part of [...locals, ...centrals, end]) { out.set(part, p); p += part.length; }
  return out;
}
