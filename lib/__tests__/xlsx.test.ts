import { describe, expect, it } from 'vitest';
import { colName, crc32, excelDate, sheetName, writeXlsx, xmlText, zipStore } from '../xlsx';

/** Lee un zip sin compresión: nombre → texto, verificando el CRC de cada entrada. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dec = new TextDecoder();
  const out: Record<string, string> = {};
  let p = 0;
  while (v.getUint32(p, true) === 0x04034b50) {
    expect(v.getUint16(p + 8, true)).toBe(0); // stored
    const crc = v.getUint32(p + 14, true);
    const size = v.getUint32(p + 18, true);
    const nameLen = v.getUint16(p + 26, true);
    const name = dec.decode(bytes.subarray(p + 30, p + 30 + nameLen));
    const data = bytes.subarray(p + 30 + nameLen, p + 30 + nameLen + size);
    expect(crc32(data)).toBe(crc);
    out[name] = dec.decode(data);
    p += 30 + nameLen + size;
  }
  // Directorio central y fin del zip.
  const end = bytes.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  expect(v.getUint16(end + 10, true)).toBe(Object.keys(out).length);
  expect(v.getUint32(end + 16, true)).toBe(p);
  return out;
}

describe('xlsx', () => {
  it('crc32 conocido', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('nombres de columna y de hoja', () => {
    expect([0, 25, 26, 27, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
    expect(sheetName('a/b:c?[d]*')).toBe('a b c  d');
    expect(sheetName('x'.repeat(40))).toHaveLength(31);
  });

  it('escapa XML y saca caracteres de control', () => {
    expect(xmlText('a & b < c > "d"\u0001')).toBe('a &amp; b &lt; c &gt; &quot;d&quot;');
  });

  it('fechas como número de serie de Excel', () => {
    const ms = new Date(2026, 0, 2, 12, 0).getTime(); // hora local
    expect(excelDate(ms)).toBeCloseTo(46024.5, 6);
  });

  it('arma un libro válido con todas las partes', () => {
    const files = unzip(writeXlsx([
      {
        name: 'Biblioteca', table: true,
        columns: [{ header: 'Juego', width: 30, kind: 'text' }, { header: 'Horas', width: 8, kind: 'decimal' },
          { header: 'Fecha', width: 12, kind: 'date' }, { header: 'Tienda', width: 8, kind: 'link' }],
        rows: [
          ['Tom & Jerry <3 ñandú 🎮', 12.5, { date: Date.UTC(2026, 0, 1) }, { link: 'https://store.steampowered.com/app/1/', text: 'Abrir' }],
          ['=1+1', null, null, null],
          ['  nota\ncon salto ', 0, undefined, null],
        ],
      },
      { name: 'Resumen', columns: [{ header: 'Dato', width: 20, kind: 'text' }, { header: 'Valor', width: 10, kind: 'int' }], rows: [['Juegos', 3], []] },
    ]));
    expect(Object.keys(files)).toEqual([
      '[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml',
      'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml',
    ]);
    const s1 = files['xl/worksheets/sheet1.xml']!;
    expect(s1).toContain('<t>Tom &amp; Jerry &lt;3 ñandú 🎮</t>');
    expect(s1).toContain('<c r="B2" s="2"><v>12.5</v></c>');
    expect(s1).toContain('<c r="C2" s="4">');
    expect(s1).toContain('<f>HYPERLINK("https://store.steampowered.com/app/1/","Abrir")</f><v>Abrir</v>');
    // Un texto que empieza con "=" queda como texto, no como fórmula.
    expect(s1).toContain('<c r="A3" t="inlineStr"><is><t>=1+1</t></is></c>');
    expect(s1).toContain('<t xml:space="preserve">  nota\ncon salto </t>');
    expect(s1).toContain('<autoFilter ref="A1:D4"/>');
    expect(s1).toContain('state="frozen"');
    expect(files['xl/workbook.xml']).toContain('<sheet name="Resumen" sheetId="2" r:id="rId2"/>');
    expect(files['xl/workbook.xml']).toContain('_xlnm._FilterDatabase');
    const s2 = files['xl/worksheets/sheet2.xml']!;
    expect(s2).toContain('<c r="B2"><v>3</v></c>');
    expect(s2).not.toContain('autoFilter');
    // Cada parte es XML bien formado.
    for (const [name, xml] of Object.entries(files)) expect(new DOMParserLike(xml).ok, name).toBe(true);
  });

  it('zip vacío también es válido', () => {
    expect(unzip(zipStore([]))).toEqual({});
  });
});

/** Chequeo simple de buen formato: etiquetas balanceadas (vitest corre en node, sin DOMParser). */
class DOMParserLike {
  ok: boolean;
  constructor(xml: string) {
    const stack: string[] = [];
    let ok = true;
    for (const m of xml.replace(/<\?[^>]*\?>/g, '').matchAll(/<(\/?)([A-Za-z_][\w:.-]*)[^>]*?(\/?)>/g)) {
      const [, close, name, self] = m;
      if (self) continue;
      if (close) { if (stack.pop() !== name) { ok = false; break; } } else stack.push(name!);
    }
    this.ok = ok && stack.length === 0 && !/&(?!amp;|lt;|gt;|quot;|apos;)/.test(xml);
  }
}
