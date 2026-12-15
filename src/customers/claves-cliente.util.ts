/**
 * CLI-03 (auditoría 13/10/2026): una sola regla de «mismo cliente» para todo
 * el backend. Antes cada pantalla comparaba distinto (el buscador el texto
 * crudo, la tienda los dígitos exactos, los pedidos web los últimos 8) y el
 * mismo cliente se cargaba dos veces: se perdía la garantía de su equipo y el
 * historial quedaba partido. La regla robusta era la de los pedidos web; vive
 * acá y la usan el alta, el buscador, la tienda y los pedidos web.
 */

/** Los dígitos que identifican un número argentino sin importar el 54 9, el 0 ni el 15. */
export const DIGITOS_TELEFONO = 8;

/** Los últimos 8 dígitos, o '' si no llega: un interno o un dato a medias no identifica a nadie. */
export function ultimosDigitos(tel: string | null | undefined): string {
  const d = (tel ?? '').replace(/\D/g, '');
  return d.length >= DIGITOS_TELEFONO ? d.slice(-DIGITOS_TELEFONO) : '';
}

/** DNI o CUIT en dígitos; menos de 7 no es un documento. */
export function documentoNormalizado(doc: string | null | undefined): string {
  const d = (doc ?? '').replace(/\D/g, '');
  return d.length >= 7 ? d : '';
}

export function emailNormalizado(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

/**
 * Cómo se reconoce a un cliente al importar (spec 2026-10-28 §6): mismo documento,
 * o mismo teléfono y mismo nombre. El teléfono solo no alcanza: una familia lo
 * comparte. Sin ninguna de las dos no hay claves, y no se puede reconocer.
 */
export function clavesDeImportacion(c: { nombre?: string | null; apellido?: string | null; documento?: string | null; telefono?: string | null }): string[] {
  const claves: string[] = [];
  const doc = documentoNormalizado(c.documento);
  if (doc) claves.push(`doc:${doc}`);
  const tel = ultimosDigitos(c.telefono);
  const nombre = `${c.nombre ?? ''} ${c.apellido ?? ''}`.trim().toLowerCase();
  if (tel && nombre) claves.push(`tel:${tel}|${nombre}`);
  return claves;
}

export type MotivoCoincidencia = 'telefono' | 'documento' | 'email';

export interface DatosDeContacto {
  telefono?: string | null;
  telefono_alternativo?: string | null;
  documento?: string | null;
  email?: string | null;
}

/** En qué coinciden dos fichas: teléfono (cualquiera de los dos de cada lado), documento o correo. */
export function motivosDeCoincidencia(a: DatosDeContacto, b: DatosDeContacto): MotivoCoincidencia[] {
  const motivos: MotivoCoincidencia[] = [];
  const telsA = [a.telefono, a.telefono_alternativo].map(ultimosDigitos).filter(Boolean);
  const telsB = [b.telefono, b.telefono_alternativo].map(ultimosDigitos).filter(Boolean);
  if (telsA.some((t) => telsB.includes(t))) motivos.push('telefono');
  const doc = documentoNormalizado(a.documento);
  if (doc && doc === documentoNormalizado(b.documento)) motivos.push('documento');
  const mail = emailNormalizado(a.email);
  if (mail && mail === emailNormalizado(b.email)) motivos.push('email');
  return motivos;
}

// ─── SQL (Postgres): la misma regla del lado de la base ───────────────────

/** Los últimos 8 dígitos de una columna de teléfono. */
export const sqlUltimos8 = (col: string) => `right(regexp_replace(coalesce(${col}, ''), '[^0-9]', '', 'g'), ${DIGITOS_TELEFONO})`;
/** Sólo los dígitos de una columna (documento, teléfono). */
export const sqlDigitos = (col: string) => `regexp_replace(coalesce(${col}, ''), '[^0-9]', '', 'g')`;
/** El correo como lo compara `emailNormalizado`. */
export const sqlEmail = (col: string) => `lower(trim(coalesce(${col}, '')))`;
