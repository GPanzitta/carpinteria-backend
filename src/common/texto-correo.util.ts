import { TopeIntentos } from './tope-intentos.util';

/**
 * Saneo de lo que escribe un visitante anónimo antes de meterlo en un correo
 * que sale con la firma del taller (SEG-05).
 *
 * Los formularios públicos (pedir servicio, arrepentimiento) mandan un acuse
 * a la dirección que escribe el visitante. Sin saneo, alguien ponía la
 * dirección de una víctima y en «nombre» un texto de engaño con un dominio
 * («Juan. Tu cuenta fue suspendida, entrá a estafa.com»), y el correo salía
 * del SMTP legítimo del taller.
 */

const LARGO_NOMBRE = 40;

/** Sólo letras, espacios, apóstrofo y guion; 40 caracteres. Sin puntos ni barras: no entra un dominio. */
export function nombreParaSaludo(nombre: string | null | undefined): string {
  return (nombre ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}' -]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LARGO_NOMBRE)
    .trim();
}

/** «Hola Juan,» o «Hola,» si del nombre no queda nada. */
export function saludo(nombre: string | null | undefined): string {
  const n = nombreParaSaludo(nombre);
  return n ? `Hola ${n},` : 'Hola,';
}

/** Un número de pedido u orden escrito por el visitante: letras, dígitos y guiones, 30 caracteres. */
export function referenciaSegura(ref: string | null | undefined): string {
  return (ref ?? '').toUpperCase().replace(/[^A-Z0-9-]+/g, '').slice(0, 30);
}

/**
 * SEG-05, tope por destinatario: un formulario público (pedir servicio,
 * arrepentimiento) manda como mucho 3 acuses por día a la misma dirección,
 * venga de la IP que venga. Sin esto, con rotación de IP se le podía llenar
 * la casilla a un tercero con correos firmados por el taller, y quemar el
 * cupo diario del SMTP. El aviso AL TALLER sale igual: el pedido no se pierde.
 * En memoria (una sola instancia; un reinicio devuelve el cupo, nada más).
 */
const cupoPublico = new TopeIntentos(3, 24 * 60 * 60 * 1000);

/** true si todavía se le puede mandar un acuse público a `para` (y lo cuenta). */
export function reservarCupoCorreoPublico(para: string, tope: TopeIntentos = cupoPublico): boolean {
  const clave = (para ?? '').trim().toLowerCase();
  if (!clave) return false;
  if (tope.bloqueada(clave)) return false;
  tope.registrarFallo(clave);
  return true;
}
