// Migraciones de datos guardados (y de backups viejos). Funciones puras.
import { DEFAULT_TAXONOMY, type RolDef, type Taxonomy, type Tracking } from './types';

const defaultDesc = (name: string) => DEFAULT_TAXONOMY.roles.find((r) => r.name === name)?.desc ?? '';

/** v1: roles como string[] → v2: { name, desc }[]. */
export function migrateTaxonomy(t: any): Taxonomy {
  if (!t?.estados || !Array.isArray(t.roles)) return DEFAULT_TAXONOMY;
  const roles: RolDef[] = t.roles.map((r: any) =>
    typeof r === 'string' ? { name: r, desc: defaultDesc(r) } : { name: String(r.name), desc: String(r.desc ?? '') });
  return { estados: t.estados, roles, ...(t.sinClasificar ? { sinClasificar: t.sinClasificar } : {}) };
}

/** v1: `rol: string` → v2: `roles: string[]`. */
export function migrateTracking(tr: Record<number, any>): Record<number, Tracking> {
  const out: Record<number, Tracking> = {};
  for (const [id, x] of Object.entries(tr ?? {})) {
    if (Array.isArray(x?.roles)) { out[+id] = x; continue; }
    const { rol, ...rest } = x ?? {};
    out[+id] = { estado: '', updatedAt: 0, ...rest, roles: rol ? [String(rol)] : [] };
  }
  return out;
}
