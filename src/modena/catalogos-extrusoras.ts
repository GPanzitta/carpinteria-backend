import { PERFILES_MAP, PERFILES_MODENA_OFICIAL } from './modena.catalogo';

export type ExtrusoraId = 'ALUAR' | 'HYDRO' | 'FEXA' | 'ALCEMAR';

export type LineaSistemaAluminio =
  | 'MODENA'
  | 'A30_NEW'
  | 'MODENA_RPT'
  | 'HERRERO'
  | 'HYDRO_ROTONDA_640'
  | 'HYDRO_HA62'
  | 'FEXA_PATAGONIA'
  | 'ALCEMAR_MEDITERRANEA';

export interface ExtrusoraInfo {
  id: ExtrusoraId;
  nombre: string;
  pais: string;
  largoBarraEstandarMm: number;
  descripcion: string;
}

export interface LineaCatalogoSpec {
  codigo: LineaSistemaAluminio;
  extrusora: ExtrusoraId;
  nombre: string;
  nombreCorto: string;
  espesorMarcoMm: number;
  largoBarraMm: number;
  ufMarco: number;
  ixEncuentroCm4: number;
  anchoMarcoVisualMm: number;
  admiteDvh: boolean;
  admiteOscilo: boolean;
  /** Ajuste fino sobre precio/kg aluminio + complejidad herrajes sobre peso real extruido */
  factorExtrusionPrecio: number;
  /** Multiplicador de referencia histórica (cuando se estima rápido sin catálogo de perfiles) */
  factorCostoMaterial: number;
  notaIngenieria: string;
}

export interface PerfilCatalogoExtraDef {
  codigo: string;
  descripcion: string;
  extrusora: ExtrusoraId;
  linea: LineaSistemaAluminio;
  pesoKgMetro: number;
  largoBarraMm: number;
  categoria:
    | 'MARCO'
    | 'HOJA'
    | 'PARANTE'
    | 'ZOCALO_CABEZAL'
    | 'CONTRAVIDRIO'
    | 'PREMARCO'
    | 'MOSQUITERO'
    | 'ACOPLE'
    | 'POSTIGON'
    | 'COMPLEMENTO'
    | 'TRAVESANO'
    | 'GUILLOTINA'
    | 'VAIVEN'
    | string;
}

export interface SistemaPerfilRoles {
  linea: LineaSistemaAluminio;
  extrusora: ExtrusoraId;
  largoBarraMm: number;
  descuentoUmbralCorrMm: number;
  descuentoAltoHojaCorrMm: number;
  descuentoAnchoHojaCorr2HMm: number;
  // Premarcos
  premarco: string;
  premarco3G: string;
  tapaPremarco: string;
  tapaPremarco3G: string;
  // Corrediza 2H / 3H / 45°
  marcoCorr2HJamba: string;
  marcoCorr2HUmbral: string;
  marcoCorr3HJamba: string;
  marcoCorr3HUmbral: string;
  marcoCorr45: string;
  paranteLatSimple: string;
  paranteCenSimple: string;
  paranteTirSimple: string;
  zocaloBajoSimple: string;
  zocaloAltoSimple: string;
  travSimple: string;
  paranteLatDvh: string;
  paranteCenDvh: string;
  paranteTirDvh: string;
  zocaloBajoDvh: string;
  zocaloAltoDvh: string;
  travDvh: string;
  hoja45Simple: string;
  hoja45Dvh: string;
  cruce45: string;
  mosquitero: string;
  guiaMosquitero: string;
  // Batientes / Abrir / Paño Fijo / Puerta Rebatir
  marcoAbrirDC: string;
  marcoAbrirSC: string;
  marcoProy: string;
  hojaAbrirRectaDC: string;
  hojaAbrirCurvaDC: string;
  hojaAbrirRectaSC: string;
  hojaAbrirCurvaSC: string;
  hojaVentRecta: string;
  hojaVentCurva: string;
  hojaProyRecta: string;
  hojaProyCurva: string;
  encuentro2H_DC: string;
  encuentro2H_SC: string;
  marcoPF: string;
  marcoPFC: string;
  travPF: string;
  travPFC: string;
  marcoPuerta: string;
  hojaPuerta: string;
  zocaloPuerta: string;
  travPuerta: string;
  encuentroPuerta: string;
  // Contravidrios
  contraSimple: string;
  contraDvh: string;
  contraCurvoSimple: string;
  contraCurvoDvh: string;
  contraExtPuerta: string;
  contraExtPuertaC: string;
  // Sistemas especiales
  marcoVaiven: string;
  hojaVaiven: string;
  travVaiven: string;
  tapaVaiven: string;
  hojaPostigon: string;
  tablillaPostigon: string;
  compPostigon: string;
  jambaGuillotina: string;
  umbralGuillotina: string;
  dintelGuillotina: string;
  paranteGuillotina: string;
  centralExtGuillotina: string;
  centralIntGuillotina: string;
  zocaloGuillotina: string;
  // Acople estructural compuesto
  acoplePlano: string;
  acopleColumna: string;
  acople90: string;
  acople135: string;
}

export const EXTRUSORAS_CATALOGO: ExtrusoraInfo[] = [
  {
    id: 'ALUAR',
    nombre: 'Aluar Aluminio Argentino',
    pais: 'Argentina (Puerto Madryn)',
    largoBarraEstandarMm: 6000,
    descripcion: 'Sistemas Módena, A30 New, Módena RPT y Herrero Serie 3500 en barras de 6000 mm.',
  },
  {
    id: 'HYDRO',
    nombre: 'Hydro / Sapa Argentina',
    pais: 'Argentina (Pilar)',
    largoBarraEstandarMm: 6020,
    descripcion: 'Líneas Rotonda 640 y Alta Prestación HA 62 (perfiles ADR en barras de 6020 mm).',
  },
  {
    id: 'FEXA',
    nombre: 'Fexa Aluminio',
    pais: 'Argentina (Rosario)',
    largoBarraEstandarMm: 6000,
    descripcion: 'Línea Patagonia Plus de alta hermeticidad y doble contacto (barras de 6000 mm).',
  },
  {
    id: 'ALCEMAR',
    nombre: 'Alcemar S.A.',
    pais: 'Argentina (El Talar)',
    largoBarraEstandarMm: 6150,
    descripcion: 'Línea Mediterránea M-Tres / M-Cinco y Mónaco en barras de 6030 / 6150 mm.',
  },
];

