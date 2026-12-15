/**
 * Lo que la columna `ingredients.unit` puede contener hoy.
 *
 * `G` y `ML` siguen acá porque el tipo de Postgres los tiene y hay filas
 * viejas cargadas así: de un enum de Postgres no se quitan valores, y migrar
 * esas filas a `UN` convertiría "800 gramos de cable" en "800 unidades de
 * algo" y dejaría el ledger de ese repuesto diciendo una cantidad que nunca
 * fue cierta (spec §2.9). La entidad tiene que poder LEER lo que hay.
 */
export enum UnitEnum {
  UN = 'UN',
  PAR = 'PAR',
  JGO = 'JGO',
  MT = 'MT',
  KG = 'KG',
  LT = 'LT',
  ROLLO = 'ROLLO',
  /** Heredadas del rubro gastronómico. No se ofrecen ni se aceptan (§2.9). */
  G = 'G',
  ML = 'ML',
}

/**
 * Lo que un DTO acepta hoy. Son dos contratos distintos y hasta ahora eran el
 * mismo objeto por casualidad: la entidad lee lo que hay, el DTO rechaza lo
 * que ya no se acepta.
 */
export enum UnidadTaller {
  UN = 'UN',
  PAR = 'PAR',
  JGO = 'JGO',
  MT = 'MT',
  KG = 'KG',
  LT = 'LT',
  ROLLO = 'ROLLO',
}

/** Las que el formulario marca en ámbar y obliga a reemplazar al editar. */
export const UNIDADES_HEREDADAS = [UnitEnum.G, UnitEnum.ML] as const;
