import { calcularDespieceModena, type CalculoAberturaInput, type TipologiaModena } from './motor-modena.util';
import { calcularIngenieriaLogikal, LINEAS_SISTEMA, type LineaSistemaAluminio } from './ingenieria-logikal.util';
import { buscarPerfilCatalogo, normalizarLineaSistema } from './catalogos-extrusoras';

export type DisposicionCompuesta = 'HORIZONTAL' | 'VERTICAL';
export type CodigoAcopleCompuesto = '6213' | '6261' | '6262' | '6265';
export type PackComercialId = 'SOLO_FABRICA' | 'ENVIO_OBRA' | 'LLAVE_EN_MANO';

export interface ModuloCompuestoInput {
  tipologia: TipologiaModena;
  anchoMm: number;
  altoMm: number;
  conTravesano?: boolean;
  osciloBatiente?: boolean;
  manoApertura?: string;
}

export interface EficienciaAberturaResult {
  uw: number;
  ug: number;
  uf: number;
  etiquetaEnergetica: 'A+' | 'A' | 'B' | 'C' | 'D';
  aislacionAcusticaDb: number;
  hermeticidadScore: number;
  ahorroClimatizacionPct: number;
  cumpleEstatica: boolean;
  flechaEstimadaMm: number;
  flechaMaxMm: number;
  interpretacion: string;
}

export interface EvaluacionVolumenResult {
  unidades: number;
  subtotalAberturasArs: number;
  nivelNombre: string;
  descuentoPorcentaje: number;
  descuentoMontoArs: number;
  subtotalConDescuentoArs: number;
  medicionBonificadaPct: number;
  fleteBonificado: boolean;
  packId: PackComercialId;
  packNombre: string;
  costoMedicionArs: number;
  costoFleteArs: number;
  costoColocacionArs: number;
  costoRetiroUsadaArs: number;
  costoServiciosArs: number;
  totalIntegralArs: number;
  proximoObjetivo: string | null;
}

const ESPESOR_ACOPLE_MM: Record<CodigoAcopleCompuesto, number> = {
  '6213': 8,
  '6261': 40,
  '6262': 55,
  '6265': 55,
};

function dbBaseVidrio(tipoVidrio: string, composicion?: string): number {
  const comp = (composicion || '').toLowerCase();
  if (tipoVidrio === 'TABLILLA' || comp.includes('tablilla')) return 24;
  if (tipoVidrio === 'DVH') {
    if (comp.includes('3+3') || comp.includes('laminado')) return 39;
    if (comp.includes('5+9+5')) return 36;
    return 34;
  }
  if (comp.includes('3+3') || comp.includes('laminado')) return 34;
  if (comp.includes('6mm')) return 30;
  if (comp.includes('5mm')) return 29;
  return 27;
}