export const CATALOGO_LINEAS_EXTRUSORAS: Record<LineaSistemaAluminio, LineaCatalogoSpec> = {
  MODENA: {
    codigo: 'MODENA',
    extrusora: 'ALUAR',
    nombre: 'Aluar Módena (45 mm)',
    nombreCorto: 'Aluar Módena',
    espesorMarcoMm: 45,
    largoBarraMm: 6000,
    ufMarco: 3.6,
    ixEncuentroCm4: 18.2,
    anchoMarcoVisualMm: 52,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.0,
    factorCostoMaterial: 1.0,
    notaIngenieria: 'Sistema Aluar 45 mm estándar de prestaciones medias/altas con corte a 45° o 90°.',
  },
  A30_NEW: {
    codigo: 'A30_NEW',
    extrusora: 'ALUAR',
    nombre: 'Aluar A30 New (64 mm)',
    nombreCorto: 'Aluar A30 New',
    espesorMarcoMm: 64,
    largoBarraMm: 6000,
    ufMarco: 3.1,
    ixEncuentroCm4: 42.5,
    anchoMarcoVisualMm: 64,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.06,
    factorCostoMaterial: 1.38,
    notaIngenieria: 'Perfilería Aluar de 64 mm y alta inercia (6034–6074) para grandes luces y vientos exigentes.',
  },
  MODENA_RPT: {
    codigo: 'MODENA_RPT',
    extrusora: 'ALUAR',
    nombre: 'Aluar Módena RPT (53 mm)',
    nombreCorto: 'Aluar Módena RPT',
    espesorMarcoMm: 53,
    largoBarraMm: 6000,
    ufMarco: 2.1,
    ixEncuentroCm4: 21.4,
    anchoMarcoVisualMm: 55,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.24,
    factorCostoMaterial: 1.46,
    notaIngenieria: 'Conjuntos RPT-030 a RPT-041 con poliamida PA66 25% FV: elimina condensación.',
  },
  HERRERO: {
    codigo: 'HERRERO',
    extrusora: 'ALUAR',
    nombre: 'Aluar Herrero Serie 3500 (38 mm)',
    nombreCorto: 'Herrero 3500',
    espesorMarcoMm: 38,
    largoBarraMm: 6000,
    ufMarco: 4.8,
    ixEncuentroCm4: 11.0,
    anchoMarcoVisualMm: 45,
    admiteDvh: false,
    admiteOscilo: false,
    factorExtrusionPrecio: 0.94,
    factorCostoMaterial: 0.78,
    notaIngenieria: 'Perfilería económica 3500–3510 de 38 mm para vidrio simple y reposiciones.',
  },
  HYDRO_ROTONDA_640: {
    codigo: 'HYDRO_ROTONDA_640',
    extrusora: 'HYDRO',
    nombre: 'Hydro Rotonda 640 (45 mm · ADR)',
    nombreCorto: 'Hydro Rotonda 640',
    espesorMarcoMm: 45,
    largoBarraMm: 6020,
    ufMarco: 3.5,
    ixEncuentroCm4: 19.6,
    anchoMarcoVisualMm: 52,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.04,
    factorCostoMaterial: 1.05,
    notaIngenieria: 'Sistemas Hydro ADR 63 / ADR 53A / ADR 425 en barras de 6020 mm; admite 90° y 45°.',
  },
  HYDRO_HA62: {
    codigo: 'HYDRO_HA62',
    extrusora: 'HYDRO',
    nombre: 'Hydro HA 62 (Alta Prestación 62 mm)',
    nombreCorto: 'Hydro HA 62',
    espesorMarcoMm: 62,
    largoBarraMm: 6020,
    ufMarco: 3.0,
    ixEncuentroCm4: 40.8,
    anchoMarcoVisualMm: 62,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.08,
    factorCostoMaterial: 1.34,
    notaIngenieria: 'Alta prestación Hydro ADR 1768–1771 (Jxx=15.32 cm⁴ en hoja) y cámara europea.',
  },
  FEXA_PATAGONIA: {
    codigo: 'FEXA_PATAGONIA',
    extrusora: 'FEXA',
    nombre: 'Fexa Patagonia Plus (60 mm)',
    nombreCorto: 'Fexa Patagonia Plus',
    espesorMarcoMm: 60,
    largoBarraMm: 6000,
    ufMarco: 3.2,
    ixEncuentroCm4: 34.0,
    anchoMarcoVisualMm: 60,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.03,
    factorCostoMaterial: 1.22,
    notaIngenieria: 'Serie Fexa 03401–03465 con cruce reforzado y cámara amplia para DVH y simple.',
  },
  ALCEMAR_MEDITERRANEA: {
    codigo: 'ALCEMAR_MEDITERRANEA',
    extrusora: 'ALCEMAR',
    nombre: 'Alcemar Mediterránea / M-Cinco (61 mm)',
    nombreCorto: 'Alcemar Mediterránea',
    espesorMarcoMm: 61,
    largoBarraMm: 6150,
    ufMarco: 3.15,
    ixEncuentroCm4: 36.5,
    anchoMarcoVisualMm: 61,
    admiteDvh: true,
    admiteOscilo: true,
    factorExtrusionPrecio: 1.05,
    factorCostoMaterial: 1.25,
    notaIngenieria: 'Perfiles Alcemar 554–893 en barras de 6030 / 6150 mm para M-Tres, M-Cinco y Mónaco.',
  },
};

