/**
 * La lista de lo que le falta configurar a un taller nuevo (spec 2026-10-28 §6).
 * Casi todo se tilda solo, mirando los datos: sólo las plantillas no tienen cómo
 * saberse, y se marcan al abrirlas.
 */
export type ClavePaso = 'datos' | 'legales' | 'logo' | 'mercado_pago' | 'plantillas' | 'empleados' | 'importar';

export interface PasoInicial { clave: ClavePaso; hecho: boolean }

export interface DatosDePasos {
  nombre?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  cuit?: string | null;
  razon_social?: string | null;
  logo_url?: string | null;
  mp_conexion: 'oauth' | 'manual' | 'demo' | 'vencida' | null;
  plantillas_vistas: boolean;
  usuarios_activos: number;
  clientes: number;
  repuestos: number;
}

export function pasosDe(d: DatosDePasos): PasoInicial[] {
  return [
    { clave: 'datos', hecho: !!(d.nombre && d.telefono && d.direccion) },
    { clave: 'legales', hecho: !!(d.cuit && d.razon_social) },
    { clave: 'logo', hecho: !!d.logo_url },
    { clave: 'mercado_pago', hecho: d.mp_conexion === 'oauth' || d.mp_conexion === 'manual' || d.mp_conexion === 'demo' },
    { clave: 'plantillas', hecho: d.plantillas_vistas },
    { clave: 'empleados', hecho: d.usuarios_activos > 1 },
    { clave: 'importar', hecho: d.clientes > 0 || d.repuestos > 0 },
  ];
}