export function evaluarEficienciaTermicaAcustica(input: {
  tipologia: TipologiaModena;
  anchoMm: number;
  altoMm: number;
  tipoVidrio?: 'SIMPLE' | 'DVH' | 'TABLILLA';
  composicionVidrio?: string;
  lineaSistema?: string;
  lowE?: boolean;
  persianaCajon?: boolean;
  osciloBatiente?: boolean;
  alturaEdificioM?: number;
}): EficienciaAberturaResult {
  const lineaKey: LineaSistemaAluminio = normalizarLineaSistema(input.lineaSistema);
  const tipoVidrio = input.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : input.tipoVidrio === 'TABLILLA' ? 'TABLILLA' : 'DVH';

  const ing = calcularIngenieriaLogikal({
    tipologia: input.tipologia,
    anchoMm: input.anchoMm,
    altoMm: input.altoMm,
    tipoVidrio: tipoVidrio === 'TABLILLA' ? 'SIMPLE' : tipoVidrio,
    lineaSistema: lineaKey,
    lowE: Boolean(input.lowE),
    alturaEdificioM: input.alturaEdificioM ?? 6,
  });

  const tip = String(input.tipologia || '').toUpperCase();
  const esCorrediza = tip.startsWith('VC') || tip.startsWith('PC');
  const esFijo = tip.startsWith('PF');

  let ajusteUw = 0;
  if (input.persianaCajon) ajusteUw -= 0.12;
  if (esFijo) ajusteUw -= 0.15;
  else if (!esCorrediza) ajusteUw -= 0.08;

  const uw = Math.max(1.3, Math.round((ing.termica.uw + ajusteUw) * 100) / 100);
  const etiquetaEnergetica: EficienciaAberturaResult['etiquetaEnergetica'] =
    uw <= 1.85 ? 'A+' : uw <= 2.25 ? 'A' : uw <= 3.0 ? 'B' : uw <= 4.0 ? 'C' : 'D';

  const baseDb = dbBaseVidrio(tipoVidrio, input.composicionVidrio);
  const esAltaPrestacion = ['MODENA_RPT', 'A30_NEW', 'A40', 'PVC_PRIME', 'PVC_ECOLIFE', 'HYDRO_HA62', 'ALCEMAR_MEDITERRANEA', 'FEXA_PATAGONIA'].includes(lineaKey);
  const ajusteLineaDb = lineaKey === 'PVC_ECOLIFE' || lineaKey === 'A40' ? 3 : esAltaPrestacion ? 2 : lineaKey === 'HERRERO' ? -2 : 0;
  const ajusteSistemaDb = esFijo ? 3 : esCorrediza ? -1 : input.osciloBatiente ? 2 : 1;
  const ajustePersianaDb = input.persianaCajon ? 1 : 0;
  const aislacionAcusticaDb = Math.max(22, Math.min(44, baseDb + ajusteLineaDb + ajusteSistemaDb + ajustePersianaDb));

  const mapaHermeticidad: Record<LineaSistemaAluminio, number> = {
    PVC_ECOLIFE: 96,
    A40: 95,
    PVC_PRIME: 94,
    A30_NEW: 92,
    HYDRO_HA62: 91,
    MODENA_RPT: 90,
    ALCEMAR_MEDITERRANEA: 89,
    FEXA_PATAGONIA: 88,
    HYDRO_ROTONDA_640: 82,
    MODENA: 80,
    HERRERO: 62,
  };
  let hermeticidad = mapaHermeticidad[lineaKey] ?? 80;
  if (esFijo) hermeticidad += 6;
  else if (!esCorrediza) hermeticidad += 4;
  else hermeticidad -= 4;
  if (tipoVidrio === 'DVH') hermeticidad += 4;
  if (input.osciloBatiente) hermeticidad += 3;
  const hermeticidadScore = Math.max(45, Math.min(99, hermeticidad));

  const ahorroClimatizacionPct = Math.max(0, Math.min(75, Math.round(((5.7 - uw) / 5.7) * 100)));

  return {
    uw,
    ug: ing.termica.ug,
    uf: ing.termica.uf,
    etiquetaEnergetica,
    aislacionAcusticaDb,
    hermeticidadScore,
    ahorroClimatizacionPct,
    cumpleEstatica: ing.estatica.cumple,
    flechaEstimadaMm: ing.estatica.flechaEstimadaMm,
    flechaMaxMm: ing.estatica.flechaMaxMm,
    interpretacion:
      etiquetaEnergetica === 'A+' || etiquetaEnergetica === 'A'
        ? 'Aislación térmica de alta eficiencia: reduce pérdidas de climatización y condensación.'
        : etiquetaEnergetica === 'B'
          ? 'Buen equilibrio costo-confort con DVH y sellado perimetral.'
          : 'Estándar básico; sugerimos DVH + Low-E o RPT para ambientes climatizados.',
  };
}

