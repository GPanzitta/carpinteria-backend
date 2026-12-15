import { whatsappArgentino } from '../common/whatsapp.util';
/**
 * Métricas de un cliente del taller, calculadas desde sus órdenes. Los
 * contadores de la entidad (`cantidad_visitas`, `total_compras_historico`,
 * `ultima_visita`) son herencia del rubro gastronómico: en el taller ninguna
 * orden los actualiza, así que la pantalla de Clientes no los usa más.
 */
export interface MetricasCliente {
  ordenes_total: number;
  /** Trabajo en curso: todas menos las entregadas y las rechazadas (A devolver). `listo` cuenta. */
  ordenes_abiertas: number;
  /** Fecha de alta de la orden más reciente, ISO; null si nunca trajo nada. */
  ultima_orden: string | null;
  /** Seña + saldo cobrado, sumado sobre todas sus órdenes. */
  cobrado: number;
  equipos: number;
}

/** Una fila de la consulta agrupada: Postgres devuelve los agregados como strings. */
export interface FilaAgregada {
  cliente_id: string;
  ordenes_total: string | number;
  ordenes_abiertas: string | number;
  ultima_orden: Date | string | null;
  cobrado: string | number | null;
  equipos: string | number;
}

export const SIN_ORDENES: MetricasCliente = { ordenes_total: 0, ordenes_abiertas: 0, ultima_orden: null, cobrado: 0, equipos: 0 };

const entero = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const iso = (v: Date | string | null | undefined) => (v == null ? null : v instanceof Date ? v.toISOString() : new Date(v).toISOString());

/**
 * Lo que sale de la ficha al listado. El spread convierte la entidad en un
 * objeto plano y se pierde el `@Exclude` de la entidad (CLI-20): `tokenVersion`
 * y `google_id` se sacan a mano. Se suma `whatsapp` en E.164 (CLI-13), el
 * mismo que arma la OS, para que el ERP no tenga que normalizar.
 */
function aListado<T extends { id: string }>(c: T): T & { whatsapp: string | null } {
  const { tokenVersion: _v, google_id: _g, ...resto } = c as T & { tokenVersion?: unknown; google_id?: unknown };
  return { ...(resto as T), whatsapp: whatsappArgentino((c as { telefono?: string | null }).telefono) };
}

export function conMetricas<T extends { id: string }>(clientes: T[], filas: FilaAgregada[]): (T & MetricasCliente & { whatsapp: string | null })[] {
  const porCliente = new Map(filas.map((f) => [f.cliente_id, f]));
  return clientes.map((c) => {
    const f = porCliente.get(c.id);
    if (!f) return { ...aListado(c), ...SIN_ORDENES };
    return {
      ...aListado(c),
      ordenes_total: entero(f.ordenes_total),
      ordenes_abiertas: entero(f.ordenes_abiertas),
      ultima_orden: iso(f.ultima_orden),
      cobrado: entero(f.cobrado),
      equipos: entero(f.equipos),
    };
  });
}

/**
 * Los que dejaron de venir: tuvieron órdenes y la última es de hace `dias` o
 * más. Quien nunca trajo nada no es "inactivo", es nuevo. Los que más pagaron
 * primero: es la lista de la campaña de WhatsApp.
 */
export function inactivos<T extends MetricasCliente>(clientes: T[], dias: number, ahora: Date): T[] {
  const corte = ahora.getTime() - dias * 86_400_000;
  return clientes
    .filter((c) => c.ordenes_total > 0 && c.ultima_orden !== null && new Date(c.ultima_orden).getTime() <= corte)
    .sort((a, b) => b.cobrado - a.cobrado);
}
