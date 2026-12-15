import { buscarPerfilCatalogo } from '../modena/catalogos-extrusoras';

export interface CorteRequeridoInput {
  etiquetaAbertura: string;
  codigoPerfil: string;
  descripcionPerfil?: string;
  colorAluminio: string;
  largoBarraMm?: number;
  pesoKgMetro?: number;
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
  ubicacionRack?: string | null;
}

export type EstrategiaOptimizacion1D = 'BEST_FIT' | 'MIN_PATRONES' | 'FIRST_FIT';

export interface OpcionesOptimizacion {
  largoBarraMm?: number;
  /** Largos adicionales disponibles en stock (ej. [6000, 4500] o [6150, 6030]) para calzar puntas sin desperdicio */
  largosAlternativosMm?: number[];
  kerfMm?: number;
  /** Tolerancia extra de pérdida por corte a 45° respecto a 90° (mm) */
  perdidaInglete45Mm?: number;
  /** Despunte inicial de fábrica por barra nueva antes del primer corte (mm) */
  despunteMm?: number;
  largoMinimoRetazoUtilMm?: number;
  estrategia?: EstrategiaOptimizacion1D;
  compararEstrategias?: boolean;
  precioKgAluminioBase?: number;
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
  ubicacionRack?: string;
  codigoPerfil: string;
  descripcionPerfil: string;
  colorAluminio: string;
  largoInicialMm: number;
  despunteMm: number;
  largoUsadoMm: number;
  sobranteMm: number;
  esRetazoUtil: boolean;
  cortes: CorteAsignadoBarra[];
}

export interface PatronRepetidoBarra {
  patronId: string;
  repeticiones: number;
  largoBarraMm: number;
  firma: string;
  resumenCortes: string;
  sobrantePorBarraMm: number;
  barrasNumeros: number[];
}

export interface PasoSecuenciaTronzadora {
  paso: number;
  codigoPerfil: string;
  colorAluminio: string;
  origen: 'BARRA_NUEVA' | 'RETAZO_PANOL';
  referenciaOrigen: string;
  ubicacionRack: string;
  corte: '45-45' | '90-90' | '45-90';
  medidaMm: number;
  cantidadCortes: number;
  aberturas: string[];
}

export interface ResultadoOptimizacionGrupo {
  codigoPerfil: string;
  descripcionPerfil: string;
  colorAluminio: string;
  largoBarraEstandarMm: number;
  barrasNuevas: number;
  retazosReutilizados: number;
  totalCortes: number;
  longitudUtilCortadaMm: number;
  desperdicioChatarraMm: number;
  retazosNuevosGeneradosMm: number;
  aprovechamientoPct: number;
  pesoAluminioTotalKg: number;
  pesoDesperdicioKg: number;
  patronesUnicos: number;
  patronesRepetidos: PatronRepetidoBarra[];
  planBarras: BarraPlanCorte[];
}

export interface ComparativaEstrategia1D {
  estrategia: EstrategiaOptimizacion1D;
  barrasNuevas: number;
  retazosReutilizados: number;
  aprovechamientoGlobalPct: number;
  patronesTotales: number;
  desperdicioChatarraMm: number;
}

export interface ResultadoOptimizacionObra {
  largoBarraMm: number;
  kerfMm: number;
  perdidaInglete45Mm: number;
  despunteMm: number;
  largoMinimoRetazoUtilMm: number;
  estrategia: EstrategiaOptimizacion1D;
  totalBarrasNuevas: number;
  totalRetazosReutilizados: number;
  totalRetazosNuevosGenerados: number;
  aprovechamientoGlobalPct: number;
  pesoTotalAluminioKg: number;
  pesoDesperdicioKg: number;
  costoChatarraEstimadoArs: number;
  ahorroRetazosEstimadoArs: number;
  patronesTotales: number;
  grupos: ResultadoOptimizacionGrupo[];
  secuenciaTronzadora: PasoSecuenciaTronzadora[];
  comparativaEstrategias?: ComparativaEstrategia1D[];
  retazosConsumidosIds: string[];
  retazosNuevosParaGuardar: Array<{
    codigoPerfil: string;
    colorAluminio: string;
    largoMm: number;
  }>;
}

