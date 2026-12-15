/**
 * El render de los mensajes al cliente: puro, sin base ni Nest.
 *
 * Un mensaje es texto con `{variables}` entre llaves. Lo que hace que un
 * mensaje editable no quede feo es la regla de línea vacía: la línea del saldo
 * tiene que desaparecer cuando no hay saldo, y la de la vigencia cuando el
 * presupuesto no vence — sin que el taller tenga que escribir dos versiones de
 * cada texto.
 *
 * Este archivo se copia (solo `renderizarPlantilla`) al ERP como util espejo
 * para la previsualización de Configuración → Mensajes: si cambia una regla
 * acá, cambia allá, y los dos specs lo afirman.
 */
import { whatsappArgentino } from '../common/whatsapp.util';

export type ContextoPlantilla = 'orden' | 'turno' | 'cliente';

/** Por dónde sale la plantilla: el selector de WhatsApp y el de correo no se mezclan. */
export type CanalPlantilla = 'whatsapp' | 'email';
export const CANALES: readonly CanalPlantilla[] = ['whatsapp', 'email'];

/** El valor de cada variable ya resuelto a texto. Vacío, `null` y `undefined` son lo mismo. */
export type DatosPlantilla = Record<string, string | null | undefined>;

/**
 * Qué variables tiene derecho a usar cada contexto. Es lo que muestran los
 * chips del editor y lo que decide qué mapa arma el servicio.
 */
export const VARIABLES_POR_CONTEXTO: Record<ContextoPlantilla, readonly string[]> = {
  orden: ['cliente', 'equipo', 'orden', 'monto', 'saldo', 'vence', 'link_portal', 'taller'],
  turno: ['cliente', 'equipo', 'orden', 'fecha', 'franja', 'direccion', 'taller'],
  cliente: ['cliente', 'taller'],
};

const RE_VARIABLE = /\{([a-z_]+)\}/g;

/**
 * Prolijidad de la línea DESPUÉS de reemplazar.
 *
 * Los textos del sistema resuelven cada variable opcional en su propia línea
 * (`Dirección: {direccion}`, que la regla de línea vacía borra entera cuando
 * no hay dato), así que ninguno de ellos necesita esto. Queda como red de
 * seguridad para cuando el taller edite un texto a mano y meta una variable
 * en medio de una oración: dobles espacios y espacio antes de puntuación
 * (`"...el  ."` → `"...el."`) que un reemplazo por texto vacío puede dejar.
 * Es el mismo tipo de paso que el colapso de saltos de línea, aplicado a los
 * espacios.
 */
const prolija = (linea: string): string =>
  linea.replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?)])/g, '$1').trimEnd();

