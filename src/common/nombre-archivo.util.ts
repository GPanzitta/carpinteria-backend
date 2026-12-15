/** Largo máximo del nombre que se guarda y se muestra, con la extensión. */
export const LARGO_NOMBRE_ARCHIVO = 160;

export interface OpcionesNombreArchivo {
  /** La extensión que lleva el resultado, sin punto (`pdf`, `jpg`...). */
  extension: string;
  /** El nombre si del original no queda nada. */
  porDefecto: string;
  /** Qué extensión se le saca al original antes de poner la nueva. */
  quitar: RegExp;
}

/**
 * El nombre con que se guarda y se muestra un archivo subido: sin carpetas,
 * sin caracteres de control ni los que Windows no acepta, espacios
 * colapsados, hasta 160 caracteres y siempre terminado en la extensión
 * pedida. Es sólo para mostrar: la ruta de almacenamiento nunca sale de acá.
 */
export function nombreDeArchivo(original: string, { extension, porDefecto, quitar }: OpcionesNombreArchivo): string {
  const sinCarpeta = (original ?? '').split(/[\\/]/).pop() ?? '';
  const limpio = sinCarpeta
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  const base = limpio.replace(quitar, '').trim() || porDefecto;
  return `${base.slice(0, LARGO_NOMBRE_ARCHIVO - extension.length - 1).trim()}.${extension}`;
}
