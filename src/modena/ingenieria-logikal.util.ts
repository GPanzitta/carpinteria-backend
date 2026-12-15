import { calcularDespieceModena, type CalculoAberturaInput } from './motor-modena.util';

export type LineaSistemaAluminio = 'MODENA' | 'A30_NEW' | 'HERRERO' | 'MODENA_RPT';

export interface LineaSistemaSpec {
  codigo: LineaSistemaAluminio;
  nombre: string;
  espesorMarcoMm: number;
  ufMarco: number; // W/m2K
  ixEncuentroCm4: number;
  anchoMarcoVisualMm: number;
  factorCostoMaterial: number;
  notaIngenieria: string;
}

export const LINEAS_SISTEMA: Record<LineaSistemaAluminio, LineaSistemaSpec> = {
  MODENA: {
    codigo: 'MODENA',
    nombre: 'Aluar Módena (45 mm)',
    espesorMarcoMm: 45,
    ufMarco: 3.6,
    ixEncuentroCm4: 18.2,
    anchoMarcoVisualMm: 52,
    factorCostoMaterial: 1.0,
    notaIngenieria: 'Sistema estándar de prestaciones medias/altas con corte a 45° o 90°.',
  },
  A30_NEW: {
    codigo: 'A30_NEW',
    nombre: 'Aluar A30 New (64 mm)',
    espesorMarcoMm: 64,
    ufMarco: 3.1,
    ixEncuentroCm4: 42.5,
    anchoMarcoVisualMm: 64,
    factorCostoMaterial: 1.38,
    notaIngenieria: 'Alta prestación para grandes luces, paños pesados y pisos elevados.',
  },
  MODENA_RPT: {
    codigo: 'MODENA_RPT',
    nombre: 'Aluar Módena RPT (Ruptura Puente Térmico)',
    espesorMarcoMm: 53,
    ufMarco: 2.1,
    ixEncuentroCm4: 21.4,
    anchoMarcoVisualMm: 55,
    factorCostoMaterial: 1.46,
    notaIngenieria: 'Varillas de poliamida PA66 25% FV: elimina condensación y mejora eficiencia.',
  },
  HERRERO: {
    codigo: 'HERRERO',
    nombre: 'Aluar Herrero Pesado (38 mm)',
    espesorMarcoMm: 38,
    ufMarco: 4.8,
    ixEncuentroCm4: 11.0,
    anchoMarcoVisualMm: 45,
    factorCostoMaterial: 0.78,
    notaIngenieria: 'Línea económica tradicional para vanos chicos y ambientes secundarios.',
  },
};

export interface MecanizadoBarra {
  perfil: string;
  posicion: string;
  largoMm: number;
  operacion: 'DESAGUE' | 'CERRADURA_FALLEBA' | 'PUNZONADO_ESCUADRA' | 'BISAGRA_FRESADO';
  xDesdeIzqMm: number;
  yCentroMm: number;
  herramienta: string;
  detalle: string;
}

export interface IngenieriaLogikalInput extends CalculoAberturaInput {
  lineaSistema?: LineaSistemaAluminio;
  alturaEdificioM?: number;
  lowE?: boolean;
}