export function renderizarPlantilla(texto: string, datos: DatosPlantilla): string {
  const lineas = (texto ?? '').split('\n').map((linea) => {
    let tieneVariables = false;
    let todasVacias = true;

    const rendida = linea.replace(RE_VARIABLE, (crudo, nombre: string) => {
      if (!(nombre in datos)) {
        // Desconocida: queda tal cual para que el error se vea en la
        // previsualización. Y salva la línea, o el error se escondería.
        todasVacias = false;
        return crudo;
      }
      tieneVariables = true;
      const valor = datos[nombre];
      const resuelto = valor === null || valor === undefined ? '' : String(valor);
      if (resuelto !== '') todasVacias = false;
      return resuelto;
    });

    // Una línea SIN variables se conserva siempre (incluida la vacía que
    // separa la cabecera del cuerpo).
    return tieneVariables && todasVacias ? null : prolija(rendida);
  });

  return lineas
    .filter((l): l is string => l !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

// ─── Formateo de los valores ────────────────────────────────────────────────

/**
 * dd/mm/aaaa.
 *
 * Una fecha `'aaaa-mm-dd'` (la de `turnos.fecha`, que es la del calendario del
 * taller) se da vuelta a mano: `new Date('2026-09-04')` la lee en UTC y con
 * offset −3 devuelve el 3.
 */
export function fechaCorta(valor: Date | string): string {
  if (typeof valor === 'string' && valor.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return valor.split('-').reverse().join('/');
  }
  const d = new Date(valor);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** `$72.000`. Sin decimales: en el mostrador nadie cobra centavos. */
export function plata(valor: number | string | null | undefined): string {
  return `$${Number(valor ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
}

/**
 * Cuándo es el turno, para la frase «el {fecha} {franja}». A domicilio se
 * dice el bloque: «entre las 08:00 y las 10:00» (desde el 13/10/2026 son
 * bloques de 2 h; un turno viejo de franja dice «entre las 08:00 y las
 * 13:00», que también es cierto). Sin `hasta` queda la palabra de siempre;
 * en el taller, la hora exacta.
 */
export function etiquetaFranja(t: { franja?: string | null; desde?: string | null; hasta?: string | null }): string {
  const desde = (t.desde ?? '').slice(0, 5);
  const hasta = (t.hasta ?? '').slice(0, 5);
  if (t.franja === 'manana' || t.franja === 'tarde') {
    if (desde && hasta) return `entre las ${desde} y las ${hasta}`;
    return t.franja === 'manana' ? 'por la mañana' : 'por la tarde';
  }
  return `a las ${desde}`;
}

/** Los dos tipos que el cliente atiende viniendo; el resto sale a la calle. */
export function esTurnoEnTaller(tipo: string): boolean {
  return tipo === 'recepcion_local' || tipo === 'retiro_local';
}

/**
 * Teléfono listo para `wa.me`: el E.164 argentino de `whatsappArgentino`
 * (54 + 9 + área sin 0 + número sin 15) y, si no se reconoce, sólo dígitos
 * con `54` adelante si no lo trae.
 *
 * Misma regla que ya usaba la bandeja de avisos del ERP
 * (`avisos.component.ts:81-87`). El endpoint viejo de WhatsApp de la orden NO
 * anteponía el 54, así que un número cargado sin código de país abría una
 * conversación rota: esto lo arregla de paso.
 */
export function normalizarTelefono(tel: string | null | undefined): string | null {
  const digitos = whatsappArgentino(tel);
  if (!digitos) return null;
  return digitos.startsWith('54') ? digitos : `54${digitos}`;
}

/** El portal de una orden: `<portal>/o/<token>`. */
export function linkDeOrden(portalUrl: string, token: string): string {
  return `${portalUrl}/o/${token}`;
}

// ─── Los mapas de variables ─────────────────────────────────────────────────

export interface OrdenParaPlantilla {
  numero_orden?: string | null;
  portal_token?: string | null;
  estado?: string | null;
  monto_presupuestado?: number | string | null;
  sena_pagada?: number | string | null;
  pagado_online?: number | string | null;
  presupuesto_vigente_hasta?: Date | string | null;
  cliente?: { nombre?: string | null; tipo?: string | null; telefono?: string | null } | null;
  equipo?: { tipo?: string | null; marca?: string | null; modelo?: string | null } | null;
}

export const nombreDeEquipo = (
  e?: { tipo?: string | null; marca?: string | null; modelo?: string | null } | null,
): string => [e?.tipo, e?.marca, e?.modelo].filter(Boolean).join(' ');

export function datosDeOrden(
  orden: OrdenParaPlantilla,
  company: { name?: string | null } | null,
  portalUrl: string,
): DatosPlantilla {
  const monto = Number(orden.monto_presupuestado ?? 0);
  // Lo pagado online desde el link (spec 2026-10-21 §14) ya no se debe.
  const saldo = Math.max(0, monto - Number(orden.sena_pagada ?? 0) - Number(orden.pagado_online ?? 0));
  // El b2b no paga en el mostrador: se le liquida por cuenta corriente, así
  // que hablarle de un saldo a pagar al retirar es información equivocada.
  const cobrable = orden.cliente?.tipo !== 'b2b' && saldo > 0;

  return {
    cliente: orden.cliente?.nombre ?? '',
    equipo: nombreDeEquipo(orden.equipo),
    orden: orden.numero_orden ?? '',
    monto: plata(monto),
    saldo: cobrable ? plata(saldo) : '',
    vence: orden.presupuesto_vigente_hasta ? fechaCorta(orden.presupuesto_vigente_hasta) : '',
    link_portal: orden.portal_token ? linkDeOrden(portalUrl, orden.portal_token) : '',
    taller: company?.name ?? '',
  };
}

export interface TurnoParaPlantilla {
  tipo?: string | null;
  fecha: string;
  franja?: string | null;
  desde?: string | null;
  hasta?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  equipo_declarado?: string | null;
  equipo?: { tipo?: string | null; marca?: string | null; modelo?: string | null } | null;
  orden?: { numero_orden?: string | null } | null;
  cliente?: { nombre?: string | null; telefono?: string | null } | null;
}

/** Un correo al cliente sin orden de por medio (seguimiento, campaña): sólo {cliente} y {taller}. */
export function datosDeCliente(
  cliente: { nombre?: string | null; apellido?: string | null } | null,
  company: { name?: string | null } | null,
): DatosPlantilla {
  return {
    cliente: `${cliente?.nombre ?? ''} ${cliente?.apellido ?? ''}`.trim(),
    taller: company?.name ?? '',
  };
}

export function datosDeTurno(
  turno: TurnoParaPlantilla,
  company: { name?: string | null } | null,
): DatosPlantilla {
  return {
    cliente: turno.cliente?.nombre ?? '',
    fecha: fechaCorta(turno.fecha),
    franja: etiquetaFranja(turno),
    direccion: [turno.direccion, turno.ciudad].filter(Boolean).join(', '),
    // Lo que el cliente declaró manda: si todavía no hay equipo en el sistema
    // es lo único que sabemos, y si ya hay, igual es como él lo llama.
    equipo: turno.equipo_declarado || nombreDeEquipo(turno.equipo),
    orden: turno.orden?.numero_orden ?? '',
    taller: company?.name ?? '',
  };
}
