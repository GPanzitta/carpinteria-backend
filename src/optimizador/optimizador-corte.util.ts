export interface CorteRequeridoInput {
  etiquetaAbertura: string;
  codigoPerfil: string;
  descripcionPerfil?: string;
  colorAluminio: string;
  largoBarraMm?: number;
  posicion?: string;
  medidaMm: number;
  corte: '45-45' | '90-90' | '45-90';
  cantidad: number;
}

export interface RetazoDisponibleInput {
  id: string;
  codigoRetazo: string;
  codigoPerfil: string;
  colorAluminio: string;
  largoMm: number;
}

export interface OpcionesOptimizacion {
  largoBarraMm?: number;
  kerfMm?: number;
  largoMinimoRetazoUtilMm?: number;
}

export interface CorteAsignadoBarra {
  etiquetaAbertura: string;
  posicion: string;
  medidaMm: number;
  corte: '45-45' | '90-90' | '45-90';
}

export interface BarraPlanCorte {
  numeroBarra: number;
  origen: 'BARRA_NUEVA' | 'RETAZO_PANOL';
  retazoOrigenId?: string;
  codigoRetazoOrigen?: string;
  codigoPerfil: string;
  descripcionPerfil: string;
  colorAluminio: string;
  largoInicialMm: number;
  largoUsadoMm: number;
  sobranteMm: number;
  esRetazoUtil: boolean;
  cortes: CorteAsignadoBarra[];
}

export interface ResultadoOptimizacionGrupo {
  codigoPerfil: string;
  descripcionPerfil: string;
  colorAluminio: string;
  barrasNuevas: number;
  retazosReutilizados: number;
  totalCortes: number;
  longitudUtilCortadaMm: number;
  desperdicioChatarraMm: number;
  retazosNuevosGeneradosMm: number;
  aprovechamientoPct: number;
  planBarras: BarraPlanCorte[];
}

export interface ResultadoOptimizacionObra {
  largoBarraMm: number;
  kerfMm: number;
  largoMinimoRetazoUtilMm: number;
  totalBarrasNuevas: number;
  totalRetazosReutilizados: number;
  totalRetazosNuevosGenerados: number;
  aprovechamientoGlobalPct: number;
  grupos: ResultadoOptimizacionGrupo[];
  retazosConsumidosIds: string[];
  retazosNuevosParaGuardar: Array<{
    codigoPerfil: string;
    colorAluminio: string;
    largoMm: number;
  }>;
}

