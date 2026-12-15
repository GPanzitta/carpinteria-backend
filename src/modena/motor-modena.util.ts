import { ACCESORIOS_MAP } from './modena.catalogo';
import {
  buscarPerfilCatalogo,
  CATALOGO_LINEAS_EXTRUSORAS,
  normalizarLineaSistema,
  obtenerRolesSistema,
  type ExtrusoraId,
  type LineaSistemaAluminio,
} from './catalogos-extrusoras';

export type TipologiaModena =
  | 'VC'
  | 'VCDVH'
  | 'PC'
  | 'PCDVH'
  | 'VC3H'
  | 'VC3HDVH'
  | 'PC3H'
  | 'PC3HDVH'
  | 'VC45'
  | 'VC45DVH'
  | 'PC45'
  | 'PC45DVH'
  | 'VAR'
  | 'VAC'
  | 'VAR2'
  | 'VAC2'
  | 'VADCR'
  | 'VADCC'
  | 'VADCR2'
  | 'VADCC2'
  | 'VBR'
  | 'VBC'
  | 'VVR'
  | 'VVC'
  | 'PFR'
  | 'PFC'
  | 'VPR'
  | 'VPC'
  | 'PRR'
  | 'PRC'
  | 'PRR2'
  | 'PRC2'
  | 'PVVR'
  | 'PVVC'
  | 'PVV2'
  | 'POR1'
  | 'POR2'
  | 'VG';

export type TipoCorte = '45-45' | '90-90' | '45-90';
export type TipoVidrio = 'SIMPLE' | 'DVH' | 'TABLILLA';

export interface CalculoAberturaInput {
  tipologia: TipologiaModena;
  anchoMm: number;
  altoMm: number;
  cantidad?: number;
  lineaSistema?: LineaSistemaAluminio | string;
  tipoVidrio?: TipoVidrio;
  /** Espesor vidrio simple en mm (ej. 4, 5, 6, 8) o suma de vidrios en DVH (ej. 8 para 4+9+4, 10 para 5+9+5). */
  espesorVidrioMm?: number;
  composicionVidrio?: string;
  colorAluminio?: string;
  conPremarco?: boolean;
  conTapapremarco?: boolean;
  conMosquitero?: boolean;
  conTravesano?: boolean;
  osciloBatiente?: boolean;
  presionVientoKgM2?: number;
}

export interface PiezaCortePerfil {
  codigo: string;
  descripcion: string;
  posicion: string;
  cantidad: number;
  medidaMm: number;
  corte: TipoCorte;
  pesoUnitarioKg: number;
  pesoTotalKg: number;
}

export interface AccesorioRequerido {
  codigo: string;
  descripcion: string;
  cantidad: number;
  unidad: string;
}

export interface PanoVidrioRequerido {
  descripcion: string;
  cantidad: number;
  anchoMm: number;
  altoMm: number;
  areaTotalM2: number;
  pesoTotalKg: number;
  composicion: string;
  taqueado: string;
}

export interface MecanizadoRequerido {
  perfil: string;
  operacion: string;
  detalle: string;
}

export interface ValidacionIngenieria {
  valido: boolean;
  alertas: string[];
  refuerzosAplicados: string[];
}