export const PERFILES_EXTRUSORAS_EXTRA: PerfilCatalogoExtraDef[] = [
  // ======================== ALUAR A30 NEW (6000 mm) ========================
  { codigo: '6021', descripcion: 'Premarco con tope interior A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.780, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6066', descripcion: 'Jamba premarco A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.545, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6028', descripcion: 'Tapa premarco exterior A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.205, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '6036', descripcion: 'Jambas marco corrediza A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.891, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6037', descripcion: 'Umbral y dintel marco corrediza A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.744, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6034', descripcion: 'Parante lateral hoja vidrio simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.399, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6035', descripcion: 'Parante central hoja vidrio simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.531, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6061', descripcion: 'Zócalo y cabezal hoja vidrio simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.926, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6062', descripcion: 'Zócalo alto puerta corrediza simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.493, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6071', descripcion: 'Parante lateral hoja DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.334, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6072', descripcion: 'Parante central hoja DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.466, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6073', descripcion: 'Zócalo y cabezal hoja DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.861, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6074', descripcion: 'Zócalo alto puerta corrediza DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.412, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6038', descripcion: 'Bastidor mosquitero reforzado A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.594, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '6039', descripcion: 'Tope mosquitero A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.329, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '6051', descripcion: 'Marco ventana de abrir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.986, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6052', descripcion: 'Hoja curva ventana de abrir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.139, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6053', descripcion: 'Encuentro central ventana abrir 2 hojas A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.094, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6054', descripcion: 'Hoja recta ventana de abrir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.148, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6055', descripcion: 'Marco paño fijo y abrir curvo A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.037, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6059', descripcion: 'Marco recto paño fijo y abrir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.050, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6060', descripcion: 'Travesaño paño fijo A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.091, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6040', descripcion: 'Marco puerta de rebatir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.193, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '6041', descripcion: 'Hoja puerta de rebatir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.388, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '6042', descripcion: 'Travesaño puerta de rebatir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.399, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '6043', descripcion: 'Zócalo puerta de rebatir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 2.319, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '6044', descripcion: 'Encuentro central puerta de rebatir A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 1.037, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '6045', descripcion: 'Contravidrio recto vidrio simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.351, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6046', descripcion: 'Contravidrio recto DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.259, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6047', descripcion: 'Contravidrio curvo vidrio simple A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.254, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6048', descripcion: 'Contravidrio curvo DVH A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.197, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6049', descripcion: 'Contravidrio recto exterior puerta A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.232, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6050', descripcion: 'Contravidrio curvo exterior puerta A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.192, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '6029', descripcion: 'Perfil escuadra / acople estructural A30 New', extrusora: 'ALUAR', linea: 'A30_NEW', pesoKgMetro: 0.675, largoBarraMm: 6000, categoria: 'ACOPLE' },

  // ======================== ALUAR MÓDENA RPT (6000 mm) ========================
  { codigo: '8377', descripcion: 'Premarco Módena RPT', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 0.335, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '8062', descripcion: 'Tapa premarco recta c/ clip Módena RPT', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 0.167, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: 'RPT-030', descripcion: 'Marco corrediza RPT (ext. 8434 + int. 8433)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.513, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: 'RPT-031', descripcion: 'Hoja corrediza RPT (ext. 8435 + int. 8435)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.192, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: 'RPT-032', descripcion: 'Parante central reforzado corrediza RPT (8435+8436)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.500, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: 'RPT-035', descripcion: 'Marco paño fijo / abrir / puerta RPT (8480+8481)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.032, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: 'RPT-036', descripcion: 'Hoja ventana de abrir RPT (8482+8483)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.145, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: 'RPT-037', descripcion: 'Hoja puerta de rebatir RPT (8486+8487)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.672, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: 'RPT-039', descripcion: 'Travesaño paño fijo RPT (8484+8485)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.162, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: 'RPT-040', descripcion: 'Marco ventana desplazable RPT (8490+8491)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 0.948, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: 'RPT-041', descripcion: 'Hoja ventana desplazable RPT (8492+8493)', extrusora: 'ALUAR', linea: 'MODENA_RPT', pesoKgMetro: 1.416, largoBarraMm: 6000, categoria: 'HOJA' },

  // ======================== ALUAR HERRERO SERIE 3500 (6000 mm) ========================
  { codigo: '3500', descripcion: 'Cerco superior / dintel marco corrediza Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.921, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '3501', descripcion: 'Cerco inferior / riel umbral corrediza Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.920, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '3502', descripcion: 'Marco bastidor / cerco superior auxiliar Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.473, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '3503', descripcion: 'Junquillo / contravidrio 45° Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.126, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '3504', descripcion: 'Perfil zócalo / cabezal liviano Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.165, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '3505', descripcion: 'Zócalo / refuerzo bastidor Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.362, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '3506', descripcion: 'Tapa lisa bastidor Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.152, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '3507', descripcion: 'Tapa porta-felpa bastidor Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.181, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },
  { codigo: '3508', descripcion: 'Cerco / parante lateral bastidor hoja Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.640, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '3509', descripcion: 'Traslapo central / parante encuentro hoja Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.354, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '3510', descripcion: 'Travesaño / fijo tubular Herrero', extrusora: 'ALUAR', linea: 'HERRERO', pesoKgMetro: 0.165, largoBarraMm: 6000, categoria: 'COMPLEMENTO' },

  // ======================== HYDRO ROTONDA 640 (6020 mm) ========================
  { codigo: 'ADR 230', descripcion: 'Premarco Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.463, largoBarraMm: 6020, categoria: 'PREMARCO' },
  { codigo: 'ADR 1662', descripcion: 'Tapajuntas / contramarco Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.277, largoBarraMm: 6020, categoria: 'PREMARCO' },
  { codigo: 'ADR 63', descripcion: 'Marco corrediza 2 hojas Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.960, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 374', descripcion: 'Marco corrediza c/ tapajuntas Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 1.058, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1510', descripcion: 'Marco corrediza 3 guías Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 1.010, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 53A', descripcion: 'Parante lateral hoja 90° Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.645, largoBarraMm: 6020, categoria: 'PARANTE' },
  { codigo: 'ADR 54', descripcion: 'Parante central hoja 90° Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.676, largoBarraMm: 6020, categoria: 'PARANTE' },
  { codigo: 'ADR 52A', descripcion: 'Zócalo / cabezal hoja 90° Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.593, largoBarraMm: 6020, categoria: 'ZOCALO_CABEZAL' },
  { codigo: 'ADR 1379', descripcion: 'Zócalo / travesaño intermedio Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.824, largoBarraMm: 6020, categoria: 'ZOCALO_CABEZAL' },
  { codigo: 'ADR 292', descripcion: 'Zócalo alto puerta corrediza Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 1.081, largoBarraMm: 6020, categoria: 'ZOCALO_CABEZAL' },
  { codigo: 'ADR 261', descripcion: 'Hoja corrediza 45° vidrio simple Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.676, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 425', descripcion: 'Hoja corrediza 45° DVH Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.697, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 1650', descripcion: 'Hoja corrediza 45° DVH reforzada Rotonda 640', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.650, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 11', descripcion: 'Travesaño mosquitero Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.473, largoBarraMm: 6020, categoria: 'MOSQUITERO' },
  { codigo: 'ADR 12', descripcion: 'Bastidor mosquitero Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.277, largoBarraMm: 6020, categoria: 'MOSQUITERO' },
  { codigo: 'ADR 1161', descripcion: 'Marco ventana de abrir / batiente Rotonda 640', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.680, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 2466', descripcion: 'Marco paño fijo / puerta rebatir Rotonda 640', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.822, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1168', descripcion: 'Travesaño paño fijo Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.811, largoBarraMm: 6020, categoria: 'COMPLEMENTO' },
  { codigo: 'ADR 1162', descripcion: 'Hoja ventana batiente Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.669, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 2467', descripcion: 'Hoja batiente ampliada / puerta Rotonda 640', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.848, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 910', descripcion: 'Contravidrio recto 8 mm Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.211, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 913', descripcion: 'Contravidrio recto 12 mm Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.216, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 1163', descripcion: 'Contravidrio recto 16 mm Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.227, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 1178', descripcion: 'Contravidrio para DVH Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.147, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 172A', descripcion: 'Acople plano / encuentro Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.320, largoBarraMm: 6020, categoria: 'ACOPLE' },
  { codigo: 'ADR 262', descripcion: 'Columna / acople angular Rotonda 640 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_ROTONDA_640', pesoKgMetro: 0.312, largoBarraMm: 6020, categoria: 'ACOPLE' },

  // ======================== HYDRO HA 62 (6020 mm) ========================
  { codigo: 'ADR 230', descripcion: 'Premarco universal HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.463, largoBarraMm: 6020, categoria: 'PREMARCO' },
  { codigo: 'ADR 375', descripcion: 'Tapa premarco HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.605, largoBarraMm: 6020, categoria: 'PREMARCO' },
  { codigo: 'ADR 1768', descripcion: 'Umbral / dintel con colector HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.410, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1767', descripcion: 'Umbral con colector y guía mosquitero HA 62', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.601, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1769', descripcion: 'Jamba de marco corrediza HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.856, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1866', descripcion: 'Umbral / dintel marco 3 guías HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.971, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1865', descripcion: 'Jamba marco 3 guías HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.196, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1770', descripcion: 'Hoja corrediza 45° HA 62 Hydro (Jxx 15.32 cm4)', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.009, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 1771', descripcion: 'Refuerzo de parante central HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.255, largoBarraMm: 6020, categoria: 'PARANTE' },
  { codigo: 'ADR 2465', descripcion: 'Cruce de hojas corrediza HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.343, largoBarraMm: 6020, categoria: 'COMPLEMENTO' },
  { codigo: 'ADR 1483', descripcion: 'Parante lateral hoja corrediza HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.859, largoBarraMm: 6020, categoria: 'PARANTE' },
  { codigo: 'ADR 1474', descripcion: 'Parante / marco reforzado HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.310, largoBarraMm: 6020, categoria: 'PARANTE' },
  { codigo: 'ADR 1480', descripcion: 'Zócalo alto puerta corrediza HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.269, largoBarraMm: 6020, categoria: 'ZOCALO_CABEZAL' },
  { codigo: 'ADR 1859', descripcion: 'Hoja puerta corrediza / rebatir reforzada HA 62', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.100, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 1470', descripcion: 'Marco batiente / paño fijo HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.018, largoBarraMm: 6020, categoria: 'MARCO' },
  { codigo: 'ADR 1472', descripcion: 'Travesaño paño fijo HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.121, largoBarraMm: 6020, categoria: 'ACOPLE' },
  { codigo: 'ADR 1471', descripcion: 'Hoja batiente HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.223, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 1484', descripcion: 'Hoja proyectante HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 1.289, largoBarraMm: 6020, categoria: 'HOJA' },
  { codigo: 'ADR 1489', descripcion: 'Contravidrio 18 mm vidrio simple HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.229, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 919', descripcion: 'Contravidrio recto 22 mm DVH HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.240, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 1491', descripcion: 'Contravidrio paño fijo 26 mm DVH HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.328, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },
  { codigo: 'ADR 1490', descripcion: 'Contravidrio paño fijo 40 mm HA 62 Hydro', extrusora: 'HYDRO', linea: 'HYDRO_HA62', pesoKgMetro: 0.375, largoBarraMm: 6020, categoria: 'CONTRAVIDRIO' },

  // ======================== FEXA PATAGONIA PLUS (6000 mm) ========================
  { codigo: '03415', descripcion: 'Premarco 50 mm Patagonia Plus Fexa', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.411, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '03465', descripcion: 'Premarco 96 mm 3 guías Patagonia Plus Fexa', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.687, largoBarraMm: 6000, categoria: 'PREMARCO' },
  { codigo: '03401', descripcion: 'Marco umbral / dintel corrediza 2H Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.493, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '03410', descripcion: 'Jamba marco corrediza 2H Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.757, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '03461', descripcion: 'Marco umbral / dintel 3 guías Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 2.159, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '03460', descripcion: 'Jamba marco 3 guías Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.137, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '03403', descripcion: 'Parante lateral hoja vidrio simple Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.225, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '03433', descripcion: 'Parante lateral hoja DVH Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.160, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '03404', descripcion: 'Parante central hoja vidrio simple Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.175, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '03434', descripcion: 'Parante central hoja DVH Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.111, largoBarraMm: 6000, categoria: 'PARANTE' },
  { codigo: '03402', descripcion: 'Zócalo y cabezal simple Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.943, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '03432', descripcion: 'Zócalo y cabezal DVH Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.884, largoBarraMm: 6000, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '03405', descripcion: 'Hoja de mosquitero corredizo Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.666, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '03421', descripcion: 'Tope mosquitero Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.338, largoBarraMm: 6000, categoria: 'MOSQUITERO' },
  { codigo: '03442', descripcion: 'Marco de abrir y paño fijo Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.932, largoBarraMm: 6000, categoria: 'MARCO' },
  { codigo: '03440', descripcion: 'Hoja de abrir vidrio simple Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.309, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '03441', descripcion: 'Hoja de abrir DVH Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 1.285, largoBarraMm: 6000, categoria: 'HOJA' },
  { codigo: '03423', descripcion: 'Contravidrio recto 21 mm simple Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.210, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '03425', descripcion: 'Contravidrio recto 37 mm DVH Patagonia Plus', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.263, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '03223', descripcion: 'Contravidrio 22 mm a 45° simple Fexa', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.195, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },
  { codigo: '03224', descripcion: 'Contravidrio 29 mm a 45° DVH Fexa', extrusora: 'FEXA', linea: 'FEXA_PATAGONIA', pesoKgMetro: 0.218, largoBarraMm: 6000, categoria: 'CONTRAVIDRIO' },

  // ======================== ALCEMAR MEDITERRÁNEA / M-CINCO (6030 / 6150 mm) ========================
  { codigo: '562', descripcion: 'Perfil fijación marco-premarco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.190, largoBarraMm: 6030, categoria: 'PREMARCO' },
  { codigo: '884', descripcion: 'Contramarco / tapapremarco 30 mm Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.200, largoBarraMm: 6030, categoria: 'PREMARCO' },
  { codigo: '554', descripcion: 'Marco ventana y puerta corrediza M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.480, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '572', descripcion: 'Marco corrediza c/ guía mosquitero M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.830, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '691', descripcion: 'Dintel / umbral marco 3 guías Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.820, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '692', descripcion: 'Jamba marco 3 guías Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.950, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '820', descripcion: 'Cabezal / zócalo corrediza vidrio simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.620, largoBarraMm: 6150, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '822', descripcion: 'Parante central corrediza vidrio simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.600, largoBarraMm: 6150, categoria: 'PARANTE' },
  { codigo: '823', descripcion: 'Parante lateral hoja vidrio simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.640, largoBarraMm: 6150, categoria: 'PARANTE' },
  { codigo: '824', descripcion: 'Zócalo alto puerta corrediza simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.110, largoBarraMm: 6150, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '815', descripcion: 'Cabezal / zócalo corrediza DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.590, largoBarraMm: 6150, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '816', descripcion: 'Parante central corrediza DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.570, largoBarraMm: 6150, categoria: 'PARANTE' },
  { codigo: '819', descripcion: 'Parante lateral corrediza DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.610, largoBarraMm: 6150, categoria: 'PARANTE' },
  { codigo: '817', descripcion: 'Zócalo alto puerta corrediza DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.080, largoBarraMm: 6150, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '518', descripcion: 'Refuerzo de parante central Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.000, largoBarraMm: 6150, categoria: 'PARANTE' },
  { codigo: '405', descripcion: 'Hoja perimetral recta 45° simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.720, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '406', descripcion: 'Hoja perimetral recta 45° DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.680, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '555', descripcion: 'Hoja corrediza DVH M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.440, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '580', descripcion: 'Hoja corrediza c/ contravidrio M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.540, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '893', descripcion: 'Marco batiente / paño fijo M-Tres Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.080, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '852', descripcion: 'Hoja perimetral abrir simple M-Tres Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.210, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '853', descripcion: 'Hoja perimetral abrir DVH M-Tres Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.130, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '541', descripcion: 'Marco puerta de rebatir M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.570, largoBarraMm: 6150, categoria: 'MARCO' },
  { codigo: '547', descripcion: 'Hoja angosta puerta de rebatir M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 1.660, largoBarraMm: 6150, categoria: 'HOJA' },
  { codigo: '542', descripcion: 'Zócalo grande puerta de rebatir M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 2.550, largoBarraMm: 6150, categoria: 'ZOCALO_CABEZAL' },
  { codigo: '558', descripcion: 'Guía mosquitero M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.490, largoBarraMm: 6150, categoria: 'MOSQUITERO' },
  { codigo: '560', descripcion: 'Hoja mosquitero corredizo Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.240, largoBarraMm: 6150, categoria: 'MOSQUITERO' },
  { codigo: '738', descripcion: 'Hoja mosquitero reforzado M-Cinco Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.800, largoBarraMm: 6150, categoria: 'MOSQUITERO' },
  { codigo: '519', descripcion: 'Contravidrio recto vidrio simple Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.150, largoBarraMm: 6030, categoria: 'CONTRAVIDRIO' },
  { codigo: '523', descripcion: 'Contravidrio recto DVH Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.170, largoBarraMm: 6030, categoria: 'CONTRAVIDRIO' },
  { codigo: '402', descripcion: 'Acople interior 90° Mediterránea Alcemar', extrusora: 'ALCEMAR', linea: 'ALCEMAR_MEDITERRANEA', pesoKgMetro: 0.430, largoBarraMm: 6150, categoria: 'ACOPLE' },
];

export const PERFILES_CATALOGO_UNIFICADO_MAP = new Map<string, PerfilCatalogoExtraDef>(
  [
    ...PERFILES_MODENA_OFICIAL.map(
      (p): [string, PerfilCatalogoExtraDef] => [
        `MODENA::${p.codigo}`,
        {
          ...p,
          extrusora: 'ALUAR',
          linea: 'MODENA',
        },
      ],
    ),
    ...PERFILES_EXTRUSORAS_EXTRA.map((p): [string, PerfilCatalogoExtraDef] => [`${p.linea}::${p.codigo}`, p]),
  ],
);

export function normalizarLineaSistema(raw?: string | null): LineaSistemaAluminio {
  const key = String(raw || 'MODENA')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
  if (key in CATALOGO_LINEAS_EXTRUSORAS) return key as LineaSistemaAluminio;
  return 'MODENA';
}

export function buscarPerfilCatalogo(codigo: string, lineaSistema?: string) {
  const linea = normalizarLineaSistema(lineaSistema);
  const exact = PERFILES_CATALOGO_UNIFICADO_MAP.get(`${linea}::${codigo}`);
  if (exact) return exact;
  const extraMatch = PERFILES_EXTRUSORAS_EXTRA.find((p) => p.codigo === codigo);
  if (extraMatch) return extraMatch;
  const mod = PERFILES_MAP.get(codigo);
  if (mod) {
    return {
      ...mod,
      extrusora: 'ALUAR' as ExtrusoraId,
      linea: 'MODENA' as LineaSistemaAluminio,
    };
  }
  return undefined;
}

const ROLES_MODENA_BASE: SistemaPerfilRoles = {
  linea: 'MODENA',
  extrusora: 'ALUAR',
  largoBarraMm: 6000,
  descuentoUmbralCorrMm: 42,
  descuentoAltoHojaCorrMm: 79,
  descuentoAnchoHojaCorr2HMm: 24,
  premarco: '6205',
  premarco3G: '6901',
  tapaPremarco: '6206',
  tapaPremarco3G: '4148',
  marcoCorr2HJamba: '6201',
  marcoCorr2HUmbral: '6200',
  marcoCorr3HJamba: '6241',
  marcoCorr3HUmbral: '6240',
  marcoCorr45: '6906',
  paranteLatSimple: '6203',
  paranteCenSimple: '6207',
  paranteTirSimple: '6208',
  zocaloBajoSimple: '6204',
  zocaloAltoSimple: '6209',
  travSimple: '6239',
  paranteLatDvh: '6248',
  paranteCenDvh: '6250',
  paranteTirDvh: '6251',
  zocaloBajoDvh: '6249',
  zocaloAltoDvh: '6252',
  travDvh: '6253',
  hoja45Simple: '6904',
  hoja45Dvh: '6905',
  cruce45: '6902',
  mosquitero: '6255',
  guiaMosquitero: '6283',
  marcoAbrirDC: '6216',
  marcoAbrirSC: '6210',
  marcoProy: '6259',
  hojaAbrirRectaDC: '6215',
  hojaAbrirCurvaDC: '6235',
  hojaAbrirRectaSC: '6211',
  hojaAbrirCurvaSC: '6234',
  hojaVentRecta: '6227',
  hojaVentCurva: '6236',
  hojaProyRecta: '6258',
  hojaProyCurva: '6260',
  encuentro2H_DC: '6224',
  encuentro2H_SC: '6223',
  marcoPF: '6216',
  marcoPFC: '6229',
  travPF: '6221',
  travPFC: '6264',
  marcoPuerta: '6216',
  hojaPuerta: '6214',
  zocaloPuerta: '6219',
  travPuerta: '6218',
  encuentroPuerta: '6224',
  contraSimple: '6212',
  contraDvh: '6225',
  contraCurvoSimple: '6257',
  contraCurvoDvh: '6232',
  contraExtPuerta: '6220',
  contraExtPuertaC: '6237',
  marcoVaiven: '6271',
  hojaVaiven: '6272',
  travVaiven: '6274',
  tapaVaiven: '6273',
  hojaPostigon: '6275',
  tablillaPostigon: '6277',
  compPostigon: '6280',
  jambaGuillotina: '6296',
  umbralGuillotina: '6297',
  dintelGuillotina: '6298',
  paranteGuillotina: '6900',
  centralExtGuillotina: '6293',
  centralIntGuillotina: '6294',
  zocaloGuillotina: '6295',
  acoplePlano: '6213',
  acopleColumna: '6261',
  acople90: '6262',
  acople135: '6265',
};

export const MAPA_SISTEMAS_PERFILES: Record<LineaSistemaAluminio, SistemaPerfilRoles> = {
  MODENA: ROLES_MODENA_BASE,

  A30_NEW: {
    ...ROLES_MODENA_BASE,
    linea: 'A30_NEW',
    extrusora: 'ALUAR',
    largoBarraMm: 6000,
    descuentoUmbralCorrMm: 50,
    descuentoAltoHojaCorrMm: 92,
    descuentoAnchoHojaCorr2HMm: 30,
    premarco: '6021',
    premarco3G: '6066',
    tapaPremarco: '6028',
    tapaPremarco3G: '6028',
    marcoCorr2HJamba: '6036',
    marcoCorr2HUmbral: '6037',
    marcoCorr3HJamba: '6036',
    marcoCorr3HUmbral: '6037',
    marcoCorr45: '6037',
    paranteLatSimple: '6034',
    paranteCenSimple: '6035',
    paranteTirSimple: '6035',
    zocaloBajoSimple: '6061',
    zocaloAltoSimple: '6062',
    travSimple: '6061',
    paranteLatDvh: '6071',
    paranteCenDvh: '6072',
    paranteTirDvh: '6072',
    zocaloBajoDvh: '6073',
    zocaloAltoDvh: '6074',
    travDvh: '6073',
    hoja45Simple: '6034',
    hoja45Dvh: '6071',
    cruce45: '6035',
    mosquitero: '6038',
    guiaMosquitero: '6039',
    marcoAbrirDC: '6051',
    marcoAbrirSC: '6059',
    marcoProy: '6051',
    hojaAbrirRectaDC: '6054',
    hojaAbrirCurvaDC: '6052',
    hojaAbrirRectaSC: '6054',
    hojaAbrirCurvaSC: '6052',
    hojaVentRecta: '6054',
    hojaVentCurva: '6052',
    hojaProyRecta: '6054',
    hojaProyCurva: '6052',
    encuentro2H_DC: '6053',
    encuentro2H_SC: '6053',
    marcoPF: '6059',
    marcoPFC: '6055',
    travPF: '6060',
    travPFC: '6060',
    marcoPuerta: '6040',
    hojaPuerta: '6041',
    zocaloPuerta: '6043',
    travPuerta: '6042',
    encuentroPuerta: '6044',
    contraSimple: '6045',
    contraDvh: '6046',
    contraCurvoSimple: '6047',
    contraCurvoDvh: '6048',
    contraExtPuerta: '6049',
    contraExtPuertaC: '6050',
    acoplePlano: '6029',
    acopleColumna: '6261',
    acople90: '6029',
    acople135: '6029',
  },

  MODENA_RPT: {
    ...ROLES_MODENA_BASE,
    linea: 'MODENA_RPT',
    extrusora: 'ALUAR',
    largoBarraMm: 6000,
    descuentoUmbralCorrMm: 46,
    descuentoAltoHojaCorrMm: 84,
    descuentoAnchoHojaCorr2HMm: 26,
    premarco: '8377',
    premarco3G: '8377',
    tapaPremarco: '8062',
    tapaPremarco3G: '8062',
    marcoCorr2HJamba: 'RPT-030',
    marcoCorr2HUmbral: 'RPT-030',
    marcoCorr3HJamba: 'RPT-030',
    marcoCorr3HUmbral: 'RPT-030',
    marcoCorr45: 'RPT-030',
    paranteLatSimple: 'RPT-031',
    paranteCenSimple: 'RPT-032',
    paranteTirSimple: 'RPT-032',
    zocaloBajoSimple: 'RPT-031',
    zocaloAltoSimple: 'RPT-032',
    paranteLatDvh: 'RPT-031',
    paranteCenDvh: 'RPT-032',
    paranteTirDvh: 'RPT-032',
    zocaloBajoDvh: 'RPT-031',
    zocaloAltoDvh: 'RPT-032',
    hoja45Simple: 'RPT-031',
    hoja45Dvh: 'RPT-031',
    cruce45: 'RPT-032',
    marcoAbrirDC: 'RPT-035',
    marcoAbrirSC: 'RPT-035',
    marcoProy: 'RPT-040',
    hojaAbrirRectaDC: 'RPT-036',
    hojaAbrirCurvaDC: 'RPT-036',
    hojaAbrirRectaSC: 'RPT-036',
    hojaAbrirCurvaSC: 'RPT-036',
    hojaProyRecta: 'RPT-041',
    hojaProyCurva: 'RPT-041',
    marcoPF: 'RPT-035',
    marcoPFC: 'RPT-035',
    travPF: 'RPT-039',
    travPFC: 'RPT-039',
    marcoPuerta: 'RPT-035',
    hojaPuerta: 'RPT-037',
  },

  HERRERO: {
    ...ROLES_MODENA_BASE,
    linea: 'HERRERO',
    extrusora: 'ALUAR',
    largoBarraMm: 6000,
    descuentoUmbralCorrMm: 36,
    descuentoAltoHojaCorrMm: 64,
    descuentoAnchoHojaCorr2HMm: 20,
    premarco: '3506',
    premarco3G: '3506',
    tapaPremarco: '3507',
    tapaPremarco3G: '3507',
    marcoCorr2HJamba: '3502',
    marcoCorr2HUmbral: '3501',
    marcoCorr3HJamba: '3502',
    marcoCorr3HUmbral: '3500',
    marcoCorr45: '3500',
    paranteLatSimple: '3508',
    paranteCenSimple: '3509',
    paranteTirSimple: '3509',
    zocaloBajoSimple: '3504',
    zocaloAltoSimple: '3505',
    travSimple: '3510',
    paranteLatDvh: '3508',
    paranteCenDvh: '3509',
    paranteTirDvh: '3509',
    zocaloBajoDvh: '3504',
    zocaloAltoDvh: '3505',
    travDvh: '3510',
    hoja45Simple: '3508',
    hoja45Dvh: '3508',
    cruce45: '3509',
    mosquitero: '3506',
    guiaMosquitero: '3507',
    marcoAbrirDC: '3502',
    marcoAbrirSC: '3502',
    marcoProy: '3502',
    hojaAbrirRectaDC: '3508',
    hojaAbrirCurvaDC: '3508',
    hojaAbrirRectaSC: '3508',
    hojaAbrirCurvaSC: '3508',
    hojaVentRecta: '3508',
    hojaVentCurva: '3508',
    hojaProyRecta: '3508',
    hojaProyCurva: '3508',
    encuentro2H_DC: '3509',
    encuentro2H_SC: '3509',
    marcoPF: '3502',
    marcoPFC: '3502',
    travPF: '3510',
    travPFC: '3510',
    marcoPuerta: '3500',
    hojaPuerta: '3508',
    zocaloPuerta: '3505',
    travPuerta: '3510',
    encuentroPuerta: '3509',
    contraSimple: '3503',
    contraDvh: '3503',
    contraCurvoSimple: '3503',
    contraCurvoDvh: '3503',
    contraExtPuerta: '3503',
    contraExtPuertaC: '3503',
    acoplePlano: '3510',
    acopleColumna: '3505',
    acople90: '3510',
    acople135: '3510',
  },

  HYDRO_ROTONDA_640: {
    ...ROLES_MODENA_BASE,
    linea: 'HYDRO_ROTONDA_640',
    extrusora: 'HYDRO',
    largoBarraMm: 6020,
    descuentoUmbralCorrMm: 42,
    descuentoAltoHojaCorrMm: 78,
    descuentoAnchoHojaCorr2HMm: 24,
    premarco: 'ADR 230',
    premarco3G: 'ADR 230',
    tapaPremarco: 'ADR 1662',
    tapaPremarco3G: 'ADR 1662',
    marcoCorr2HJamba: 'ADR 63',
    marcoCorr2HUmbral: 'ADR 374',
    marcoCorr3HJamba: 'ADR 1510',
    marcoCorr3HUmbral: 'ADR 1510',
    marcoCorr45: 'ADR 63',
    paranteLatSimple: 'ADR 53A',
    paranteCenSimple: 'ADR 54',
    paranteTirSimple: 'ADR 54',
    zocaloBajoSimple: 'ADR 52A',
    zocaloAltoSimple: 'ADR 292',
    travSimple: 'ADR 1379',
    paranteLatDvh: 'ADR 1650',
    paranteCenDvh: 'ADR 425',
    paranteTirDvh: 'ADR 54',
    zocaloBajoDvh: 'ADR 52A',
    zocaloAltoDvh: 'ADR 292',
    travDvh: 'ADR 1379',
    hoja45Simple: 'ADR 261',
    hoja45Dvh: 'ADR 425',
    cruce45: 'ADR 54',
    mosquitero: 'ADR 12',
    guiaMosquitero: 'ADR 11',
    marcoAbrirDC: 'ADR 2466',
    marcoAbrirSC: 'ADR 1161',
    marcoProy: 'ADR 1161',
    hojaAbrirRectaDC: 'ADR 1162',
    hojaAbrirCurvaDC: 'ADR 2467',
    hojaAbrirRectaSC: 'ADR 1162',
    hojaAbrirCurvaSC: 'ADR 1162',
    hojaVentRecta: 'ADR 1162',
    hojaVentCurva: 'ADR 1162',
    hojaProyRecta: 'ADR 1162',
    hojaProyCurva: 'ADR 1162',
    encuentro2H_DC: 'ADR 54',
    encuentro2H_SC: 'ADR 54',
    marcoPF: 'ADR 2466',
    marcoPFC: 'ADR 2466',
    travPF: 'ADR 1168',
    travPFC: 'ADR 1168',
    marcoPuerta: 'ADR 2466',
    hojaPuerta: 'ADR 2467',
    zocaloPuerta: 'ADR 292',
    travPuerta: 'ADR 1379',
    encuentroPuerta: 'ADR 54',
    contraSimple: 'ADR 910',
    contraDvh: 'ADR 1178',
    contraCurvoSimple: 'ADR 913',
    contraCurvoDvh: 'ADR 1163',
    contraExtPuerta: 'ADR 913',
    contraExtPuertaC: 'ADR 1163',
    acoplePlano: 'ADR 172A',
    acopleColumna: 'ADR 1168',
    acople90: 'ADR 262',
    acople135: 'ADR 262',
  },

  HYDRO_HA62: {
    ...ROLES_MODENA_BASE,
    linea: 'HYDRO_HA62',
    extrusora: 'HYDRO',
    largoBarraMm: 6020,
    descuentoUmbralCorrMm: 50,
    descuentoAltoHojaCorrMm: 88,
    descuentoAnchoHojaCorr2HMm: 28,
    premarco: 'ADR 230',
    premarco3G: 'ADR 230',
    tapaPremarco: 'ADR 375',
    tapaPremarco3G: 'ADR 375',
    marcoCorr2HJamba: 'ADR 1769',
    marcoCorr2HUmbral: 'ADR 1768',
    marcoCorr3HJamba: 'ADR 1865',
    marcoCorr3HUmbral: 'ADR 1866',
    marcoCorr45: 'ADR 1768',
    paranteLatSimple: 'ADR 1483',
    paranteCenSimple: 'ADR 1771',
    paranteTirSimple: 'ADR 1771',
    zocaloBajoSimple: 'ADR 1770',
    zocaloAltoSimple: 'ADR 1480',
    travSimple: 'ADR 1474',
    paranteLatDvh: 'ADR 1483',
    paranteCenDvh: 'ADR 1771',
    paranteTirDvh: 'ADR 1771',
    zocaloBajoDvh: 'ADR 1770',
    zocaloAltoDvh: 'ADR 1480',
    travDvh: 'ADR 1474',
    hoja45Simple: 'ADR 1770',
    hoja45Dvh: 'ADR 1770',
    cruce45: 'ADR 2465',
    mosquitero: 'ADR 12',
    guiaMosquitero: 'ADR 1767',
    marcoAbrirDC: 'ADR 1470',
    marcoAbrirSC: 'ADR 1470',
    marcoProy: 'ADR 1470',
    hojaAbrirRectaDC: 'ADR 1471',
    hojaAbrirCurvaDC: 'ADR 1471',
    hojaAbrirRectaSC: 'ADR 1471',
    hojaAbrirCurvaSC: 'ADR 1471',
    hojaVentRecta: 'ADR 1471',
    hojaVentCurva: 'ADR 1471',
    hojaProyRecta: 'ADR 1484',
    hojaProyCurva: 'ADR 1484',
    encuentro2H_DC: 'ADR 2465',
    encuentro2H_SC: 'ADR 2465',
    marcoPF: 'ADR 1470',
    marcoPFC: 'ADR 1470',
    travPF: 'ADR 1472',
    travPFC: 'ADR 1472',
    marcoPuerta: 'ADR 1474',
    hojaPuerta: 'ADR 1859',
    zocaloPuerta: 'ADR 1480',
    travPuerta: 'ADR 1472',
    encuentroPuerta: 'ADR 1771',
    contraSimple: 'ADR 1489',
    contraDvh: 'ADR 919',
    contraCurvoSimple: 'ADR 1489',
    contraCurvoDvh: 'ADR 1491',
    contraExtPuerta: 'ADR 1491',
    contraExtPuertaC: 'ADR 1490',
    acoplePlano: 'ADR 1472',
    acopleColumna: 'ADR 1474',
    acople90: 'ADR 1472',
    acople135: 'ADR 1472',
  },

  FEXA_PATAGONIA: {
    ...ROLES_MODENA_BASE,
    linea: 'FEXA_PATAGONIA',
    extrusora: 'FEXA',
    largoBarraMm: 6000,
    descuentoUmbralCorrMm: 46,
    descuentoAltoHojaCorrMm: 84,
    descuentoAnchoHojaCorr2HMm: 26,
    premarco: '03415',
    premarco3G: '03465',
    tapaPremarco: '03421',
    tapaPremarco3G: '03421',
    marcoCorr2HJamba: '03410',
    marcoCorr2HUmbral: '03401',
    marcoCorr3HJamba: '03460',
    marcoCorr3HUmbral: '03461',
    marcoCorr45: '03401',
    paranteLatSimple: '03403',
    paranteCenSimple: '03404',
    paranteTirSimple: '03404',
    zocaloBajoSimple: '03402',
    zocaloAltoSimple: '03402',
    travSimple: '03402',
    paranteLatDvh: '03433',
    paranteCenDvh: '03434',
    paranteTirDvh: '03434',
    zocaloBajoDvh: '03432',
    zocaloAltoDvh: '03432',
    travDvh: '03432',
    hoja45Simple: '03403',
    hoja45Dvh: '03433',
    cruce45: '03404',
    mosquitero: '03405',
    guiaMosquitero: '03421',
    marcoAbrirDC: '03442',
    marcoAbrirSC: '03442',
    marcoProy: '03442',
    hojaAbrirRectaDC: '03441',
    hojaAbrirCurvaDC: '03441',
    hojaAbrirRectaSC: '03440',
    hojaAbrirCurvaSC: '03440',
    hojaVentRecta: '03440',
    hojaVentCurva: '03440',
    hojaProyRecta: '03441',
    hojaProyCurva: '03441',
    encuentro2H_DC: '03434',
    encuentro2H_SC: '03404',
    marcoPF: '03442',
    marcoPFC: '03442',
    travPF: '03432',
    travPFC: '03432',
    marcoPuerta: '03442',
    hojaPuerta: '03441',
    zocaloPuerta: '03401',
    travPuerta: '03432',
    encuentroPuerta: '03434',
    contraSimple: '03423',
    contraDvh: '03425',
    contraCurvoSimple: '03223',
    contraCurvoDvh: '03224',
    contraExtPuerta: '03423',
    contraExtPuertaC: '03224',
    acoplePlano: '03442',
    acopleColumna: '03461',
    acople90: '03442',
    acople135: '03442',
  },

  ALCEMAR_MEDITERRANEA: {
    ...ROLES_MODENA_BASE,
    linea: 'ALCEMAR_MEDITERRANEA',
    extrusora: 'ALCEMAR',
    largoBarraMm: 6150,
    descuentoUmbralCorrMm: 48,
    descuentoAltoHojaCorrMm: 86,
    descuentoAnchoHojaCorr2HMm: 28,
    premarco: '562',
    premarco3G: '562',
    tapaPremarco: '884',
    tapaPremarco3G: '884',
    marcoCorr2HJamba: '554',
    marcoCorr2HUmbral: '572',
    marcoCorr3HJamba: '692',
    marcoCorr3HUmbral: '691',
    marcoCorr45: '554',
    paranteLatSimple: '823',
    paranteCenSimple: '822',
    paranteTirSimple: '518',
    zocaloBajoSimple: '820',
    zocaloAltoSimple: '824',
    travSimple: '820',
    paranteLatDvh: '819',
    paranteCenDvh: '816',
    paranteTirDvh: '518',
    zocaloBajoDvh: '815',
    zocaloAltoDvh: '817',
    travDvh: '815',
    hoja45Simple: '405',
    hoja45Dvh: '406',
    cruce45: '555',
    mosquitero: '738',
    guiaMosquitero: '558',
    marcoAbrirDC: '893',
    marcoAbrirSC: '893',
    marcoProy: '893',
    hojaAbrirRectaDC: '853',
    hojaAbrirCurvaDC: '853',
    hojaAbrirRectaSC: '852',
    hojaAbrirCurvaSC: '852',
    hojaVentRecta: '852',
    hojaVentCurva: '852',
    hojaProyRecta: '853',
    hojaProyCurva: '853',
    encuentro2H_DC: '518',
    encuentro2H_SC: '518',
    marcoPF: '893',
    marcoPFC: '893',
    travPF: '580',
    travPFC: '580',
    marcoPuerta: '541',
    hojaPuerta: '547',
    zocaloPuerta: '542',
    travPuerta: '580',
    encuentroPuerta: '518',
    contraSimple: '519',
    contraDvh: '523',
    contraCurvoSimple: '519',
    contraCurvoDvh: '523',
    contraExtPuerta: '519',
    contraExtPuertaC: '523',
    acoplePlano: '402',
    acopleColumna: '518',
    acople90: '402',
    acople135: '402',
  },
};

export function obtenerRolesSistema(lineaSistema?: string): SistemaPerfilRoles {
  const key = normalizarLineaSistema(lineaSistema);
  return MAPA_SISTEMAS_PERFILES[key] ?? ROLES_MODENA_BASE;
}