export function calcularIngenieriaLogikal(input: IngenieriaLogikalInput) {
  const lineaKey: LineaSistemaAluminio =
    input.lineaSistema && LINEAS_SISTEMA[input.lineaSistema] ? input.lineaSistema : 'MODENA';
  const spec = LINEAS_SISTEMA[lineaKey];
  const despiece = calcularDespieceModena(input);

  const anchoM = Math.max(0.3, (input.anchoMm || 1200) / 1000);
  const altoM = Math.max(0.3, (input.altoMm || 1100) / 1000);
  const areaTotal = anchoM * altoM;

  // 1. Estática / Inercia bajo presión de viento (L/175)
  const alturaEdif = Math.max(3, Number(input.alturaEdificioM || 6));
  const factorAltura = alturaEdif <= 9 ? 1.0 : alturaEdif <= 20 ? 1.25 : 1.5;
  const presionEfectivaKgM2 = Math.round((input.presionVientoKgM2 || 80) * factorAltura);
  const wKnM2 = presionEfectivaKgM2 * 0.00981; // kN/m2
  const luzCm = (input.altoMm || 1100) / 10;
  const anchoTribCm = ((input.anchoMm || 1200) / 2) / 10;
  // Módulo aluminio E = 700,000 kg/cm2; flecha máx = L / 175
  const cargaLinealKgCm = (presionEfectivaKgM2 / 10000) * anchoTribCm;
  const flechaMaxMm = Math.round(((input.altoMm || 1100) / 175) * 10) / 10;
  const ixRequeridoCm4 =
    Math.round(
      ((5 * cargaLinealKgCm * Math.pow(luzCm, 4)) / (384 * 700000 * (luzCm / 175))) * 100,
    ) / 100;

  const ixPerfilCm4 = spec.ixEncuentroCm4;
  const flechaEstimadaMm =
    Math.round(((flechaMaxMm * ixRequeridoCm4) / Math.max(0.5, ixPerfilCm4)) * 10) / 10;
  const cumpleEstatica = ixPerfilCm4 >= ixRequeridoCm4;

  const recomendacionEstatica = cumpleEstatica
    ? `Apto (${spec.nombre}): Ix=${ixPerfilCm4} cm⁴ ≥ ${ixRequeridoCm4} cm⁴ requeridos (flecha ${flechaEstimadaMm} mm ≤ ${flechaMaxMm} mm).`
    : ixRequeridoCm4 <= LINEAS_SISTEMA.A30_NEW.ixEncuentroCm4
      ? `Supera inercia de ${spec.codigo} (${ixPerfilCm4} < ${ixRequeridoCm4} cm⁴). Se recomienda agregar refuerzo metálico o migrar a A30 NEW (Ix=42.5 cm⁴).`
      : `Carga crítica (${ixRequeridoCm4} cm⁴). Dividir paño con acople reforzado o parante estructural pesado.`;

  // 2. Transmitancia Térmica Uw (ISO 10077 simplificada)
  const fraccionMarco = Math.min(0.45, ((2 * (anchoM + altoM) * (spec.anchoMarcoVisualMm / 1000)) / areaTotal));
  const areaFrame = Math.max(0.05, areaTotal * fraccionMarco);
  const areaGlass = Math.max(0.1, areaTotal - areaFrame);
  const perimetroGlassM = 2 * (Math.max(0.2, anchoM - 0.1) + Math.max(0.2, altoM - 0.1));

  const ug = input.tipoVidrio === 'DVH' ? (input.lowE ? 1.7 : 2.8) : 5.7;
  const psi = input.tipoVidrio === 'DVH' ? 0.06 : 0.02;
  const uw =
    Math.round(
      ((areaGlass * ug + areaFrame * spec.ufMarco + perimetroGlassM * psi) / areaTotal) * 100,
    ) / 100;

  const etiquetaEnergetica = uw <= 2.2 ? 'A' : uw <= 3.0 ? 'B' : uw <= 4.0 ? 'C' : 'D';

  // 3. Ficha de Mecanizados CNC / Punzonadora
  const mecanizados: MecanizadoBarra[] = [];
  for (const p of despiece.perfiles) {
    const desc = p.posicion.toLowerCase();
    if (desc.includes('umbral') && desc.includes('marco')) {
      mecanizados.push({
        perfil: p.codigo,
        posicion: p.posicion,
        largoMm: p.medidaMm,
        operacion: 'DESAGUE',
        xDesdeIzqMm: 120,
        yCentroMm: 14,
        herramienta: 'Fresa Ø5×25 mm',
        detalle: 'Coliso descarga de agua cámara exterior izq.',
      });
      if (p.medidaMm > 900) {
        mecanizados.push({
          perfil: p.codigo,
          posicion: p.posicion,
          largoMm: p.medidaMm,
          operacion: 'DESAGUE',
          xDesdeIzqMm: p.medidaMm - 120,
          yCentroMm: 14,
          herramienta: 'Fresa Ø5×25 mm',
          detalle: 'Coliso descarga de agua cámara exterior der.',
        });
      }
    }
    if (desc.includes('parante lateral') || desc.includes('jamba')) {
      mecanizados.push({
        perfil: p.codigo,
        posicion: p.posicion,
        largoMm: p.medidaMm,
        operacion: 'CERRADURA_FALLEBA',
        xDesdeIzqMm: Math.round(p.medidaMm / 2),
        yCentroMm: 18,
        herramienta: 'Fresa Ø8 / Matriz H54',
        detalle: 'Alojamiento cierre lateral / falleba a media altura.',
      });
    }
    if (p.corte === '45-45') {
      mecanizados.push({
        perfil: p.codigo,
        posicion: p.posicion,
        largoMm: p.medidaMm,
        operacion: 'PUNZONADO_ESCUADRA',
        xDesdeIzqMm: 26,
        yCentroMm: 12,
        herramienta: 'Punzonadora Escuadra E45',
        detalle: `Punzonado tetón escuadra ambos extremos (26 mm / ${p.medidaMm - 26} mm).`,
      });
    }
  }

  // Programa G-Code / ISO resumido para CNC 3 ejes
  const gcodeLineas = [
    `(PROGRAMA CNC ALUAR ${lineaKey} - ${input.tipologia} ${input.anchoMm}x${input.altoMm})`,
    'G21 G90 G17',
    ...mecanizados.slice(0, 14).map((m, i) => {
      const n = (i + 1) * 10;
      return `N${n} T0${(i % 3) + 1} M06 (${m.perfil} ${m.operacion})\nN${n + 5} G00 X${m.xDesdeIzqMm}.0 Y${m.yCentroMm}.0 Z5.0\nN${n + 8} G01 Z-4.0 F280`;
    }),
    'M30',
  ].join('\n');

  // 4. PrefShop / PrefGest: Desglose Comercial de Costos, Margen y Precio Gremio
  const kgAlu = despiece.resumenPeso?.pesoAluminioPorUnidadKg || 12;
  const m2Vidrio = despiece.vidrios?.reduce((s: number, v: any) => s + Number(v.areaTotalM2 || 0), 0) || areaTotal;
  const costoAluminioArs = Math.round(kgAlu * 14500 * spec.factorCostoMaterial);
  const costoVidrioArs = Math.round(m2Vidrio * (input.tipoVidrio === 'DVH' ? (input.lowE ? 132000 : 98000) : 42000));
  const costoHerrajesArs = Math.round((despiece.accesorios?.length || 4) * 9500);
  const costoManoObraArs = Math.round((costoAluminioArs + costoVidrioArs) * 0.24);
  const costoTotalArs = costoAluminioArs + costoVidrioArs + costoHerrajesArs + costoManoObraArs;
  const precioListaArs = Math.round(costoTotalArs * 1.48);
  const precioDistribuidorArs = Math.round(costoTotalArs * 1.28);

  return {
    lineaSistema: spec,
    lineasDisponibles: Object.values(LINEAS_SISTEMA),
    prefShopComercial: {
      costoAluminioArs,
      costoVidrioArs,
      costoHerrajesArs,
      costoManoObraArs,
      costoTotalArs,
      precioListaArs,
      precioDistribuidorArs,
      margenListaPct: Math.round(((precioListaArs - costoTotalArs) / precioListaArs) * 1000) / 10,
      gananciaNetaArs: precioListaArs - costoTotalArs,
    },
    estatica: {
      presionEfectivaKgM2,
      presionKpa: Math.round(wKnM2 * 100) / 100,
      ixRequeridoCm4,
      ixPerfilCm4,
      flechaEstimadaMm,
      flechaMaxMm,
      cumple: cumpleEstatica,
      recomendacion: recomendacionEstatica,
    },
    termica: {
      uw,
      ug,
      uf: spec.ufMarco,
      etiquetaEnergetica,
      interpretacion:
        etiquetaEnergetica <= 'B'
          ? 'Aislación térmica óptima apta certificación energética.'
          : 'Aislación estándar; mejorar con DVH Low-E o Módena RPT.',
    },
    mecanizados,
    gcodeCnc: gcodeLineas,
    despiece,
  };
}
