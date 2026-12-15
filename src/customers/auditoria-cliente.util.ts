import { enmascararCampo } from '../common/enmascarar.util';

/**
 * DAT-02: qué se anota en la auditoría cuando cambian los datos de un
 * cliente. Lo justo para saber qué cambió, con documento, teléfono, correo y
 * dirección enmascarados (la auditoría la lee cualquier admin y se guarda
 * para siempre: no puede ser otra copia de la base de clientes).
 */

/** Campos que se comparan. Los de métricas (visitas, totales) los mueve el sistema, no una persona. */
const CAMPOS_AUDITADOS = [
  'nombre', 'apellido', 'telefono', 'telefono_alternativo', 'documento', 'condicion_iva', 'contacto', 'email',
  'fecha_nacimiento', 'canal_preferido', 'direccion_principal', 'ciudad', 'codigo_postal', 'piso_depto',
  'notas_entrega', 'notas', 'segmento', 'tipo', 'activo',
] as const;

const normal = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ?? null);

export type CambiosCliente = Record<string, { antes: unknown; despues: unknown }>;

/** Los campos que cambian entre `antes` y lo que se va a aplicar, enmascarados. */
export function cambiosDeCliente(antes: Record<string, unknown>, cambios: Record<string, unknown>): CambiosCliente {
  const r: CambiosCliente = {};
  for (const campo of CAMPOS_AUDITADOS) {
    if (!(campo in cambios) || cambios[campo] === undefined) continue;
    const a = normal(antes[campo]);
    const d = normal(cambios[campo]);
    if (a === d) continue;
    r[campo] = { antes: enmascararCampo(campo, a), despues: enmascararCampo(campo, d) };
  }
  return r;
}

/** Lo que se cargó en un alta: los campos con valor, enmascarados. */
export function datosDeAlta(datos: Record<string, unknown>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  for (const campo of CAMPOS_AUDITADOS) {
    const v = normal(datos[campo]);
    if (v !== null && v !== '') r[campo] = enmascararCampo(campo, v);
  }
  return r;
}

/** «Marta Gómez» para el detalle: con el nombre se lo encuentra en la ficha. */
export function nombreDeCliente(c: { nombre?: string | null; apellido?: string | null }): string {
  return [c.nombre, c.apellido].filter(Boolean).join(' ').trim();
}
