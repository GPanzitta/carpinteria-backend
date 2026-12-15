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

export interface RetazoVidrioLibre2D {
  xMm: number;
  yMm: number;
  anchoMm: number;
  altoMm: number;
}

export interface PlanchaVidrio2D {
  numero: number;
  composicion: string;
  anchoPlanchaMm: number;
  altoPlanchaMm: number;
  aprovechamientoPct: number;
  piezas: PiezaUbicada2D[];
  mayorRetazo?: RetazoVidrioLibre2D | null;
}

export interface PiezaSinUbicar2D {
  obraCodigo: string;
  etiqueta: string;
  composicion: string;
  anchoMm: number;
  altoMm: number;
}

export interface ResultadoOptimizacionVidrio2D {
  anchoPlanchaMm: number;
  altoPlanchaMm: number;
  totalPlanchas: number;
  totalPiezas: number;
  aprovechamientoGlobalPct: number;
  planchas: PlanchaVidrio2D[];
  sinUbicar?: PiezaSinUbicar2D[];
}

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PlanchaEstado {
  composicion: string;
  piezas: PiezaUbicada2D[];
  freeRects: FreeRect[];
}

/**
 * Optimización 2D guillotina (Best-Short-Side-Fit + rotación automática 90°).
 * Cada división de un rectángulo libre produce dos sub-rectángulos disjuntos
 * separados por `espacioCorteMm`, garantizando cortes rectos de mesa vidriera y cero solapamientos.
 */