export function optimizarCortes1D(
  cortes: CorteRequeridoInput[],
  retazosDisponibles: RetazoDisponibleInput[] = [],
  opciones: OpcionesOptimizacion = {},
): ResultadoOptimizacionObra {
  const largoBarraMm = Math.max(1000, opciones.largoBarraMm ?? 6000);
  const kerfMm = Math.max(0, opciones.kerfMm ?? 4);
  const largoMinRetazo = Math.max(150, opciones.largoMinimoRetazoUtilMm ?? 400);

  // Agrupar cortes por codigoPerfil + colorAluminio
  const gruposMap = new Map<string, CorteRequeridoInput[]>();
  for (const c of cortes) {
    if (c.medidaMm <= 0 || c.cantidad <= 0) continue;
    const key = `${c.codigoPerfil}::${c.colorAluminio}`;
    const arr = gruposMap.get(key) ?? [];
    arr.push(c);
    gruposMap.set(key, arr);
  }

  const grupos: ResultadoOptimizacionGrupo[] = [];
  const retazosConsumidosIds: string[] = [];
  const retazosNuevosParaGuardar: Array<{ codigoPerfil: string; colorAluminio: string; largoMm: number }> = [];

  let totalBarrasNuevas = 0;
  let totalRetazosReutilizados = 0;
  let totalCortesGlobalMm = 0;
  let totalMaterialConsumidoMm = 0;

  for (const [key, itemsGrupo] of gruposMap.entries()) {
    const [codigoPerfil, colorAluminio] = key.split('::');
    const descripcionPerfil = itemsGrupo[0]?.descripcionPerfil ?? `Perfil ${codigoPerfil}`;
    const largoBarraGrupoMm = Math.max(1000, itemsGrupo[0]?.largoBarraMm ?? largoBarraMm);

    // Expandir piezas y ordenar descendente (First-Fit Decreasing)
    const piezas: Array<{ etiquetaAbertura: string; posicion: string; medidaMm: number; corte: '45-45' | '90-90' | '45-90' }> = [];
    for (const item of itemsGrupo) {
      for (let i = 0; i < item.cantidad; i++) {
        piezas.push({
          etiquetaAbertura: item.etiquetaAbertura,
          posicion: item.posicion ?? 'Pieza',
          medidaMm: Math.round(item.medidaMm),
          corte: item.corte,
        });
      }
    }
    piezas.sort((a, b) => b.medidaMm - a.medidaMm);

    const stockRetazos = retazosDisponibles
      .filter((r) => r.codigoPerfil === codigoPerfil && r.colorAluminio === colorAluminio && r.largoMm > 0)
      .sort((a, b) => a.largoMm - b.largoMm); // Best-Fit: probar primero el retazo más chico que alcance

    const barrasAbiertas: Array<{
      origen: 'BARRA_NUEVA' | 'RETAZO_PANOL';
      retazoOrigenId?: string;
      codigoRetazoOrigen?: string;
      largoInicialMm: number;
      largoUsadoMm: number;
      cortes: CorteAsignadoBarra[];
    }> = [];

    for (const pieza of piezas) {
      if (pieza.medidaMm > largoBarraGrupoMm) {
        throw new Error(`La pieza ${codigoPerfil} (${pieza.medidaMm} mm) excede el largo de barra (${largoBarraGrupoMm} mm).`);
      }

      // 1. Buscar en barras/retazos ya abiertos (Best-Fit: el que deje menos sobrante)
      let mejorIdx = -1;
      let menorSobrante = Infinity;

      for (let i = 0; i < barrasAbiertas.length; i++) {
        const b = barrasAbiertas[i];
        const costoCorte = b.cortes.length > 0 ? pieza.medidaMm + kerfMm : pieza.medidaMm;
        const restante = b.largoInicialMm - b.largoUsadoMm - costoCorte;
        if (restante >= 0 && restante < menorSobrante) {
          menorSobrante = restante;
          mejorIdx = i;
        }
      }

      if (mejorIdx >= 0) {
        const b = barrasAbiertas[mejorIdx];
        const costoCorte = b.cortes.length > 0 ? pieza.medidaMm + kerfMm : pieza.medidaMm;
        b.largoUsadoMm += costoCorte;
        b.cortes.push({
          etiquetaAbertura: pieza.etiquetaAbertura,
          posicion: pieza.posicion,
          medidaMm: pieza.medidaMm,
          corte: pieza.corte,
        });
        continue;
      }

      // 2. Buscar un retazo libre del pañol que alcance
      const idxRetazo = stockRetazos.findIndex((r) => r.largoMm >= pieza.medidaMm);
      if (idxRetazo >= 0) {
        const ret = stockRetazos.splice(idxRetazo, 1)[0];
        retazosConsumidosIds.push(ret.id);
        barrasAbiertas.push({
          origen: 'RETAZO_PANOL',
          retazoOrigenId: ret.id,
          codigoRetazoOrigen: ret.codigoRetazo,
          largoInicialMm: ret.largoMm,
          largoUsadoMm: pieza.medidaMm,
          cortes: [
            {
              etiquetaAbertura: pieza.etiquetaAbertura,
              posicion: pieza.posicion,
              medidaMm: pieza.medidaMm,
              corte: pieza.corte,
            },
          ],
        });
        continue;
      }

      // 3. Abrir barra nueva estándar
      barrasAbiertas.push({
        origen: 'BARRA_NUEVA',
        largoInicialMm: largoBarraGrupoMm,
        largoUsadoMm: pieza.medidaMm,
        cortes: [
          {
            etiquetaAbertura: pieza.etiquetaAbertura,
            posicion: pieza.posicion,
            medidaMm: pieza.medidaMm,
            corte: pieza.corte,
          },
        ],
      });
    }

    let barrasNuevasGrupo = 0;
    let retazosReutGrupo = 0;
    let despChatarra = 0;
    let retazosNuevosMm = 0;
    let longUtil = 0;

    const planBarras: BarraPlanCorte[] = barrasAbiertas.map((b, idx) => {
      const sobranteMm = Math.max(0, b.largoInicialMm - b.largoUsadoMm);
      const esRetazoUtil = sobranteMm >= largoMinRetazo;
      if (b.origen === 'BARRA_NUEVA') barrasNuevasGrupo++;
      else retazosReutGrupo++;

      if (esRetazoUtil) {
        retazosNuevosMm += sobranteMm;
        retazosNuevosParaGuardar.push({
          codigoPerfil,
          colorAluminio,
          largoMm: sobranteMm,
        });
      } else {
        despChatarra += sobranteMm;
      }

      const sumaCortes = b.cortes.reduce((s, x) => s + x.medidaMm, 0);
      longUtil += sumaCortes;
      totalCortesGlobalMm += sumaCortes;
      totalMaterialConsumidoMm += b.largoInicialMm;

      return {
        numeroBarra: idx + 1,
        origen: b.origen,
        retazoOrigenId: b.retazoOrigenId,
        codigoRetazoOrigen: b.codigoRetazoOrigen,
        codigoPerfil,
        descripcionPerfil,
        colorAluminio,
        largoInicialMm: b.largoInicialMm,
        largoUsadoMm: b.largoUsadoMm,
        sobranteMm,
        esRetazoUtil,
        cortes: b.cortes,
      };
    });

    const totalInicialGrupo = barrasAbiertas.reduce((s, b) => s + b.largoInicialMm, 0);
    // Aprovechamiento efectivo = (cortado + retazo recuperable) / material inicial
    const aprovechaPct = totalInicialGrupo > 0 ? Math.round(((longUtil + retazosNuevosMm) / totalInicialGrupo) * 1000) / 10 : 100;

    totalBarrasNuevas += barrasNuevasGrupo;
    totalRetazosReutilizados += retazosReutGrupo;

    grupos.push({
      codigoPerfil,
      descripcionPerfil,
      colorAluminio,
      barrasNuevas: barrasNuevasGrupo,
      retazosReutilizados: retazosReutGrupo,
      totalCortes: piezas.length,
      longitudUtilCortadaMm: longUtil,
      desperdicioChatarraMm: despChatarra,
      retazosNuevosGeneradosMm: retazosNuevosMm,
      aprovechamientoPct: aprovechaPct,
      planBarras,
    });
  }

  const aprovechaGlobal =
    totalMaterialConsumidoMm > 0
      ? Math.round(
          ((totalCortesGlobalMm + retazosNuevosParaGuardar.reduce((s, r) => s + r.largoMm, 0)) / totalMaterialConsumidoMm) * 1000,
        ) / 10
      : 100;

  return {
    largoBarraMm,
    kerfMm,
    largoMinimoRetazoUtilMm: largoMinRetazo,
    totalBarrasNuevas,
    totalRetazosReutilizados,
    totalRetazosNuevosGenerados: retazosNuevosParaGuardar.length,
    aprovechamientoGlobalPct: aprovechaGlobal,
    grupos,
    retazosConsumidosIds,
    retazosNuevosParaGuardar,
  };
}

/** Genera archivo CSV listo para tronzadora / CNC / etiqueta de taller. */
export function exportarPlanCorteCsv(resultado: ResultadoOptimizacionObra): string {
  const lineas = ['Perfil;Color;Barra_Nro;Origen;Largo_Inicial_mm;Abertura;Posicion;Medida_mm;Angulo_Corte;Sobrante_Barra_mm;Retazo_Util'];
  for (const g of resultado.grupos) {
    for (const b of g.planBarras) {
      for (const c of b.cortes) {
        lineas.push(
          [
            g.codigoPerfil,
            g.colorAluminio,
            b.numeroBarra,
            b.origen === 'RETAZO_PANOL' ? `RETAZO(${b.codigoRetazoOrigen ?? ''})` : 'BARRA_NUEVA',
            b.largoInicialMm,
            c.etiquetaAbertura,
            c.posicion,
            c.medidaMm,
            c.corte,
            b.sobranteMm,
            b.esRetazoUtil ? 'SI' : 'NO',
          ].join(';'),
        );
      }
    }
  }
  return lineas.join('\n');
}