export interface DespieceAberturaResult {
  tipologia: TipologiaModena;
  lineaSistema: LineaSistemaAluminio;
  extrusora: ExtrusoraId;
  largoBarraMm: number;
  anchoMm: number;
  altoMm: number;
  cantidad: number;
  colorAluminio: string;
  perfiles: PiezaCortePerfil[];
  accesorios: AccesorioRequerido[];
  vidrios: PanoVidrioRequerido[];
  contravidrio: { codigo: string; metrosPorAbertura: number } | null;
  mecanizados: MecanizadoRequerido[];
  validaciones: ValidacionIngenieria;
  resumenPeso: {
    pesoAluminioPorUnidadKg: number;
    pesoVidrioPorUnidadKg: number;
    pesoHojaEstimadoKg: number;
    pesoTotalObraKg: number;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function pesoDePerfil(
  codigo: string,
  medidaMm: number,
  cantidad: number,
  lineaSistema?: string,
): { unit: number; total: number; desc: string } {
  const p = buscarPerfilCatalogo(codigo, lineaSistema);
  const kgM = p ? p.pesoKgMetro : 0.7;
  const unit = round2((medidaMm / 1000) * kgM);
  return {
    unit,
    total: round2(unit * cantidad),
    desc: p ? p.descripcion : `Perfil ${codigo}`,
  };
}

/** Selecciona contravidrio oficial según sistema/extrusora y espesor (simple vs DVH). */
export function seleccionarContravidrio(
  esDvh: boolean,
  esCurvo: boolean,
  esPuertaRebatir: boolean,
  lineaSistema?: string,
): string {
  const roles = obtenerRolesSistema(lineaSistema);
  if (esPuertaRebatir) {
    if (esCurvo) return esDvh ? roles.contraCurvoDvh : roles.contraExtPuertaC;
    return esDvh ? roles.contraDvh : roles.contraSimple;
  }
  if (esCurvo) return esDvh ? roles.contraCurvoDvh : roles.contraCurvoSimple;
  return esDvh ? roles.contraDvh : roles.contraSimple;
}

export function calcularDespieceModena(raw: CalculoAberturaInput): DespieceAberturaResult {
  const lineaSistema = normalizarLineaSistema(raw.lineaSistema);
  const roles = obtenerRolesSistema(lineaSistema);
  const specLinea = CATALOGO_LINEAS_EXTRUSORAS[lineaSistema];
  const A = Math.round(raw.anchoMm);
  const H = Math.round(raw.altoMm);
  const qty = Math.max(1, Math.round(raw.cantidad ?? 1));
  const tip = raw.tipologia;
  const esDvhTip = tip.endsWith('DVH') || raw.tipoVidrio === 'DVH';
  const espesorMm = raw.espesorVidrioMm ?? (esDvhTip ? 8 : 4);
  const composicion = raw.composicionVidrio ?? (esDvhTip ? 'DVH 4+9+4' : `Float ${espesorMm}mm`);
  const colorAluminio = raw.colorAluminio ?? 'Blanco Pintado';
  const presionViento = raw.presionVientoKgM2 ?? 80;

  if (A < 250 || H < 250) {
    throw new Error('Las dimensiones mínimas de cálculo son 250 x 250 mm.');
  }

  const perfiles: PiezaCortePerfil[] = [];
  const accMap = new Map<string, number>();
  const vidrios: PanoVidrioRequerido[] = [];
  const mecanizados: MecanizadoRequerido[] = [];
  const alertas: string[] = [];
  const refuerzosAplicados: string[] = [];
  let contravidrio: { codigo: string; metrosPorAbertura: number } | null = null;
  let pesoHojaEstimadoKg = 0;

  if (!specLinea.admiteDvh && esDvhTip) {
    alertas.push(`${specLinea.nombre} admite únicamente vidrio simple por cámara de alojamiento.`);
  }

  const addPerfil = (codigo: string, posicion: string, cantidad: number, medidaMm: number, corte: TipoCorte) => {
    const m = Math.max(10, Math.round(medidaMm));
    const { unit, total, desc } = pesoDePerfil(codigo, m, cantidad, lineaSistema);
    perfiles.push({
      codigo,
      descripcion: desc,
      posicion,
      cantidad,
      medidaMm: m,
      corte,
      pesoUnitarioKg: unit,
      pesoTotalKg: total,
    });
  };

  const addAcc = (codigo: string, cantidad: number) => {
    if (cantidad <= 0) return;
    accMap.set(codigo, round2((accMap.get(codigo) ?? 0) + cantidad));
  };

  const addVidrio = (desc: string, cantidad: number, wMm: number, hMm: number, taqueado: string) => {
    const aw = Math.max(50, Math.round(wMm));
    const ah = Math.max(50, Math.round(hMm));
    const areaM2 = round2(((aw * ah) / 1_000_000) * cantidad);
    // 2.5 kg/m2 por cada mm de espesor real de vidrio
    const pesoKg = round2(areaM2 * espesorMm * 2.5);
    vidrios.push({
      descripcion: desc,
      cantidad,
      anchoMm: aw,
      altoMm: ah,
      areaTotalM2: areaM2,
      pesoTotalKg: pesoKg,
      composicion,
      taqueado,
    });
    return pesoKg;
  };

  const esPuerta = tip.startsWith('P') && !tip.startsWith('PF') && !tip.startsWith('POR');
  const agregarPremarco = (es3GuiasOCorte45: boolean) => {
    if (raw.conPremarco) {
      const codPre = es3GuiasOCorte45 ? roles.premarco3G : roles.premarco;
      addPerfil(codPre, 'Jambas premarco', 2, esPuerta ? H + 18 : H + 36, esPuerta ? '45-90' : '45-45');
      addPerfil(codPre, esPuerta ? 'Dintel premarco' : 'Umbral y dintel premarco', esPuerta ? 1 : 2, A + 36, '45-45');
      addAcc('E68', esPuerta ? 2 : 4);
      addAcc('B69', round2((2 * (A + H)) / 1000));
      addAcc('S9', Math.max(4, Math.ceil((2 * (A + H)) / 500)));
      addAcc('T88', Math.max(4, Math.ceil((2 * (A + H)) / 600)));
      mecanizados.push({ perfil: 'Marco', operacion: 'Agujeros T88', detalle: 'Ø16 mm interior / Ø5 mm exterior' });
    }
    if (raw.conTapapremarco) {
      const codTapa = es3GuiasOCorte45 ? roles.tapaPremarco3G : roles.tapaPremarco;
      addPerfil(codTapa, 'Jambas tapa premarco', 2, esPuerta ? H + 27 : H + 53, esPuerta ? '45-90' : '45-45');
      addPerfil(codTapa, esPuerta ? 'Dintel tapa premarco' : 'Umbral y dintel tapa premarco', esPuerta ? 1 : 2, A + 53, '45-45');
      addAcc('B57', round2((2 * (A + H)) / 1000));
      addAcc('T87', Math.max(6, Math.ceil((2 * (A + H)) / 350)));
    }
  };

  // =========================================================================
  // 1. VENTANAS Y PUERTAS CORREDIZAS 2 Y 3 HOJAS (Parametrico Multi-Extrusora)
  // =========================================================================
  if (['VC', 'VCDVH', 'PC', 'PCDVH', 'VC3H', 'VC3HDVH', 'PC3H', 'PC3HDVH'].includes(tip)) {
    const es3H = tip.includes('3H');
    const esPuertaCorr = tip.startsWith('PC');
    const hojasCount = es3H ? 3 : 2;
    agregarPremarco(es3H);

    // Marco
    const codMarcoJamba = es3H ? roles.marcoCorr3HJamba : roles.marcoCorr2HJamba;
    const codMarcoUmbral = es3H ? roles.marcoCorr3HUmbral : roles.marcoCorr2HUmbral;
    if (es3H) {
      addPerfil(codMarcoJamba, 'Jambas de marco 3 guías', 2, H, '90-90');
      addPerfil(codMarcoUmbral, 'Umbral y dintel marco 3 guías', 2, A - roles.descuentoUmbralCorrMm, '90-90');
      addAcc('T101', 2);
    } else {
      addPerfil(codMarcoJamba, 'Jambas de marco', 2, H, '90-90');
      addPerfil(codMarcoUmbral, 'Umbral y dintel marco', 2, A - roles.descuentoUmbralCorrMm, '90-90');
      addAcc('T92', 2);
    }
    addAcc('T130', 2);
    addAcc('T131', 2);

    const anchoHojaAprox = es3H ? A / 3 : A / 2;
    const altoHoja = H - roles.descuentoAltoHojaCorrMm;

    // Regla automática de ingeniería: zócalo alto si hoja > 800x1600 o puerta
    const requiereZocaloAlto = esPuertaCorr || (anchoHojaAprox > 800 && H > 1600);
    const requiereCabezalAlto = anchoHojaAprox > 1000 && H > 2000;

    const codParLat = esDvhTip ? roles.paranteLatDvh : roles.paranteLatSimple;
    const codParCen = esDvhTip ? roles.paranteCenDvh : roles.paranteCenSimple;
    const codParTir = esDvhTip ? roles.paranteTirDvh : roles.paranteTirSimple;
    const codZocBajo = esDvhTip ? roles.zocaloBajoDvh : roles.zocaloBajoSimple;
    const codZocAlto = esDvhTip ? roles.zocaloAltoDvh : roles.zocaloAltoSimple;
    const codTrav = esDvhTip ? roles.travDvh : roles.travSimple;

    if (requiereZocaloAlto && !esPuertaCorr) {
      refuerzosAplicados.push(`Zócalo alto (${codZocAlto}) aplicado automáticamente por dimensiones de hoja > 800x1600 mm.`);
    }
    if (requiereCabezalAlto) {
      refuerzosAplicados.push(`Cabezal alto (${codZocAlto}) aplicado automáticamente por hoja > 1000x2000 mm.`);
    }

    // Parantes laterales y centrales reforzados si H > 1650 o viento >= 120
    const usarParanteReforzado = esPuertaCorr || H > 1650 || presionViento >= 120;
    if (usarParanteReforzado && !esPuertaCorr) {
      refuerzosAplicados.push(`Parante central reforzado (${codParTir}) por altura (${H} mm) / presión de viento (${presionViento} kg/m²).`);
    }

    if (es3H) {
      addPerfil(codParLat, 'Parante lateral de hoja', 2, altoHoja, '90-90');
      addPerfil(usarParanteReforzado ? codParTir : codParCen, 'Parante central de hoja', 4, altoHoja, '90-90');
      addPerfil(requiereCabezalAlto ? codZocAlto : codZocBajo, 'Cabezal de hojas (laterales)', 2, (A / 3) - 7, '90-90');
      addPerfil(requiereZocaloAlto ? codZocAlto : codZocBajo, 'Zócalo de hojas (laterales)', 2, (A / 3) - 7, '90-90');
      addPerfil(requiereCabezalAlto ? codZocAlto : codZocBajo, 'Cabezal de hoja (central)', 1, (A / 3) + 1, '90-90');
      addPerfil(requiereZocaloAlto ? codZocAlto : codZocBajo, 'Zócalo de hoja (central)', 1, (A / 3) + 1, '90-90');
    } else {
      addPerfil(codParLat, 'Parante lateral de hoja', 2, altoHoja, '90-90');
      addPerfil(usarParanteReforzado ? codParTir : codParCen, 'Parante central de hoja', 2, altoHoja, '90-90');
      addPerfil(requiereCabezalAlto ? codZocAlto : codZocBajo, 'Cabezal de hojas', 2, (A / 2) - roles.descuentoAnchoHojaCorr2HMm, '90-90');
      addPerfil(requiereZocaloAlto ? codZocAlto : codZocBajo, 'Zócalo de hojas', 2, (A / 2) - roles.descuentoAnchoHojaCorr2HMm, '90-90');
    }

    if (raw.conTravesano) {
      addPerfil(codTrav, 'Travesaño de hoja', hojasCount, es3H ? (A / 3) - 45 : (A / 2) - 67, '90-90');
    }

    // Vidrio por hoja
    const wVidrio = Math.round(anchoHojaAprox - 82);
    const hVidrio = Math.round(altoHoja - (requiereZocaloAlto ? 140 : 86));
    const pesoVidriosTotal = addVidrio(
      'Paño vidrio hoja corrediza',
      hojasCount,
      wVidrio,
      hVidrio,
      'Taqueado en ambos parantes inferiores y superiores laterales (pág. 94)',
    );
    const kgParLat = buscarPerfilCatalogo(codParLat, lineaSistema)?.pesoKgMetro ?? 0.65;
    const kgParCen = buscarPerfilCatalogo(codParCen, lineaSistema)?.pesoKgMetro ?? 0.61;
    const kgZoc = buscarPerfilCatalogo(requiereZocaloAlto ? codZocAlto : codZocBajo, lineaSistema)?.pesoKgMetro ?? 0.72;
    const pesoAluHoja = round2((altoHoja / 1000) * (kgParLat + kgParCen) + (anchoHojaAprox / 1000) * 2 * kgZoc);
    pesoHojaEstimadoKg = round2(pesoAluHoja + pesoVidriosTotal / hojasCount);

    // Selección automática de ruedas según peso (<=50kg R40, >50kg R42)
    if (pesoHojaEstimadoKg > 50) {
      addAcc('R42', hojasCount * 2);
      refuerzosAplicados.push(`Ruedas reforzadas R42 (80 kg) seleccionadas por peso estimado de hoja (${pesoHojaEstimadoKg} kg > 50 kg).`);
      if (pesoHojaEstimadoKg > 80) {
        alertas.push(`ATENCIÓN: Peso estimado por hoja (${pesoHojaEstimadoKg} kg) supera el máximo de 80 kg para R41/R42.`);
      }
    } else {
      addAcc('R40', hojasCount * 2);
    }

    addAcc(esPuertaCorr ? 'H55' : 'H54', 2);
    addAcc('C4', round2((hojasCount * 2 * (anchoHojaAprox + altoHoja)) / 1000));
    addAcc(esDvhTip ? 'B29' : 'B60', round2((hojasCount * 2 * (wVidrio + hVidrio)) / 1000));
    addAcc('T1', hojasCount * 8);
    addAcc('T89', 2);
    addAcc('T90', 2);
    addAcc('T93', 2);

    if (raw.conMosquitero) {
      addPerfil(roles.mosquitero, 'Jambas bastidor mosquitero', 2, H - 88, '45-45');
      addPerfil(roles.mosquitero, 'Zócalo y cabezal mosquitero', 2, anchoHojaAprox - 7, '45-45');
      addPerfil(roles.guiaMosquitero, 'Tope / guía mosquitero', 1, H - 88, '90-90');
      addAcc('E73', 4);
      addAcc('R43', 4);
      addAcc('B9', round2((H - 88) / 1000));
    }

    mecanizados.push(
      { perfil: codMarcoUmbral, operacion: 'Desagüe de guías + T130', detalle: 'Calado 5x31 mm en guías y agujero Ø12 mm caja de agua' },
      { perfil: codMarcoJamba, operacion: 'Fijación umbral/dintel', detalle: '2 agujeros Ø5 mm + Ø11 mm según matriz de línea' },
      { perfil: codParLat, operacion: 'Cierre lateral H54/H55', detalle: 'Calado 140x12 mm a 30 mm del borde' },
    );
  }
  // =========================================================================
  // 2. CORREDIZA CORTE A 45°
  // =========================================================================
  else if (['VC45', 'VC45DVH', 'PC45', 'PC45DVH'].includes(tip)) {
    const esPuertaCorr = tip.startsWith('PC45');
    agregarPremarco(true);

    addPerfil(roles.marcoCorr45, 'Jambas de marco 45°', 2, H, '45-45');
    addPerfil(roles.marcoCorr45, 'Umbral y dintel de marco 45°', 2, A, '45-45');
    addAcc('E93', 4);
    addAcc('T130', 2);
    addAcc('T131', 2);

    const codHoja = esDvhTip ? roles.hoja45Dvh : roles.hoja45Simple;
    const codCenRef = roles.paranteTirDvh && esDvhTip ? roles.paranteTirDvh : roles.paranteTirSimple;
    addPerfil(codHoja, 'Parante lateral de hoja 45°', 2, H - 80, '45-45');
    addPerfil(codHoja, 'Zócalo y cabezal de hoja 45°', 4, (A / 2) - 10, '45-45');
    addPerfil(esPuertaCorr ? codCenRef : codHoja, 'Parante central de hoja 45°', 2, H - 80, '45-45');
    addPerfil(roles.cruce45, 'Suplemento / cruce central 45°', 2, H - 80, '90-90');
    addAcc('E97', 8);
    addAcc('H123', 2);
    addAcc('R49', 4);
    addAcc('C14', round2((4 * ((A / 2) + H)) / 1000));
    addAcc('T126', 2);

    const wVid = Math.round((A / 2) - 96);
    const hVid = Math.round(H - 166);
    const pVid = addVidrio('Paño vidrio corrediza 45°', 2, wVid, hVid, 'Taqueado estándar corrediza (pág. 94)');
    pesoHojaEstimadoKg = round2(pVid / 2 + 8);
    mecanizados.push(
      { perfil: roles.marcoCorr45, operacion: 'Desagües umbral 45°', detalle: 'Calados exteriores e interiores en caja de agua' },
      { perfil: codHoja, operacion: 'Escuadra de armado 45°', detalle: 'Punzonado escuadra de armado 45° en vértices' },
    );
  }
  // =========================================================================
  // 3. VENTANA DE ABRIR / OSCILO-BATIENTE / BANDEROLA / VENTILUZ / PROYECTANTE
  // =========================================================================
  else if (['VAR', 'VAC', 'VAR2', 'VAC2', 'VADCR', 'VADCC', 'VADCR2', 'VADCC2', 'VBR', 'VBC', 'VVR', 'VVC', 'VPR', 'VPC'].includes(tip)) {
    const es2H = tip.endsWith('2');
    const esCurvo = tip.includes('AC') || tip === 'VBC' || tip === 'VVC' || tip === 'VPC' || tip.startsWith('VADCC');
    const esDobleContacto = tip.startsWith('VADC') || tip.startsWith('VB') || tip.startsWith('VV');
    const esProyectante = tip.startsWith('VP');
    const esBanderola = tip.startsWith('VB');
    const esVentiluz = tip.startsWith('VV');
    agregarPremarco(false);

    const codMarco = esProyectante ? roles.marcoProy : esDobleContacto ? roles.marcoAbrirDC : roles.marcoAbrirSC;
    let codHoja = roles.hojaAbrirRectaSC;
    if (esProyectante) codHoja = esCurvo ? roles.hojaProyCurva : roles.hojaProyRecta;
    else if (esVentiluz) codHoja = esCurvo ? roles.hojaVentCurva : roles.hojaVentRecta;
    else if (esDobleContacto || esBanderola) codHoja = esCurvo ? roles.hojaAbrirCurvaDC : roles.hojaAbrirRectaDC;
    else codHoja = esCurvo ? roles.hojaAbrirCurvaSC : roles.hojaAbrirRectaSC;

    addPerfil(codMarco, 'Jambas de marco', 2, H, '45-45');
    addPerfil(codMarco, 'Umbral y dintel de marco', 2, A, '45-45');
    addAcc('E69', 4);

    const hojas = es2H ? 2 : 1;
    const descuentoHoja = esProyectante ? 32 : 39;
    const anchoHoja = es2H ? (A / 2) - 23 : A - descuentoHoja;
    const altoHoja = H - descuentoHoja;

    addPerfil(codHoja, 'Jambas de hoja', hojas * 2, altoHoja, '45-45');
    addPerfil(codHoja, 'Zócalo y cabezal de hoja', hojas * 2, anchoHoja, '45-45');
    addAcc(esProyectante ? 'E70' : 'E69', hojas * 4);

    if (es2H) {
      const codEnc = esDobleContacto ? roles.encuentro2H_DC : roles.encuentro2H_SC;
      addPerfil(codEnc, 'Encuentro central 2 hojas', 1, esDobleContacto ? H - 94 : H - 104, '90-90');
      addAcc(esDobleContacto ? 'T98' : 'T97', 2);
      addAcc('H49', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, false, lineaSistema);
    const metrosContra = round2((hojas * 2 * (anchoHoja + altoHoja - 180)) / 1000);
    contravidrio = { codigo: codContra, metrosPorAbertura: metrosContra };
    addPerfil(codContra, 'Contravidrios', hojas * 4, Math.round((anchoHoja + altoHoja) / 2 - 90), '90-90');

    // Vidrio y peso
    const wVid = Math.round(anchoHoja - 94);
    const hVid = Math.round(altoHoja - 94);
    const pVid = addVidrio(
      'Paño vidrio hoja',
      hojas,
      wVid,
      hVid,
      esProyectante ? 'Taqueado perimetral en base y laterales superiores (pág. 94)' : 'Taqueado diagonal desde bisagra inferior hacia esquina superior opuesta (pág. 94)',
    );
    const kgHojaAbrir = buscarPerfilCatalogo(codHoja, lineaSistema)?.pesoKgMetro ?? 0.88;
    pesoHojaEstimadoKg = round2(pVid / hojas + ((2 * (anchoHoja + altoHoja)) / 1000) * kgHojaAbrir);

    // Herrajes y límites
    if (raw.osciloBatiente && !esProyectante && !esBanderola && !esVentiluz) {
      addAcc('H45', 1);
      addAcc('H45/F', 1);
      if (altoHoja > 1200 || altoHoja < 600 || anchoHoja > 800 || anchoHoja < 375 || pesoHojaEstimadoKg > 80) {
        alertas.push('Oscilo-batiente fuera de rango recomendado estándar (600-1200 x 375-800 mm, máx. 80 kg).');
      }
    } else if (esProyectante) {
      addAcc(anchoHoja > 1200 ? 'H36/B' : 'H36/A', 1);
      addAcc('H91', 1);
      if (anchoHoja > 1200) addAcc('H36/E', 1);
    } else if (esBanderola) {
      addAcc('H61', 2);
      addAcc('H14', 1);
      addAcc('H53', 1);
      if (altoHoja > 800 || anchoHoja > 1200) alertas.push('Banderola supera límite máximo estándar (800 alto x 1200 ancho mm).');
    } else if (esVentiluz) {
      addAcc('H61', 2);
      addAcc('H63', 1);
      if (altoHoja > 800 || anchoHoja > 1200) alertas.push('Ventiluz supera límite máximo estándar (800 alto x 1200 ancho mm).');
    } else {
      addAcc('H61', hojas * 2);
      addAcc('H48', 1);
      if (altoHoja > 1200 || anchoHoja > 800 || pesoHojaEstimadoKg > 75) {
        alertas.push(`Hoja de abrir (${Math.round(anchoHoja)}x${Math.round(altoHoja)} mm, ${pesoHojaEstimadoKg} kg) excede recomendación estándar 800x1200 mm / 75 kg.`);
      }
    }

    const perimHojaM = round2((hojas * 2 * (anchoHoja + altoHoja)) / 1000);
    addAcc('B52', perimHojaM);
    addAcc(esDobleContacto ? 'B67' : 'B66', perimHojaM);
    addAcc('B68', round2((hojas * 2 * (wVid + hVid)) / 1000));
    if (esCurvo) addAcc('T96', Math.ceil((metrosContra * 1000) / 150));

    mecanizados.push(
      { perfil: codMarco, operacion: 'Drenaje + Escuadras', detalle: 'Desagüe 5x31 mm y punzonado de escuadras según matriz' },
      { perfil: codHoja, operacion: 'Falleba / Cremona', detalle: 'Calado 86x8 mm + Ø6 mm a 104 mm entre centros' },
    );
  }
  // =========================================================================
  // 4. PAÑO FIJO
  // =========================================================================
  else if (tip === 'PFR' || tip === 'PFC') {
    const esCurvo = tip === 'PFC';
    agregarPremarco(false);
    const codMarco = esCurvo ? roles.marcoPFC : roles.marcoPF;
    addPerfil(codMarco, 'Jambas de marco paño fijo', 2, H, '45-45');
    addPerfil(codMarco, 'Umbral y dintel paño fijo', 2, A, '45-45');
    addAcc('E69', 4);

    if (raw.conTravesano) {
      addPerfil(esCurvo ? roles.travPFC : roles.travPF, 'Travesaño paño fijo', 1, A - 26, '90-90');
      addAcc('E71', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, false, lineaSistema);
    const metrosContra = round2((2 * (A + H)) / 1000);
    contravidrio = { codigo: codContra, metrosPorAbertura: metrosContra };
    addPerfil(codContra, 'Contravidrio paño fijo', 4, Math.round((A + H) / 2 - 45), '90-90');

    const panos = raw.conTravesano ? 2 : 1;
    const hPano = raw.conTravesano ? Math.round((H - 120) / 2) : H - 68;
    addVidrio('Paño fijo', panos, A - 68, hPano, 'Taqueado inferior y laterales (pág. 94)');
    addAcc('B68', round2((2 * (A + H)) / 1000));
    if (esCurvo) addAcc('T96', Math.ceil((metrosContra * 1000) / 150));

    if (!esDvhTip && espesorMm > 8) {
      alertas.push('Paño fijo admite vidrio simple hasta 8 mm.');
    }
    mecanizados.push({ perfil: codMarco, operacion: 'Escuadras marco', detalle: 'Punzonado escuadra paño fijo' });
  }
  // =========================================================================
  // 5. PUERTA DE REBATIR 1 Y 2 HOJAS
  // =========================================================================
  else if (['PRR', 'PRC', 'PRR2', 'PRC2'].includes(tip)) {
    const es2H = tip.endsWith('2');
    const esCurvo = tip.startsWith('PRC');
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil(roles.marcoPuerta, 'Jambas marco puerta', 2, H, '45-90');
    addPerfil(roles.marcoPuerta, 'Dintel marco puerta', 1, A, '45-45');
    addAcc('E69', 2);

    const wCabezal = es2H ? (A / 2) - 23 : A - 39;
    const wZocalo = es2H ? (A / 2) - 175 : A - 192;
    addPerfil(roles.hojaPuerta, 'Jambas de hoja puerta', hojas * 2, H - 24, '45-90');
    addPerfil(roles.hojaPuerta, 'Cabezal de hoja puerta', hojas, wCabezal, '45-45');
    addPerfil(roles.zocaloPuerta, 'Zócalo de hoja puerta', hojas, wZocalo, '90-90');
    addPerfil(roles.travPuerta, 'Travesaño de hoja puerta', hojas, wZocalo, '90-90');
    addAcc('E70', hojas * 2);
    addAcc('T20', hojas * 8);

    if (es2H) {
      addPerfil(roles.encuentroPuerta, 'Encuentro central 2 hojas', 1, H - 52, '90-90');
      addAcc('T98', 2);
      addAcc('H42', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, true, lineaSistema);
    const codContraExt = esCurvo ? roles.contraExtPuertaC : roles.contraExtPuerta;
    contravidrio = { codigo: codContra, metrosPorAbertura: round2((hojas * 4 * (wZocalo + H / 2)) / 1000) };
    addPerfil(codContra, 'Contravidrio interior puerta', hojas * 4, Math.round(wZocalo), '90-90');
    addPerfil(codContraExt, 'Contravidrio exterior puerta', hojas * 4, Math.round(wZocalo), '90-90');

    const wVid = Math.round(wZocalo - 12);
    const hVidSup = Math.round((H - 360) * 0.6);
    const hVidInf = Math.round((H - 360) * 0.4);
    const p1 = addVidrio('Paño superior puerta', hojas, wVid, hVidSup, 'Taqueado diagonal desde bisagra inferior (pág. 94)');
    const p2 = addVidrio('Paño inferior puerta', hojas, wVid, hVidInf, 'Taqueado diagonal desde bisagra inferior (pág. 94)');
    pesoHojaEstimadoKg = round2((p1 + p2) / hojas + 16);

    addAcc('H62', hojas * 3);
    addAcc('H50', 1);
    addAcc('H51', 1);
    addAcc('B52', round2((hojas * (2 * H + wCabezal)) / 1000));
    addAcc('B67', round2((hojas * (2 * H + wCabezal)) / 1000));
    addAcc('T99', 2);
    addAcc('T100', hojas * 8);

    if (H > 2100 || (es2H ? A / 2 : A) > 1000 || pesoHojaEstimadoKg > 85) {
      alertas.push('Puerta supera límite máximo con 3 bisagras H62 (2100 alto x 1000 ancho mm / 85 kg por hoja).');
    }
    mecanizados.push(
      { perfil: roles.hojaPuerta, operacion: 'Cerradura H51', detalle: 'Caja 47 mm + Ø13/Ø7 para zócalo y travesaño' },
      { perfil: roles.marcoPuerta, operacion: 'Bisagras H62', detalle: '3 bisagras de 3 piezas por hoja' },
    );
  }
  // =========================================================================
  // 6. PUERTA VAIVÉN
  // =========================================================================
  else if (['PVVR', 'PVVC', 'PVV2'].includes(tip)) {
    const es2H = tip === 'PVV2';
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil(roles.marcoVaiven, 'Jambas marco vaivén', 2, H, '45-90');
    addPerfil(roles.marcoVaiven, 'Dintel marco vaivén', 1, A, '45-45');
    addPerfil(roles.hojaVaiven, 'Jambas hoja vaivén', hojas * 2, H - 65, '45-45');
    addPerfil(roles.hojaVaiven, 'Zócalo y cabezal hoja vaivén', hojas * 2, es2H ? (A / 2) - 65 : A - 114, '45-45');
    addPerfil(roles.travVaiven, 'Travesaño puerta vaivén', hojas, es2H ? (A / 2) - 199 : A - 248, '90-90');
    addPerfil(roles.tapaVaiven, 'Tapa marco y hoja vaivén', 4, H - 40, '45-45');
    addAcc('E69', hojas * 4);
    addAcc('H75', hojas);
    addAcc('H76', hojas);
    addAcc('H74', 1);
    const pVid = addVidrio('Paño puerta vaivén', hojas, (es2H ? A / 2 : A) - 210, H - 280, 'Taqueado perimetral');
    pesoHojaEstimadoKg = round2(pVid / hojas + 18);
  }
  // =========================================================================
  // 7. POSTIGÓN DE REBATIR
  // =========================================================================
  else if (tip === 'POR1' || tip === 'POR2') {
    const es2H = tip === 'POR2';
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil(roles.marcoAbrirDC, 'Jambas de marco postigón', 2, H, '45-45');
    addPerfil(roles.marcoAbrirDC, 'Umbral y dintel de marco postigón', 2, A, '45-45');
    addPerfil(roles.hojaPostigon, 'Jambas de hoja postigón', hojas * 2, H - 39, '45-45');
    addPerfil(roles.hojaPostigon, 'Zócalo y cabezal hoja postigón', hojas * 2, es2H ? (A / 2) - 23 : A - 39, '45-45');
    if (es2H) addPerfil(roles.encuentro2H_DC, 'Encuentro central postigón 2 hojas', 1, H - 94, '90-90');

    // Tablillas paso = 55 mm
    const cantTablillasPorHoja = Math.max(4, Math.floor((H - 180) / 55));
    const anchoTablilla = es2H ? (A / 2) - 153 : A - 170;
    addPerfil(roles.tablillaPostigon, 'Tablilla regulable postigón (paso 55 mm)', cantTablillasPorHoja * hojas, anchoTablilla, '90-90');
    addPerfil(roles.compPostigon, 'Soporte compensadores', hojas * 2, es2H ? (A / 2) - 132 : A - 148, '90-90');
    addAcc('H61', hojas * 2);
    addAcc('H67', 1);
    addAcc('H68', hojas);
    addAcc('B73', round2((cantTablillasPorHoja * hojas * anchoTablilla) / 1000));
    pesoHojaEstimadoKg = round2((cantTablillasPorHoja * anchoTablilla * 0.518) / 1000 + 8);
  }
  // =========================================================================
  // 8. VENTANA GUILLOTINA
  // =========================================================================
  else {
    agregarPremarco(true);
    addPerfil(roles.jambaGuillotina, 'Jambas marco guillotina', 2, H - 42, '90-90');
    addPerfil(roles.umbralGuillotina, 'Umbral marco guillotina', 1, A, '90-90');
    addPerfil(roles.dintelGuillotina, 'Dintel marco guillotina', 1, A, '90-90');
    addPerfil(roles.paranteGuillotina, 'Parantes laterales hojas guillotina', 4, (H / 2) - 8, '45-45');
    addPerfil(roles.centralExtGuillotina, 'Parante central externo', 1, A - 111, '45-45');
    addPerfil(roles.centralIntGuillotina, 'Parante central interno', 1, A - 91, '45-45');
    addPerfil(roles.zocaloGuillotina, 'Cabezal de hoja superior', 1, A - 111, '45-45');
    addPerfil(roles.zocaloGuillotina, 'Zócalo de hoja inferior', 1, A - 91, '45-45');
    const codContra = seleccionarContravidrio(esDvhTip, false, false, lineaSistema);
    contravidrio = { codigo: codContra, metrosPorAbertura: round2((2 * (A + H)) / 1000) };
    const pVid = addVidrio('Paño hoja guillotina', 2, A - 140, (H / 2) - 80, 'Taqueado perimetral guillotina');
    pesoHojaEstimadoKg = round2(pVid / 2 + 5);
    if (A > 1200 || H / 2 > 800) {
      alertas.push('Guillotina excede recomendación estándar (1200 ancho x 800 alto por hoja).');
    }
    mecanizados.push({
      perfil: `${roles.jambaGuillotina}/${roles.umbralGuillotina}/${roles.dintelGuillotina}`,
      operacion: 'Mecanizado pivotes y balanceadores',
      detalle: 'Mecanizados estándar de guillotina',
    });
  }

  if (lineaSistema === 'PVC_PRIME' || lineaSistema === 'PVC_ECOLIFE') {
    const codAcero = lineaSistema === 'PVC_PRIME' ? '92009' : '92028';
    addPerfil(codAcero, 'Refuerzo interior acero galvanizado PVC (marco/hojas)', 4, Math.max(A, H) - 140, '90-90');
    refuerzosAplicados.push(`Refuerzo interior de acero galvanizado (${codAcero}) incluido automáticamente para carpintería PVC (barra 5800 mm).`);
  }
  const pesoAluminioPorUnidadKg = round2(perfiles.reduce((acc, p) => acc + p.pesoTotalKg, 0));
  const pesoVidrioPorUnidadKg = round2(vidrios.reduce((acc, v) => acc + v.pesoTotalKg, 0));
  const pesoTotalObraKg = round2((pesoAluminioPorUnidadKg + pesoVidrioPorUnidadKg) * qty);

  const accesorios: AccesorioRequerido[] = Array.from(accMap.entries()).map(([codigo, cant]) => {
    const info = ACCESORIOS_MAP.get(codigo);
    return {
      codigo,
      descripcion: info ? info.descripcion : `Accesorio ${codigo}`,
      cantidad: cant,
      unidad: info ? info.unidad : 'unidad',
    };
  });

  return {
    tipologia: tip,
    lineaSistema,
    extrusora: roles.extrusora,
    largoBarraMm: roles.largoBarraMm,
    anchoMm: A,
    altoMm: H,
    cantidad: qty,
    colorAluminio,
    perfiles,
    accesorios,
    vidrios,
    contravidrio,
    mecanizados,
    validaciones: {
      valido: alertas.length === 0,
      alertas,
      refuerzosAplicados,
    },
    resumenPeso: {
      pesoAluminioPorUnidadKg,
      pesoVidrioPorUnidadKg,
      pesoHojaEstimadoKg,
      pesoTotalObraKg,
    },
  };
}
