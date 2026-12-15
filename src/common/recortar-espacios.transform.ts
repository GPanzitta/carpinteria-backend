import { Transform } from 'class-transformer';

/**
 * Limpieza de texto al entrar por un DTO: bordes recortados y espacios
 * internos repetidos colapsados a uno. Un nombre guardado como «Juan » o
 * «Juan  Perez» rompe la búsqueda por nombre completo (nombre ‖ ' ' ‖
 * apellido) y ensucia comprobantes y mensajes. Lo que no es texto pasa igual.
 */
export function recortarEspacios<T>(valor: T): T {
  return (typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : valor) as T;
}

/** Sólo los bordes: para texto libre (notas) donde los espacios internos son del usuario. */
export function recortarBordes<T>(valor: T): T {
  return (typeof valor === 'string' ? valor.trim() : valor) as T;
}

/** `@Recortado()` sobre un campo de DTO. Requiere `transform: true` en el ValidationPipe (ya está). */
export const Recortado = () => Transform(({ value }) => recortarEspacios(value));

export const RecortadoBordes = () => Transform(({ value }) => recortarBordes(value));
