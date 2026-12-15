export interface PiezaVidrioInput {
  obraCodigo: string;
  etiqueta: string;
  composicion: string;
  anchoMm: number;
  altoMm: number;
  cantidad: number;
}

export interface PiezaUbicada2D {
  obraCodigo: string;
  etiqueta: string;
  xMm: number;
  yMm: number;
  anchoMm: number;
  altoMm: number;
  rotada: boolean;
}

export interface PlanchaVidrio2D {
  numero: number;
  composicion: string;
  anchoPlanchaMm: number;
  altoPlanchaMm: number;
  aprovechamientoPct: number;
  piezas: PiezaUbicada2D[];
}

export interface ResultadoOptimizacionVidrio2D {
  anchoPlanchaMm: number;
  altoPlanchaMm: number;
  totalPlanchas: number;
  totalPiezas: number;
  aprovechamientoGlobalPct: number;
  planchas: PlanchaVidrio2D[];
}

export function optimizarVidrio2D(
  piezasIn: PiezaVidrioInput[],
  anchoPlanchaMm = 3210,
  altoPlanchaMm = 2400,
  espacioCorteMm = 4,
): ResultadoOptimizacionVidrio2D {
  const porComposicion = new Map<string, PiezaVidrioInput[]>();
  for (const p of piezasIn) {
    const comp = (p.composicion || 'Float 4mm').trim();
    const list = porComposicion.get(comp) || [];
    for (let i = 0; i < Math.max(1, p.cantidad || 1); i++) {
      list.push({ ...p, cantidad: 1 });
    }
    porComposicion.set(comp, list);
  }

  const planchas: PlanchaVidrio2D[] = [];
  let numGlobal = 1;
  let areaPiezasTotal = 0;
  let areaPlanchasTotal = 0;

  for (const [comp, items] of porComposicion.entries()) {
    // Ordenar de mayor alto a menor para shelf packing
    const sorted = [...items].sort((a, b) => Math.max(b.altoMm, b.anchoMm) - Math.max(a.altoMm, a.anchoMm));

    let currentPlancha: PlanchaVidrio2D = {
      numero: numGlobal++,
      composicion: comp,
      anchoPlanchaMm,
      altoPlanchaMm,
      aprovechamientoPct: 0,
      piezas: [],
    };
    let cursorX = 0;
    let cursorY = 0;
    let shelfHeight = 0;

    const cerrarPlancha = (pl: PlanchaVidrio2D) => {
      if (pl.piezas.length === 0) return;
      const areaUsada = pl.piezas.reduce((s, x) => s + x.anchoMm * x.altoMm, 0);
      const areaHoja = anchoPlanchaMm * altoPlanchaMm;
      pl.aprovechamientoPct = Math.round((areaUsada / areaHoja) * 1000) / 10;
      areaPiezasTotal += areaUsada;
      areaPlanchasTotal += areaHoja;
      planchas.push(pl);
    };

    for (const piece of sorted) {
      let w = Math.min(anchoPlanchaMm, Math.max(100, Math.round(piece.anchoMm)));
      let h = Math.min(altoPlanchaMm, Math.max(100, Math.round(piece.altoMm)));
      let rotada = false;

      // Si cabe mejor rotada para aprovechar el estante actual
      if (cursorX + w > anchoPlanchaMm && cursorX + h <= anchoPlanchaMm && w <= altoPlanchaMm) {
        [w, h] = [h, w];
        rotada = true;
      }

      if (cursorX + w > anchoPlanchaMm) {
        cursorX = 0;
        cursorY += shelfHeight + espacioCorteMm;
        shelfHeight = 0;
      }

      if (cursorY + h > altoPlanchaMm) {
        cerrarPlancha(currentPlancha);
        currentPlancha = {
          numero: numGlobal++,
          composicion: comp,
          anchoPlanchaMm,
          altoPlanchaMm,
          aprovechamientoPct: 0,
          piezas: [],
        };
        cursorX = 0;
        cursorY = 0;
        shelfHeight = 0;
      }

      currentPlancha.piezas.push({
        obraCodigo: piece.obraCodigo,
        etiqueta: piece.etiqueta,
        xMm: cursorX,
        yMm: cursorY,
        anchoMm: w,
        altoMm: h,
        rotada,
      });

      cursorX += w + espacioCorteMm;
      if (h > shelfHeight) shelfHeight = h;
    }

    cerrarPlancha(currentPlancha);
  }

  return {
    anchoPlanchaMm,
    altoPlanchaMm,
    totalPlanchas: planchas.length,
    totalPiezas: planchas.reduce((s, p) => s + p.piezas.length, 0),
    aprovechamientoGlobalPct:
      areaPlanchasTotal > 0 ? Math.round((areaPiezasTotal / areaPlanchasTotal) * 1000) / 10 : 0,
    planchas,
  };
}