export function combinarEficienciaModulos(modulos: Array<{ eficiencia: EficienciaAberturaResult; areaM2: number }>): EficienciaAberturaResult {
  if (!modulos.length) {
    return evaluarEficienciaTermicaAcustica({ tipologia: 'VCDVH', anchoMm: 1500, altoMm: 1100, tipoVidrio: 'DVH' });
  }
  const areaTotal = Math.max(0.1, modulos.reduce((s, m) => s + Math.max(0.1, m.areaM2), 0));
  const uw = Math.round((modulos.reduce((s, m) => s + m.eficiencia.uw * Math.max(0.1, m.areaM2), 0) / areaTotal) * 100) / 100;
  const aislacionAcusticaDb = Math.round(modulos.reduce((s, m) => s + m.eficiencia.aislacionAcusticaDb * Math.max(0.1, m.areaM2), 0) / areaTotal);
  const hermeticidadScore = Math.round(modulos.reduce((s, m) => s + m.eficiencia.hermeticidadScore * Math.max(0.1, m.areaM2), 0) / areaTotal);
  const etiquetaEnergetica: EficienciaAberturaResult['etiquetaEnergetica'] =
    uw <= 1.85 ? 'A+' : uw <= 2.25 ? 'A' : uw <= 3.0 ? 'B' : uw <= 4.0 ? 'C' : 'D';
  const ahorroClimatizacionPct = Math.max(0, Math.min(75, Math.round(((5.7 - uw) / 5.7) * 100)));

  return {
    uw,
    ug: modulos[0].eficiencia.ug,
    uf: modulos[0].eficiencia.uf,
    etiquetaEnergetica,
    aislacionAcusticaDb,
    hermeticidadScore,
    ahorroClimatizacionPct,
    cumpleEstatica: modulos.every((m) => m.eficiencia.cumpleEstatica),
    flechaEstimadaMm: Math.max(...modulos.map((m) => m.eficiencia.flechaEstimadaMm)),
    flechaMaxMm: Math.min(...modulos.map((m) => m.eficiencia.flechaMaxMm)),
    interpretacion:
      modulos.every((m) => m.eficiencia.cumpleEstatica)
        ? 'Frente modular equilibrado térmica y estructuralmente con acople Aluar.'
        : 'Uno de los paños supera la flecha límite estándar; sugerimos acople columna 6261 o línea A30 New.',
  };
}

export function calcularGeometriaCompuesta(
  disposicion: DisposicionCompuesta,
  codigoAcople: CodigoAcopleCompuesto,
  modulos: Array<Pick<CalculoAberturaInput, 'anchoMm' | 'altoMm'>>,
) {
  const list = modulos.length ? modulos : [{ anchoMm: 1500, altoMm: 1100 }];
  const cantAcoples = Math.max(0, list.length - 1);
  const espMm = ESPESOR_ACOPLE_MM[codigoAcople] ?? 40;
  const perfilAcople = buscarPerfilCatalogo(codigoAcople);

  const anchoTotalMm =
    disposicion === 'HORIZONTAL'
      ? Math.round(list.reduce((s, m) => s + Number(m.anchoMm || 0), 0) + cantAcoples * espMm)
      : Math.round(Math.max(...list.map((m) => Number(m.anchoMm || 0))));

  const altoTotalMm =
    disposicion === 'VERTICAL'
      ? Math.round(list.reduce((s, m) => s + Number(m.altoMm || 0), 0) + cantAcoples * espMm)
      : Math.round(Math.max(...list.map((m) => Number(m.altoMm || 0))));

  const longitudUnionMm = disposicion === 'HORIZONTAL' ? altoTotalMm : anchoTotalMm;
  const pesoUnitAcopleKg = Math.round(((longitudUnionMm / 1000) * (perfilAcople?.pesoKgMetro ?? 0.65)) * 100) / 100;
  const pesoTotalAcoplesKg = Math.round(pesoUnitAcopleKg * cantAcoples * 100) / 100;

  return {
    anchoTotalMm,
    altoTotalMm,
    longitudUnionMm,
    cantAcoples,
    espMm,
    codigoAcople,
    descripcionAcople: perfilAcople?.descripcion ?? `Perfil de acople ${codigoAcople}`,
    pesoUnitAcopleKg,
    pesoTotalAcoplesKg,
  };
}

