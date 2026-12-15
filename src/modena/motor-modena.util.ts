import { ACCESORIOS_MAP, PERFILES_MAP } from './modena.catalogo';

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

function pesoDePerfil(codigo: string, medidaMm: number, cantidad: number): { unit: number; total: number; desc: string } {
  const p = PERFILES_MAP.get(codigo);
  const kgM = p ? p.pesoKgMetro : 0.7;
  const unit = round2((medidaMm / 1000) * kgM);
  return {
    unit,
    total: round2(unit * cantidad),
    desc: p ? p.descripcion : `Perfil ${codigo}`,
  };
}

/** Selecciona contravidrio oficial según Modena.pdf págs. 26-27 (simple=11mm, DVH=25mm). */
export function seleccionarContravidrio(esDvh: boolean, esCurvo: boolean, esPuertaRebatir: boolean): string {
  if (esPuertaRebatir) {
    if (esCurvo) return esDvh ? '6231' : '6230';
    return esDvh ? '6225' : '6212';
  }
  if (esCurvo) return esDvh ? '6232' : '6257';
  return esDvh ? '6225' : '6212';
}

export function calcularDespieceModena(raw: CalculoAberturaInput): DespieceAberturaResult {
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

  const addPerfil = (codigo: string, posicion: string, cantidad: number, medidaMm: number, corte: TipoCorte) => {
    const m = Math.max(10, Math.round(medidaMm));
    const { unit, total, desc } = pesoDePerfil(codigo, m, cantidad);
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
      const codPre = es3GuiasOCorte45 ? '6901' : '6205';
      addPerfil(codPre, 'Jambas premarco', 2, esPuerta ? H + 18 : H + 36, esPuerta ? '45-90' : '45-45');
      addPerfil(codPre, esPuerta ? 'Dintel premarco' : 'Umbral y dintel premarco', esPuerta ? 1 : 2, A + 36, '45-45');
      addAcc('E68', esPuerta ? 2 : 4);
      addAcc('B69', round2((2 * (A + H)) / 1000));
      addAcc('S9', Math.max(4, Math.ceil((2 * (A + H)) / 500)));
      addAcc('T88', Math.max(4, Math.ceil((2 * (A + H)) / 600)));
      mecanizados.push({ perfil: 'Marco', operacion: 'Agujeros T88', detalle: 'Ø16 mm interior / Ø5 mm exterior' });
    }
    if (raw.conTapapremarco) {
      const codTapa = es3GuiasOCorte45 ? '4148' : '6206';
      addPerfil(codTapa, 'Jambas tapa premarco', 2, esPuerta ? H + 27 : H + 53, esPuerta ? '45-90' : '45-45');
      addPerfil(codTapa, esPuerta ? 'Dintel tapa premarco' : 'Umbral y dintel tapa premarco', esPuerta ? 1 : 2, A + 53, '45-45');
      addAcc('B57', round2((2 * (A + H)) / 1000));
      addAcc('T87', Math.max(6, Math.ceil((2 * (A + H)) / 350)));
    }
  };

  // =========================================================================
  // 1. VENTANAS Y PUERTAS CORREDIZAS 2 Y 3 HOJAS (Modena.pdf pág. 35, 92-93)
  // =========================================================================
  if (['VC', 'VCDVH', 'PC', 'PCDVH', 'VC3H', 'VC3HDVH', 'PC3H', 'PC3HDVH'].includes(tip)) {
    const es3H = tip.includes('3H');
    const esPuertaCorr = tip.startsWith('PC');
    const hojasCount = es3H ? 3 : 2;
    agregarPremarco(es3H);

    // Marco
    if (es3H) {
      addPerfil('6241', 'Jambas de marco 3 guías', 2, H, '90-90');
      addPerfil('6240', 'Umbral y dintel marco 3 guías', 2, A - 42, '90-90');
      addAcc('T101', 2);
    } else {
      addPerfil('6201', 'Jambas de marco', 2, H, '90-90');
      addPerfil('6200', 'Umbral y dintel marco', 2, A - 42, '90-90');
      addAcc('T92', 2);
    }
    addAcc('T130', 2);
    addAcc('T131', 2);

    const anchoHojaAprox = es3H ? A / 3 : A / 2;
    const altoHoja = H - 79;

    // Regla automática de ingeniería (pág. 92): zócalo alto 6209/6252 si hoja > 800x1600 o puerta
    const requiereZocaloAlto = esPuertaCorr || (anchoHojaAprox > 800 && H > 1600);
    const requiereCabezalAlto = anchoHojaAprox > 1000 && H > 2000;
    if (requiereZocaloAlto && !esPuertaCorr) {
      refuerzosAplicados.push('Zócalo alto (6209/6252) aplicado automáticamente por dimensiones de hoja > 800x1600 mm (pág. 92).');
    }
    if (requiereCabezalAlto) {
      refuerzosAplicados.push('Cabezal alto (6209/6252) aplicado automáticamente por hoja > 1000x2000 mm (pág. 92).');
    }

    const codParLat = esDvhTip ? '6248' : '6203';
    const codParCen = esDvhTip ? '6250' : '6207';
    const codParTir = esDvhTip ? '6251' : '6208';
    const codZocBajo = esDvhTip ? '6249' : '6204';
    const codZocAlto = esDvhTip ? '6252' : '6209';
    const codTrav = esDvhTip ? '6253' : '6239';

    // Parantes laterales y centrales (pág. 93: 6208/6251 si H > 1600 o viento >= 120)
    const usarParanteReforzado = esPuertaCorr || H > 1650 || presionViento >= 120;
    if (usarParanteReforzado && !esPuertaCorr) {
      refuerzosAplicados.push(`Parante central reforzado con tirador (${codParTir}) por altura (${H} mm) / presión de viento (${presionViento} kg/m²).`);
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
      addPerfil(requiereCabezalAlto ? codZocAlto : codZocBajo, 'Cabezal de hojas', 2, (A / 2) - 24, '90-90');
      addPerfil(requiereZocaloAlto ? codZocAlto : codZocBajo, 'Zócalo de hojas', 2, (A / 2) - 24, '90-90');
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
    const pesoAluHoja = round2(
      ((altoHoja / 1000) * ((PERFILES_MAP.get(codParLat)?.pesoKgMetro ?? 0.65) + (PERFILES_MAP.get(codParCen)?.pesoKgMetro ?? 0.61)) +
        ((anchoHojaAprox / 1000) * 2 * (PERFILES_MAP.get(codZocBajo)?.pesoKgMetro ?? 0.72))),
    );
    pesoHojaEstimadoKg = round2(pesoAluHoja + pesoVidriosTotal / hojasCount);

    // Selección automática de ruedas según peso (pág. 93: <=50kg R40, >50kg R42)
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
      addPerfil('6255', 'Jambas bastidor mosquitero', 2, H - 88, '45-45');
      addPerfil('6255', 'Zócalo y cabezal mosquitero', 2, anchoHojaAprox - 7, '45-45');
      addPerfil('6228', 'Tope mosquitero', 1, H - 88, '90-90');
      addAcc('E73', 4);
      addAcc('R43', 4);
      addAcc('B9', round2((H - 88) / 1000));
    }

    mecanizados.push(
      { perfil: '6200 / 6240', operacion: 'Desagüe de guías + T130', detalle: 'Calado 5x31 mm en guías y agujero Ø12 mm caja de agua (pág. 39)' },
      { perfil: '6201 / 6241', operacion: 'Fijación umbral/dintel', detalle: '2 agujeros Ø5 mm + Ø11 mm a 20/22/26 mm (pág. 39)' },
      { perfil: codParLat, operacion: 'Cierre lateral H54/H55', detalle: 'Calado 140x12 mm a 30 mm del borde (pág. 40)' },
    );
  }
  // =========================================================================
  // 2. CORREDIZA CORTE A 45° (Modena.pdf pág. 87)
  // =========================================================================
  else if (['VC45', 'VC45DVH', 'PC45', 'PC45DVH'].includes(tip)) {
    const esPuertaCorr = tip.startsWith('PC45');
    agregarPremarco(true);

    addPerfil('6906', 'Jambas de marco 45°', 2, H, '45-45');
    addPerfil('6906', 'Umbral y dintel de marco 45°', 2, A, '45-45');
    addAcc('E93', 4);
    addAcc('T130', 2);
    addAcc('T131', 2);

    const codHoja = esDvhTip ? '6909' : '6908';
    const codCenRef = esDvhTip ? '6911' : '6910';
    addPerfil(codHoja, 'Parante lateral de hoja 45°', 2, H - 80, '45-45');
    addPerfil(codHoja, 'Zócalo y cabezal de hoja 45°', 4, (A / 2) - 10, '45-45');
    addPerfil(esPuertaCorr ? codCenRef : codHoja, 'Parante central de hoja 45°', 2, H - 80, '45-45');
    addPerfil('6907', 'Suplemento parante central 45°', 2, H - 80, '90-90');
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
      { perfil: '6906', operacion: 'Desagües umbral 45°', detalle: 'Calados exteriores e interiores en caja de agua (pág. 90)' },
      { perfil: codHoja, operacion: 'Escuadra E97', detalle: 'Punzonado escuadra de armado 45° (pág. 90)' },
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

    const codMarco = esProyectante ? '6259' : esDobleContacto ? '6216' : '6210';
    let codHoja = '6211';
    if (esProyectante) codHoja = esCurvo ? '6260' : '6258';
    else if (esVentiluz) codHoja = esCurvo ? '6236' : '6227';
    else if (esDobleContacto || esBanderola) codHoja = esCurvo ? '6235' : '6215';
    else codHoja = esCurvo ? '6234' : '6211';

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
      const codEnc = esDobleContacto ? '6224' : '6223';
      addPerfil(codEnc, 'Encuentro central 2 hojas', 1, esDobleContacto ? H - 94 : H - 104, '90-90');
      addAcc(esDobleContacto ? 'T98' : 'T97', 2);
      addAcc('H49', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, false);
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
    pesoHojaEstimadoKg = round2(pVid / hojas + ((2 * (anchoHoja + altoHoja)) / 1000) * 0.88);

    // Herrajes y límites de catálogo (pág. 91)
    if (raw.osciloBatiente && !esProyectante && !esBanderola && !esVentiluz) {
      addAcc('H45', 1);
      addAcc('H45/F', 1);
      if (altoHoja > 1200 || altoHoja < 600 || anchoHoja > 800 || anchoHoja < 375 || pesoHojaEstimadoKg > 80) {
        alertas.push('Oscilo-batiente fuera de rango recomendado Aluar (600-1200 x 375-800 mm, máx. 80 kg).');
      }
    } else if (esProyectante) {
      addAcc(anchoHoja > 1200 ? 'H36/B' : 'H36/A', 1);
      addAcc('H91', 1);
      if (anchoHoja > 1200) addAcc('H36/E', 1);
    } else if (esBanderola) {
      addAcc('H61', 2);
      addAcc('H14', 1);
      addAcc('H53', 1);
      if (altoHoja > 800 || anchoHoja > 1200) alertas.push('Banderola supera límite máximo Aluar (800 alto x 1200 ancho mm).');
    } else if (esVentiluz) {
      addAcc('H61', 2);
      addAcc('H63', 1);
      if (altoHoja > 800 || anchoHoja > 1200) alertas.push('Ventiluz supera límite máximo Aluar (800 alto x 1200 ancho mm).');
    } else {
      addAcc('H61', hojas * 2);
      addAcc('H48', 1);
      if (altoHoja > 1200 || anchoHoja > 800 || pesoHojaEstimadoKg > 75) {
        alertas.push(`Hoja de abrir (${Math.round(anchoHoja)}x${Math.round(altoHoja)} mm, ${pesoHojaEstimadoKg} kg) excede recomendación estándar 800x1200 mm / 75 kg (pág. 91).`);
      }
    }

    const perimHojaM = round2((hojas * 2 * (anchoHoja + altoHoja)) / 1000);
    addAcc('B52', perimHojaM);
    addAcc(esDobleContacto ? 'B67' : 'B66', perimHojaM);
    addAcc('B68', round2((hojas * 2 * (wVid + hVid)) / 1000));
    if (esCurvo) addAcc('T96', Math.ceil((metrosContra * 1000) / 150));

    mecanizados.push(
      { perfil: codMarco, operacion: 'Drenaje + Escuadras', detalle: 'Desagüe 5x31 mm y punzonado Ø8/Ø13 a 21/41 mm (pág. 44)' },
      { perfil: codHoja, operacion: 'Falleba H48', detalle: 'Calado 86x8 mm + Ø6 mm a 104 mm entre centros (pág. 44)' },
    );
  }
  // =========================================================================
  // 4. PAÑO FIJO (Modena.pdf pág. 53)
  // =========================================================================
  else if (tip === 'PFR' || tip === 'PFC') {
    const esCurvo = tip === 'PFC';
    agregarPremarco(false);
    const codMarco = esCurvo ? '6229' : '6216';
    addPerfil(codMarco, 'Jambas de marco paño fijo', 2, H, '45-45');
    addPerfil(codMarco, 'Umbral y dintel paño fijo', 2, A, '45-45');
    addAcc('E69', 4);

    if (raw.conTravesano) {
      addPerfil(esCurvo ? '6264' : '6221', 'Travesaño paño fijo', 1, A - 26, '90-90');
      addAcc('E71', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, false);
    const metrosContra = round2((2 * (A + H)) / 1000);
    contravidrio = { codigo: codContra, metrosPorAbertura: metrosContra };
    addPerfil(codContra, 'Contravidrio paño fijo', 4, Math.round((A + H) / 2 - 45), '90-90');

    const panos = raw.conTravesano ? 2 : 1;
    const hPano = raw.conTravesano ? Math.round((H - 120) / 2) : H - 68;
    addVidrio('Paño fijo', panos, A - 68, hPano, 'Taqueado inferior y laterales (pág. 94)');
    addAcc('B68', round2((2 * (A + H)) / 1000));
    if (esCurvo) addAcc('T96', Math.ceil((metrosContra * 1000) / 150));

    if (!esDvhTip && espesorMm > 8) {
      alertas.push('Paño fijo admite vidrio simple hasta 8 mm (pág. 92).');
    }
    mecanizados.push({ perfil: codMarco, operacion: 'Escuadras marco', detalle: 'Punzonado Ø8/Ø13 a 21/41 mm (pág. 56)' });
  }
  // =========================================================================
  // 5. PUERTA DE REBATIR 1 Y 2 HOJAS (Modena.pdf pág. 61)
  // =========================================================================
  else if (['PRR', 'PRC', 'PRR2', 'PRC2'].includes(tip)) {
    const es2H = tip.endsWith('2');
    const esCurvo = tip.startsWith('PRC');
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil('6216', 'Jambas marco puerta', 2, H, '45-90');
    addPerfil('6216', 'Dintel marco puerta', 1, A, '45-45');
    addAcc('E69', 2);

    const wCabezal = es2H ? (A / 2) - 23 : A - 39;
    const wZocalo = es2H ? (A / 2) - 175 : A - 192;
    addPerfil('6214', 'Jambas de hoja puerta', hojas * 2, H - 24, '45-90');
    addPerfil('6214', 'Cabezal de hoja puerta', hojas, wCabezal, '45-45');
    addPerfil('6219', 'Zócalo de hoja puerta', hojas, wZocalo, '90-90');
    addPerfil('6218', 'Travesaño de hoja puerta', hojas, wZocalo, '90-90');
    addAcc('E70', hojas * 2);
    addAcc('T20', hojas * 8);

    if (es2H) {
      addPerfil('6224', 'Encuentro central 2 hojas', 1, H - 52, '90-90');
      addAcc('T98', 2);
      addAcc('H42', 2);
    }

    const codContra = seleccionarContravidrio(esDvhTip, esCurvo, true);
    const codContraExt = esCurvo ? '6237' : '6220';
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
      alertas.push(`Puerta supera límite máximo Aluar con 3 bisagras H62 (2100 alto x 1000 ancho mm / 85 kg por hoja, pág. 91).`);
    }
    mecanizados.push(
      { perfil: '6214', operacion: 'Cerradura H51', detalle: 'Caja 47 mm + Ø13/Ø7 para zócalo y travesaño (pág. 64)' },
      { perfil: '6216', operacion: 'Bisagras H62', detalle: '3 bisagras de 3 piezas Giesse Bridge / Savio Morsa 3' },
    );
  }
  // =========================================================================
  // 6. PUERTA VAIVÉN (Modena.pdf pág. 65)
  // =========================================================================
  else if (['PVVR', 'PVVC', 'PVV2'].includes(tip)) {
    const es2H = tip === 'PVV2';
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil('6271', 'Jambas marco vaivén', 2, H, '45-90');
    addPerfil('6271', 'Dintel marco vaivén', 1, A, '45-45');
    addPerfil('6272', 'Jambas hoja vaivén', hojas * 2, H - 65, '45-45');
    addPerfil('6272', 'Zócalo y cabezal hoja vaivén', hojas * 2, es2H ? (A / 2) - 65 : A - 114, '45-45');
    addPerfil('6274', 'Travesaño puerta vaivén', hojas, es2H ? (A / 2) - 199 : A - 248, '90-90');
    addPerfil('6273', 'Tapa marco y hoja vaivén', 4, H - 40, '45-45');
    addAcc('E69', hojas * 4);
    addAcc('H75', hojas);
    addAcc('H76', hojas);
    addAcc('H74', 1);
    const pVid = addVidrio('Paño puerta vaivén', hojas, (es2H ? A / 2 : A) - 210, H - 280, 'Taqueado perimetral');
    pesoHojaEstimadoKg = round2(pVid / hojas + 18);
  }
  // =========================================================================
  // 7. POSTIGÓN DE REBATIR (Modena.pdf pág. 77-78, paso tablilla = 55 mm)
  // =========================================================================
  else if (tip === 'POR1' || tip === 'POR2') {
    const es2H = tip === 'POR2';
    const hojas = es2H ? 2 : 1;
    agregarPremarco(false);

    addPerfil('6216', 'Jambas de marco postigón', 2, H, '45-45');
    addPerfil('6216', 'Umbral y dintel de marco postigón', 2, A, '45-45');
    addPerfil('6275', 'Jambas de hoja postigón', hojas * 2, H - 39, '45-45');
    addPerfil('6275', 'Zócalo y cabezal hoja postigón', hojas * 2, es2H ? (A / 2) - 23 : A - 39, '45-45');
    if (es2H) addPerfil('6224', 'Encuentro central postigón 2 hojas', 1, H - 94, '90-90');

    // Tablillas 6277: paso = 55 mm (pág. 78)
    const cantTablillasPorHoja = Math.max(4, Math.floor((H - 180) / 55));
    const anchoTablilla = es2H ? (A / 2) - 153 : A - 170;
    addPerfil('6277', 'Tablilla regulable postigón (paso 55 mm)', cantTablillasPorHoja * hojas, anchoTablilla, '90-90');
    addPerfil('6280', 'Soporte compensadores', hojas * 2, es2H ? (A / 2) - 132 : A - 148, '90-90');
    addAcc('H61', hojas * 2);
    addAcc('H67', 1);
    addAcc('H68', hojas);
    addAcc('B73', round2((cantTablillasPorHoja * hojas * anchoTablilla) / 1000));
    pesoHojaEstimadoKg = round2((cantTablillasPorHoja * anchoTablilla * 0.518) / 1000 + 8);
  }
  // =========================================================================
  // 8. VENTANA GUILLOTINA (Modena.pdf pág. 81)
  // =========================================================================
  else {
    agregarPremarco(true);
    addPerfil('6296', 'Jambas marco guillotina', 2, H - 42, '90-90');
    addPerfil('6297', 'Umbral marco guillotina', 1, A, '90-90');
    addPerfil('6298', 'Dintel marco guillotina', 1, A, '90-90');
    addPerfil('6900', 'Parantes laterales hojas guillotina', 4, (H / 2) - 8, '45-45');
    addPerfil('6293', 'Parante central externo', 1, A - 111, '45-45');
    addPerfil('6294', 'Parante central interno', 1, A - 91, '45-45');
    addPerfil('6295', 'Cabezal de hoja superior', 1, A - 111, '45-45');
    addPerfil('6295', 'Zócalo de hoja inferior', 1, A - 91, '45-45');
    const codContra = seleccionarContravidrio(esDvhTip, false, false);
    contravidrio = { codigo: codContra, metrosPorAbertura: round2((2 * (A + H)) / 1000) };
    const pVid = addVidrio('Paño hoja guillotina', 2, A - 140, (H / 2) - 80, 'Taqueado perimetral guillotina');
    pesoHojaEstimadoKg = round2(pVid / 2 + 5);
    if (A > 1200 || H / 2 > 800) {
      alertas.push('Guillotina excede recomendación estándar Aluar (1200 ancho x 800 alto por hoja, pág. 91).');
    }
    mecanizados.push({ perfil: '6296/6297/6298', operacion: 'Mecanizado pivotes y balanceadores', detalle: 'Detalles 1-11 págs. 85-86' });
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