export function optimizarVidrio2D(
  piezasIn: PiezaVidrioInput[],
  anchoPlanchaMm = 3210,
  altoPlanchaMm = 2400,
  espacioCorteMm = 4,
): ResultadoOptimizacionVidrio2D {
  const sheetW = Math.max(500, Math.round(Number(anchoPlanchaMm || 3210)));
  const sheetH = Math.max(500, Math.round(Number(altoPlanchaMm || 2400)));
  const kerf = Math.max(0, Math.round(Number(espacioCorteMm ?? 4)));

  const porComposicion = new Map<string, PiezaVidrioInput[]>();
  for (const p of piezasIn || []) {
    const comp = (p.composicion || 'Float 4mm').trim();
    const list = porComposicion.get(comp) || [];
    const cant = Math.max(1, Math.round(Number(p.cantidad || 1)));
    for (let i = 0; i < cant; i++) {
      list.push({ ...p, cantidad: 1 });
    }
    porComposicion.set(comp, list);
  }

  const planchas: PlanchaVidrio2D[] = [];
  const sinUbicar: PiezaSinUbicar2D[] = [];
  let areaPiezasTotal = 0;
  let areaPlanchasTotal = 0;
  const areaHoja = sheetW * sheetH;

  for (const [comp, items] of porComposicion.entries()) {
    // Mayor área primero (desempate por lado máximo) reduce fragmentación en las primeras planchas
    const sorted = [...items].sort((a, b) => {
      const areaB = b.anchoMm * b.altoMm;
      const areaA = a.anchoMm * a.altoMm;
      if (areaB !== areaA) return areaB - areaA;
      return Math.max(b.anchoMm, b.altoMm) - Math.max(a.anchoMm, a.altoMm);
    });

    const abiertas: PlanchaEstado[] = [];

    const crearPlancha = (): PlanchaEstado => {
      const pl: PlanchaEstado = {
        composicion: comp,
        piezas: [],
        freeRects: [{ x: 0, y: 0, w: sheetW, h: sheetH }],
      };
      abiertas.push(pl);
      return pl;
    };

    const intentarUbicarEnPlancha = (
      pl: PlanchaEstado,
      pw: number,
      ph: number,
      piece: PiezaVidrioInput,
    ): boolean => {
      let bestRectIdx = -1;
      let bestShort = Number.POSITIVE_INFINITY;
      let bestLong = Number.POSITIVE_INFINITY;
      let bestW = pw;
      let bestH = ph;
      let bestRot = false;

      for (let i = 0; i < pl.freeRects.length; i++) {
        const fr = pl.freeRects[i];
        // Sin rotar
        if (pw <= fr.w && ph <= fr.h) {
          const shortSide = Math.min(fr.w - pw, fr.h - ph);
          const longSide = Math.max(fr.w - pw, fr.h - ph);
          if (shortSide < bestShort || (shortSide === bestShort && longSide < bestLong)) {
            bestRectIdx = i;
            bestShort = shortSide;
            bestLong = longSide;
            bestW = pw;
            bestH = ph;
            bestRot = false;
          }
        }
        // Rotada 90°
        if (pw !== ph && ph <= fr.w && pw <= fr.h) {
          const shortSide = Math.min(fr.w - ph, fr.h - pw);
          const longSide = Math.max(fr.w - ph, fr.h - pw);
          if (shortSide < bestShort || (shortSide === bestShort && longSide < bestLong)) {
            bestRectIdx = i;
            bestShort = shortSide;
            bestLong = longSide;
            bestW = ph;
            bestH = pw;
            bestRot = true;
          }
        }
      }

      if (bestRectIdx < 0) return false;

      const fr = pl.freeRects[bestRectIdx];
      pl.piezas.push({
        obraCodigo: piece.obraCodigo,
        etiqueta: piece.etiqueta,
        xMm: fr.x,
        yMm: fr.y,
        anchoMm: bestW,
        altoMm: bestH,
        rotada: bestRot,
      });

      // División guillotina del rectángulo libre elegido (conserva el bloque remanente más grande)
      pl.freeRects.splice(bestRectIdx, 1);
      const remW = fr.w - bestW - kerf;
      const remH = fr.h - bestH - kerf;

      const optH = [
        { x: fr.x + bestW + kerf, y: fr.y, w: remW, h: bestH },
        { x: fr.x, y: fr.y + bestH + kerf, w: fr.w, h: remH },
      ];
      const optV = [
        { x: fr.x + bestW + kerf, y: fr.y, w: remW, h: fr.h },
        { x: fr.x, y: fr.y + bestH + kerf, w: bestW, h: remH },
      ];

      const maxAreaH = Math.max(
        optH[0].w > 0 && optH[0].h > 0 ? optH[0].w * optH[0].h : 0,
        optH[1].w > 0 && optH[1].h > 0 ? optH[1].w * optH[1].h : 0,
      );
      const maxAreaV = Math.max(
        optV[0].w > 0 && optV[0].h > 0 ? optV[0].w * optV[0].h : 0,
        optV[1].w > 0 && optV[1].h > 0 ? optV[1].w * optV[1].h : 0,
      );

      const elegidos = maxAreaH >= maxAreaV ? optH : optV;
      for (const r of elegidos) {
        if (r.w >= 50 && r.h >= 50) {
          pl.freeRects.push(r);
        }
      }
      return true;
    };

    for (const piece of sorted) {
      const pw = Math.max(50, Math.round(Number(piece.anchoMm || 100)));
      const ph = Math.max(50, Math.round(Number(piece.altoMm || 100)));
      const entraNormal = pw <= sheetW && ph <= sheetH;
      const entraRotada = ph <= sheetW && pw <= sheetH;

      if (!entraNormal && !entraRotada) {
        sinUbicar.push({
          obraCodigo: piece.obraCodigo,
          etiqueta: piece.etiqueta,
          composicion: comp,
          anchoMm: pw,
          altoMm: ph,
        });
        continue;
      }

      let colocada = false;
      for (const pl of abiertas) {
        if (intentarUbicarEnPlancha(pl, pw, ph, piece)) {
          colocada = true;
          break;
        }
      }
      if (!colocada) {
        const nueva = crearPlancha();
        intentarUbicarEnPlancha(nueva, pw, ph, piece);
      }
    }

    for (const pl of abiertas) {
      if (!pl.piezas.length) continue;
      const areaUsada = pl.piezas.reduce((s, x) => s + x.anchoMm * x.altoMm, 0);
      areaPiezasTotal += areaUsada;
      areaPlanchasTotal += areaHoja;

      let mayorRetazo: RetazoVidrioLibre2D | null = null;
      let maxRetArea = 0;
      for (const r of pl.freeRects) {
        if (r.w >= 300 && r.h >= 300 && r.w * r.h > maxRetArea) {
          maxRetArea = r.w * r.h;
          mayorRetazo = { xMm: r.x, yMm: r.y, anchoMm: r.w, altoMm: r.h };
        }
      }

      planchas.push({
        numero: planchas.length + 1,
        composicion: comp,
        anchoPlanchaMm: sheetW,
        altoPlanchaMm: sheetH,
        aprovechamientoPct: Math.round((areaUsada / areaHoja) * 1000) / 10,
        piezas: pl.piezas,
        mayorRetazo,
      });
    }
  }

  return {
    anchoPlanchaMm: sheetW,
    altoPlanchaMm: sheetH,
    totalPlanchas: planchas.length,
    totalPiezas: planchas.reduce((s, p) => s + p.piezas.length, 0),
    aprovechamientoGlobalPct:
      areaPlanchasTotal > 0 ? Math.round((areaPiezasTotal / areaPlanchasTotal) * 1000) / 10 : 0,
    planchas,
    ...(sinUbicar.length ? { sinUbicar } : {}),
  };
}