export function fusionarDespieceCompuesto(
  baseProps: {
    tipologia: TipologiaModena;
    anchoTotalMm: number;
    altoTotalMm: number;
    cantidad: number;
    colorAluminio: string;
    codigoAcople: CodigoAcopleCompuesto;
    cantAcoples: number;
    longitudUnionMm: number;
  },
  despiecesModulos: Array<ReturnType<typeof calcularDespieceModena>>,
) {
  const perfiles = despiecesModulos.flatMap((d) => d.perfiles);
  const linea = despiecesModulos[0]?.lineaSistema;
  const perfilAcople = buscarPerfilCatalogo(baseProps.codigoAcople, linea);
  if (baseProps.cantAcoples > 0) {
    const pesoUnit = Math.round(((baseProps.longitudUnionMm / 1000) * (perfilAcople?.pesoKgMetro ?? 0.65)) * 100) / 100;
    perfiles.push({
      codigo: baseProps.codigoAcople,
      descripcion: perfilAcople?.descripcion ?? `Acople modular ${baseProps.codigoAcople}`,
      posicion: 'Acople estructural entre módulos',
      cantidad: baseProps.cantAcoples,
      medidaMm: baseProps.longitudUnionMm,
      corte: '90-90',
      pesoUnitarioKg: pesoUnit,
      pesoTotalKg: Math.round(pesoUnit * baseProps.cantAcoples * 100) / 100,
    });
  }

  const accMap = new Map<string, { codigo: string; descripcion: string; cantidad: number; unidad: string }>();
  for (const d of despiecesModulos) {
    for (const acc of d.accesorios) {
      const prev = accMap.get(acc.codigo);
      if (prev) prev.cantidad += acc.cantidad;
      else accMap.set(acc.codigo, { ...acc });
    }
  }

  const vidrios = despiecesModulos.flatMap((d) => d.vidrios);
  const alertas = Array.from(new Set(despiecesModulos.flatMap((d) => d.validaciones.alertas)));
  const refuerzosAplicados = Array.from(new Set(despiecesModulos.flatMap((d) => d.validaciones.refuerzosAplicados)));

  const pesoAluminioPorUnidadKg = Math.round(perfiles.reduce((s, p) => s + p.pesoTotalKg, 0) * 100) / 100;
  const pesoVidrioPorUnidadKg = Math.round(vidrios.reduce((s, v) => s + v.pesoTotalKg, 0) * 100) / 100;
  const pesoHojaEstimadoKg = Math.round(Math.max(...despiecesModulos.map((d) => d.resumenPeso.pesoHojaEstimadoKg), 0) * 100) / 100;

  return {
    tipologia: baseProps.tipologia,
    lineaSistema: despiecesModulos[0]?.lineaSistema ?? 'MODENA',
    extrusora: despiecesModulos[0]?.extrusora ?? 'ALUAR',
    largoBarraMm: despiecesModulos[0]?.largoBarraMm ?? 6000,
    anchoMm: baseProps.anchoTotalMm,
    altoMm: baseProps.altoTotalMm,
    cantidad: baseProps.cantidad,
    colorAluminio: baseProps.colorAluminio,
    perfiles,
    accesorios: Array.from(accMap.values()),
    vidrios,
    contravidrio: despiecesModulos[0]?.contravidrio ?? null,
    mecanizados: despiecesModulos.flatMap((d) => d.mecanizados),
    validaciones: {
      valido: alertas.length === 0,
      alertas,
      refuerzosAplicados,
    },
    resumenPeso: {
      pesoAluminioPorUnidadKg,
      pesoVidrioPorUnidadKg,
      pesoHojaEstimadoKg,
      pesoTotalObraKg: Math.round((pesoAluminioPorUnidadKg + pesoVidrioPorUnidadKg) * baseProps.cantidad * 100) / 100,
    },
  };
}