function consumoCorteMm(
  medidaMm: number,
  corte: '45-45' | '90-90' | '45-90',
  kerfMm: number,
  perdidaInglete45Mm: number,
  esPrimerCorte: boolean,
): number {
  const ingleteExtra = corte === '45-45' ? perdidaInglete45Mm : corte === '45-90' ? Math.round(perdidaInglete45Mm / 2) : 0;
  return medidaMm + ingleteExtra + (esPrimerCorte ? 0 : kerfMm);
}

function ejecutarCoreOptimizacion(
  cortes: CorteRequeridoInput[],
  retazosDisponibles: RetazoDisponibleInput[],
  opciones: OpcionesOptimizacion,
  estrategia: EstrategiaOptimizacion1D,
): ResultadoOptimizacionObra {
  const largoBarraMm = Math.max(1000, opciones.largoBarraMm ?? 6000);
  const kerfMm = Math.max(0, opciones.kerfMm ?? 4);
  const perdidaInglete45Mm = Math.max(0, opciones.perdidaInglete45Mm ?? 0);
  const despunteMm = Math.max(0, opciones.despunteMm ?? 0);
  const largoMinRetazo = Math.max(150, opciones.largoMinimoRetazoUtilMm ?? 400);
  const precioKgBase = Math.max(1, opciones.precioKgAluminioBase ?? 11500);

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
  let pesoTotalAluminioKg = 0;
  let pesoDesperdicioKg = 0;
  let ahorroRetazosEstimadoArs = 0;
  let patronesTotales = 0;

  for (const [key, itemsGrupo] of gruposMap.entries()) {
    const [codigoPerfil, colorAluminio] = key.split('::');
    const infoPerf = buscarPerfilCatalogo(codigoPerfil);
    const descripcionPerfil = itemsGrupo[0]?.descripcionPerfil ?? infoPerf?.descripcion ?? `Perfil ${codigoPerfil}`;
    const largoBarraGrupoMm = Math.max(1000, itemsGrupo[0]?.largoBarraMm ?? infoPerf?.largoBarraMm ?? largoBarraMm);
    const kgMetro = Number(itemsGrupo[0]?.pesoKgMetro ?? infoPerf?.pesoKgMetro ?? 0.85);

    const candLargos = Array.from(
      new Set([
        largoBarraGrupoMm,
        ...(opciones.largosAlternativosMm || []).filter((x) => Number.isFinite(x) && x >= 1500),
      ]),
    ).sort((a, b) => a - b);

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
    // Ordenar descendente por medida; en MIN_PATRONES desempatar agrupando ángulo
    piezas.sort((a, b) => b.medidaMm - a.medidaMm || a.corte.localeCompare(b.corte));

    const stockRetazos = retazosDisponibles
      .filter((r) => r.codigoPerfil === codigoPerfil && r.colorAluminio === colorAluminio && r.largoMm > 0)
      .sort((a, b) => a.largoMm - b.largoMm);

    const barrasAbiertas: Array<{
      origen: 'BARRA_NUEVA' | 'RETAZO_PANOL';
      retazoOrigenId?: string;
      codigoRetazoOrigen?: string;
      ubicacionRack?: string;
      largoInicialMm: number;
      despunteBarMm: number;
      largoUsadoMm: number;
      cortes: CorteAsignadoBarra[];
    }> = [];

    for (let idxP = 0; idxP < piezas.length; idxP++) {
      const pieza = piezas[idxP];
      const maxLargoPosible = candLargos[candLargos.length - 1];
      const reqMinSingle = consumoCorteMm(pieza.medidaMm, pieza.corte, kerfMm, perdidaInglete45Mm, true);
      if (reqMinSingle + despunteMm > maxLargoPosible) {
        throw new Error(
          `La pieza ${codigoPerfil} (${pieza.medidaMm} mm + despunte ${despunteMm} mm) excede el largo máximo de barra (${maxLargoPosible} mm).`,
        );
      }

      // 1. Buscar en barras/retazos ya abiertos
      let mejorIdx = -1;
      let mejorScore = Infinity;

      for (let i = 0; i < barrasAbiertas.length; i++) {
        const b = barrasAbiertas[i];
        const costoCorte = consumoCorteMm(pieza.medidaMm, pieza.corte, kerfMm, perdidaInglete45Mm, b.cortes.length === 0);
        const restante = b.largoInicialMm - b.largoUsadoMm - costoCorte;
        if (restante >= 0) {
          let score = restante;
          if (estrategia === 'FIRST_FIT') {
            mejorIdx = i;
            break;
          }
          if (estrategia === 'MIN_PATRONES') {
            // Premia barras que ya tienen corte idéntico o ángulos iguales para reducir cambios de tope en tronzadora
            const yaTieneMedidaIgual = b.cortes.some((c) => c.medidaMm === pieza.medidaMm && c.corte === pieza.corte);
            const soloMismoAngulo = b.cortes.every((c) => c.corte === pieza.corte);
            score = restante - (yaTieneMedidaIgual ? 450 : 0) - (soloMismoAngulo ? 120 : 0);
          }
          if (score < mejorScore) {
            mejorScore = score;
            mejorIdx = i;
          }
        }
      }

      if (mejorIdx >= 0) {
        const b = barrasAbiertas[mejorIdx];
        const costoCorte = consumoCorteMm(pieza.medidaMm, pieza.corte, kerfMm, perdidaInglete45Mm, b.cortes.length === 0);
        b.largoUsadoMm += costoCorte;
        b.cortes.push({
          etiquetaAbertura: pieza.etiquetaAbertura,
          posicion: pieza.posicion,
          medidaMm: pieza.medidaMm,
          corte: pieza.corte,
        });
        continue;
      }

      // 2. Buscar retazo libre en el pañol que alcance (Best-Fit ascendente)
      const costoEnRetazo = consumoCorteMm(pieza.medidaMm, pieza.corte, kerfMm, perdidaInglete45Mm, true);
      const idxRetazo = stockRetazos.findIndex((r) => r.largoMm >= costoEnRetazo);
      if (idxRetazo >= 0) {
        const ret = stockRetazos.splice(idxRetazo, 1)[0];
        retazosConsumidosIds.push(ret.id);
        ahorroRetazosEstimadoArs += (ret.largoMm / 1000) * kgMetro * precioKgBase;
        barrasAbiertas.push({
          origen: 'RETAZO_PANOL',
          retazoOrigenId: ret.id,
          codigoRetazoOrigen: ret.codigoRetazo,
          ubicacionRack: ret.ubicacionRack || 'Cajón Retazos',
          largoInicialMm: ret.largoMm,
          despunteBarMm: 0,
          largoUsadoMm: costoEnRetazo,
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

      // 3. Elegir mejor largo de barra nueva de stock: si el restante total cabe en una barra alternativa menor (ej. 4500 mm), usarla!
      const piezasPendientes = piezas.slice(idxP);
      const sumaPendienteAprox = piezasPendientes.reduce(
        (s, p, idx) => s + consumoCorteMm(p.medidaMm, p.corte, kerfMm, perdidaInglete45Mm, idx === 0),
        despunteMm,
      );
      let largoElegido = largoBarraGrupoMm;
      if (candLargos.length > 1) {
        const barraChicaQueAlcanza = candLargos.find((l) => l >= sumaPendienteAprox && l >= reqMinSingle + despunteMm);
        if (barraChicaQueAlcanza) {
          largoElegido = barraChicaQueAlcanza;
        } else {
          // O la barra más grande por defecto si aún faltan muchas piezas
          largoElegido = candLargos.find((l) => l === largoBarraGrupoMm) || candLargos[candLargos.length - 1];
        }
      }

      const costoNueva = despunteMm + reqMinSingle;
      barrasAbiertas.push({
        origen: 'BARRA_NUEVA',
        ubicacionRack: 'Stock Barra Nueva',
        largoInicialMm: largoElegido,
        despunteBarMm: despunteMm,
        largoUsadoMm: costoNueva,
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

    const patronMap = new Map<string, PatronRepetidoBarra>();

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
        despChatarra += sobranteMm + b.despunteBarMm;
      }

      const sumaCortes = b.cortes.reduce((s, x) => s + x.medidaMm, 0);
      longUtil += sumaCortes;
      totalCortesGlobalMm += sumaCortes;
      totalMaterialConsumidoMm += b.largoInicialMm;

      // Agrupar receta idéntica de corte (patrón repetido)
      const conteoMap = new Map<string, number>();
      for (const c of b.cortes) {
        const ck = `${c.medidaMm} (${c.corte})`;
        conteoMap.set(ck, (conteoMap.get(ck) || 0) + 1);
      }
      const firmaPartes = Array.from(conteoMap.entries())
        .sort((a, b2) => b2[0].localeCompare(a[0]))
        .map(([k2, q2]) => `${q2}× ${k2}`);
      const firma = `${b.largoInicialMm}:${firmaPartes.join(' + ')}`;
      const patPrev = patronMap.get(firma);
      if (patPrev) {
        patPrev.repeticiones++;
        patPrev.barrasNumeros.push(idx + 1);
      } else {
        patronMap.set(firma, {
          patronId: `P${patronMap.size + 1}`,
          repeticiones: 1,
          largoBarraMm: b.largoInicialMm,
          firma,
          resumenCortes: firmaPartes.join(' + '),
          sobrantePorBarraMm: sobranteMm,
          barrasNumeros: [idx + 1],
        });
      }

      return {
        numeroBarra: idx + 1,
        origen: b.origen,
        retazoOrigenId: b.retazoOrigenId,
        codigoRetazoOrigen: b.codigoRetazoOrigen,
        ubicacionRack: b.ubicacionRack,
        codigoPerfil,
        descripcionPerfil,
        colorAluminio,
        largoInicialMm: b.largoInicialMm,
        despunteMm: b.despunteBarMm,
        largoUsadoMm: b.largoUsadoMm,
        sobranteMm,
        esRetazoUtil,
        cortes: b.cortes,
      };
    });

    const totalInicialGrupo = barrasAbiertas.reduce((s, b) => s + b.largoInicialMm, 0);
    const aprovechaPct = totalInicialGrupo > 0 ? Math.round(((longUtil + retazosNuevosMm) / totalInicialGrupo) * 1000) / 10 : 100;
    const pesoGrupoKg = Math.round((totalInicialGrupo / 1000) * kgMetro * 100) / 100;
    const pesoDespKg = Math.round((despChatarra / 1000) * kgMetro * 100) / 100;

    pesoTotalAluminioKg += pesoGrupoKg;
    pesoDesperdicioKg += pesoDespKg;
    totalBarrasNuevas += barrasNuevasGrupo;
    totalRetazosReutilizados += retazosReutGrupo;

    const patronesRepetidos = Array.from(patronMap.values());
    patronesTotales += patronesRepetidos.length;

    grupos.push({
      codigoPerfil,
      descripcionPerfil,
      colorAluminio,
      largoBarraEstandarMm: largoBarraGrupoMm,
      barrasNuevas: barrasNuevasGrupo,
      retazosReutilizados: retazosReutGrupo,
      totalCortes: piezas.length,
      longitudUtilCortadaMm: longUtil,
      desperdicioChatarraMm: despChatarra,
      retazosNuevosGeneradosMm: retazosNuevosMm,
      aprovechamientoPct: aprovechaPct,
      pesoAluminioTotalKg: pesoGrupoKg,
      pesoDesperdicioKg: pesoDespKg,
      patronesUnicos: patronesRepetidos.length,
      patronesRepetidos,
      planBarras,
    });
  }

  // Generar secuencia óptima para operario de tronzadora (agrupa ángulo y medida para minimizar calibraciones del tope)
  const secuenciaTronzadora: PasoSecuenciaTronzadora[] = [];
  let pasoNro = 1;
  for (const g of grupos) {
    const agg = new Map<
      string,
      {
        origen: 'BARRA_NUEVA' | 'RETAZO_PANOL';
        referencias: Set<string>;
        racks: Set<string>;
        corte: '45-45' | '90-90' | '45-90';
        medidaMm: number;
        cantidad: number;
        aberturas: Set<string>;
      }
    >();
    for (const b of g.planBarras) {
      for (const c of b.cortes) {
        const k = `${b.origen}::${c.corte}::${c.medidaMm}`;
        const prev = agg.get(k) || {
          origen: b.origen,
          referencias: new Set<string>(),
          racks: new Set<string>(),
          corte: c.corte,
          medidaMm: c.medidaMm,
          cantidad: 0,
          aberturas: new Set<string>(),
        };
        prev.referencias.add(b.origen === 'RETAZO_PANOL' ? b.codigoRetazoOrigen || `Bar#${b.numeroBarra}` : `Barra #${b.numeroBarra}`);
        prev.racks.add(b.ubicacionRack || 'Stock General');
        prev.cantidad += 1;
        prev.aberturas.add(c.etiquetaAbertura);
        agg.set(k, prev);
      }
    }
    const pasosGrupo = Array.from(agg.values()).sort(
      (a, b) => (a.origen === 'RETAZO_PANOL' ? -1 : 1) - (b.origen === 'RETAZO_PANOL' ? -1 : 1) || a.corte.localeCompare(b.corte) || b.medidaMm - a.medidaMm,
    );
    for (const p of pasosGrupo) {
      secuenciaTronzadora.push({
        paso: pasoNro++,
        codigoPerfil: g.codigoPerfil,
        colorAluminio: g.colorAluminio,
        origen: p.origen,
        referenciaOrigen: Array.from(p.referencias).join(', '),
        ubicacionRack: Array.from(p.racks).join(', '),
        corte: p.corte,
        medidaMm: p.medidaMm,
        cantidadCortes: p.cantidad,
        aberturas: Array.from(p.aberturas),
      });
    }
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
    perdidaInglete45Mm,
    despunteMm,
    largoMinimoRetazoUtilMm: largoMinRetazo,
    estrategia,
    totalBarrasNuevas,
    totalRetazosReutilizados,
    totalRetazosNuevosGenerados: retazosNuevosParaGuardar.length,
    aprovechamientoGlobalPct: aprovechaGlobal,
    pesoTotalAluminioKg: Math.round(pesoTotalAluminioKg * 100) / 100,
    pesoDesperdicioKg: Math.round(pesoDesperdicioKg * 100) / 100,
    costoChatarraEstimadoArs: Math.round(pesoDesperdicioKg * precioKgBase),
    ahorroRetazosEstimadoArs: Math.round(ahorroRetazosEstimadoArs),
    patronesTotales,
    grupos,
    secuenciaTronzadora,
    retazosConsumidosIds,
    retazosNuevosParaGuardar,
  };
}

export function optimizarCortes1D(
  cortes: CorteRequeridoInput[],
  retazosDisponibles: RetazoDisponibleInput[] = [],
  opciones: OpcionesOptimizacion = {},
): ResultadoOptimizacionObra {
  const estrategia = opciones.estrategia ?? 'BEST_FIT';
  const principal = ejecutarCoreOptimizacion(cortes, [...retazosDisponibles], opciones, estrategia);

  if (opciones.compararEstrategias) {
    const estrategias: EstrategiaOptimizacion1D[] = ['BEST_FIT', 'MIN_PATRONES', 'FIRST_FIT'];
    principal.comparativaEstrategias = estrategias.map((est) => {
      const sim = est === estrategia ? principal : ejecutarCoreOptimizacion(cortes, [...retazosDisponibles], opciones, est);
      return {
        estrategia: est,
        barrasNuevas: sim.totalBarrasNuevas,
        retazosReutilizados: sim.totalRetazosReutilizados,
        aprovechamientoGlobalPct: sim.aprovechamientoGlobalPct,
        patronesTotales: sim.patronesTotales,
        desperdicioChatarraMm: sim.grupos.reduce((s, g) => s + g.desperdicioChatarraMm, 0),
      };
    });
  }

  return principal;
}

/** Genera archivo CSV listo para tronzadora / CNC / etiqueta de taller. */
export function exportarPlanCorteCsv(resultado: ResultadoOptimizacionObra): string {
  const lineas = [
    'Perfil;Color;Barra_Nro;Origen;Rack;Largo_Inicial_mm;Despunte_mm;Abertura;Posicion;Medida_mm;Angulo_Corte;Sobrante_Barra_mm;Retazo_Util',
  ];
  for (const g of resultado.grupos) {
    for (const b of g.planBarras) {
      for (const c of b.cortes) {
        lineas.push(
          [
            g.codigoPerfil,
            g.colorAluminio,
            b.numeroBarra,
            b.origen === 'RETAZO_PANOL' ? `RETAZO(${b.codigoRetazoOrigen ?? ''})` : 'BARRA_NUEVA',
            b.ubicacionRack ?? 'Stock',
            b.largoInicialMm,
            b.despunteMm ?? 0,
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