export function calcularBeneficiosVolumenObra(params: {
  unidades: number;
  subtotalAberturasArs: number;
  packId?: PackComercialId;
  requiereRetiroUsada?: boolean;
}): EvaluacionVolumenResult {
  const unidades = Math.max(0, Math.round(Number(params.unidades || 0)));
  const subtotal = Math.max(0, Math.round(Number(params.subtotalAberturasArs || 0)));
  const packId: PackComercialId = params.packId || 'LLAVE_EN_MANO';

  let nivelNombre = 'Por Unidad';
  let descuentoPorcentaje = 0;
  let medicionBonificadaPct = 0;
  let fleteBonificado = false;
  let proximoObjetivo: string | null = null;

  if (unidades >= 8 || subtotal >= 5_000_000) {
    nivelNombre = 'Proyecto Integral (8+ aberturas)';
    descuentoPorcentaje = 8;
    medicionBonificadaPct = 100;
    fleteBonificado = true;
    proximoObjetivo = null;
  } else if (unidades >= 5 || subtotal >= 3_000_000) {
    nivelNombre = 'Casa Completa (5+ aberturas)';
    descuentoPorcentaje = 5;
    medicionBonificadaPct = 100;
    const faltan = Math.max(1, 8 - unidades);
    proximoObjetivo = `Sumá ${faltan} abertura${faltan > 1 ? 's' : ''} (o alcanzá $ 5.000.000) para subir a 8% OFF + Flete gratis.`;
  } else if (unidades >= 3 || subtotal >= 1_500_000) {
    nivelNombre = 'Obra en Marcha (3+ aberturas)';
    descuentoPorcentaje = 3;
    medicionBonificadaPct = 50;
    const faltan = Math.max(1, 5 - unidades);
    proximoObjetivo = `Sumá ${faltan} abertura${faltan > 1 ? 's' : ''} (o $ 3.000.000) para pasar a 5% OFF + Medición Láser 100% bonificada.`;
  } else {
    const faltan = Math.max(1, 3 - unidades);
    proximoObjetivo = unidades > 0
      ? `Sumá ${faltan} abertura${faltan > 1 ? 's' : ''} (o alcanzá $ 1.500.000) para desbloquear 3% OFF + Medición 50% OFF.`
      : 'Agregá 3+ aberturas para activar bonificaciones automáticas de obra.';
  }

  const descuentoMontoArs = Math.round((subtotal * descuentoPorcentaje) / 100);
  const subtotalConDescuentoArs = Math.max(0, subtotal - descuentoMontoArs);

  const tarifaMedicionBase = unidades > 0 ? 45_000 : 0;
  const tarifaFleteBase = unidades > 0 ? 85_000 : 0;

  let packNombre = 'Medición Láser + Flete + Instalación Certificada';
  let costoMedicionArs = 0;
  let costoFleteArs = 0;
  let costoColocacionArs = 0;

  if (packId === 'SOLO_FABRICA') {
    packNombre = 'Solo Fabricación (Retiro por Planta)';
  } else if (packId === 'ENVIO_OBRA') {
    packNombre = 'Fabricación + Flete Especializado a Obra';
    costoFleteArs = fleteBonificado ? 0 : tarifaFleteBase;
  } else {
    costoMedicionArs = Math.round(tarifaMedicionBase * (1 - medicionBonificadaPct / 100));
    costoFleteArs = fleteBonificado ? 0 : tarifaFleteBase;
    costoColocacionArs = Math.round(unidades * 68_000);
  }

  const costoRetiroUsadaArs =
    packId !== 'SOLO_FABRICA' && params.requiereRetiroUsada ? Math.round(unidades * 18_500) : 0;

  const costoServiciosArs = costoMedicionArs + costoFleteArs + costoColocacionArs + costoRetiroUsadaArs;
  const totalIntegralArs = subtotalConDescuentoArs + costoServiciosArs;

  return {
    unidades,
    subtotalAberturasArs: subtotal,
    nivelNombre,
    descuentoPorcentaje,
    descuentoMontoArs,
    subtotalConDescuentoArs,
    medicionBonificadaPct,
    fleteBonificado,
    packId,
    packNombre,
    costoMedicionArs,
    costoFleteArs,
    costoColocacionArs,
    costoRetiroUsadaArs,
    costoServiciosArs,
    totalIntegralArs,
    proximoObjetivo,
  };
}
