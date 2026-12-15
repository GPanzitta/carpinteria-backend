import { exportarPlanCorteCsv, optimizarCortes1D } from './optimizador-corte.util';
import { optimizarVidrio2D } from './optimizador-vidrio-2d.util';

describe('Optimizador de Corte 1D y Banco de Retazos', () => {
  it('reutiliza retazos del pañol antes de abrir barras nuevas de 6000 mm', () => {
    const res = optimizarCortes1D(
      [
        {
          etiquetaAbertura: 'V-01',
          codigoPerfil: '6200',
          colorAluminio: 'Blanco Pintado',
          medidaMm: 1458,
          corte: '90-90',
          cantidad: 2,
        },
        {
          etiquetaAbertura: 'V-02',
          codigoPerfil: '6200',
          colorAluminio: 'Blanco Pintado',
          medidaMm: 1158,
          corte: '90-90',
          cantidad: 2,
        },
      ],
      [
        {
          id: 'ret-1',
          codigoRetazo: 'RET-6200-1650',
          codigoPerfil: '6200',
          colorAluminio: 'Blanco Pintado',
          largoMm: 1650,
        },
      ],
      { largoBarraMm: 6000, kerfMm: 4, largoMinimoRetazoUtilMm: 400 },
    );

    expect(res.totalRetazosReutilizados).toBe(1);
    expect(res.retazosConsumidosIds).toEqual(['ret-1']);
    expect(res.totalBarrasNuevas).toBe(1);
    expect(res.aprovechamientoGlobalPct).toBeGreaterThan(90);

    const csv = exportarPlanCorteCsv(res);
    expect(csv).toContain('RETAZO(RET-6200-1650)');
    expect(csv).toContain('6200;Blanco Pintado');
  });

  it('respeta largo de barra específico por extrusora (Hydro 6020 mm y Alcemar 6150 mm)', () => {
    const res = optimizarCortes1D([
      {
        etiquetaAbertura: 'V-HYD',
        codigoPerfil: 'ADR 63',
        colorAluminio: 'Negro Anodizado',
        largoBarraMm: 6020,
        medidaMm: 2990,
        corte: '90-90',
        cantidad: 2,
      },
      {
        etiquetaAbertura: 'V-ALC',
        codigoPerfil: '554',
        colorAluminio: 'Gris Grafito',
        largoBarraMm: 6150,
        medidaMm: 3050,
        corte: '90-90',
        cantidad: 2,
      },
    ]);

    const gHydro = res.grupos.find((g) => g.codigoPerfil === 'ADR 63');
    const gAlcemar = res.grupos.find((g) => g.codigoPerfil === '554');
    expect(gHydro?.planBarras[0].largoInicialMm).toBe(6020);
    expect(gAlcemar?.planBarras[0].largoInicialMm).toBe(6150);
    expect(res.totalBarrasNuevas).toBe(2);
  });

  it('optimiza con despunte inicial, largos alternativos, compara estrategias y genera patrones + secuencia tronzadora', () => {
    const res = optimizarCortes1D(
      [
        {
          etiquetaAbertura: 'V-01',
          codigoPerfil: '6200',
          colorAluminio: 'Blanco Pintado',
          medidaMm: 1400,
          corte: '45-45',
          cantidad: 3,
        },
        {
          etiquetaAbertura: 'V-02',
          codigoPerfil: '6200',
          colorAluminio: 'Blanco Pintado',
          medidaMm: 1400,
          corte: '45-45',
          cantidad: 3,
        },
      ],
      [],
      {
        largoBarraMm: 6000,
        largosAlternativosMm: [4500],
        kerfMm: 4,
        perdidaInglete45Mm: 6,
        despunteMm: 15,
        compararEstrategias: true,
        estrategia: 'BEST_FIT',
      },
    );

    const grupo = res.grupos[0];
    expect(grupo.planBarras[0].despunteMm).toBe(15);
    // Primera barra de 6000 mm carga 4x1400; las 2 piezas restantes (~2816 mm) eligen barra alternativa 4500 mm
    expect(grupo.planBarras.some((b) => b.largoInicialMm === 4500)).toBe(true);
    expect(grupo.patronesRepetidos.length).toBeGreaterThan(0);
    expect(res.secuenciaTronzadora.length).toBeGreaterThan(0);
    expect(res.comparativaEstrategias?.length).toBe(3);
  });
});

describe('Optimizador de Corte 2D de Planchas de Vidrio', () => {
  it('empaqueta con cortes guillotina y rotación sin solapamientos ni desbordes de plancha', () => {
    const res = optimizarVidrio2D(
      [
        { obraCodigo: 'OBR-2026-0005', etiqueta: 'PB-01', composicion: 'DVH 4+9+4', anchoMm: 1118, altoMm: 1931, cantidad: 2 },
        { obraCodigo: 'OBR-2026-0005', etiqueta: 'V-01', composicion: 'DVH 4+9+4', anchoMm: 918, altoMm: 1235, cantidad: 2 },
        { obraCodigo: 'OBR-2026-0005', etiqueta: 'V-03', composicion: 'DVH 4+9+4', anchoMm: 668, altoMm: 935, cantidad: 6 },
        { obraCodigo: 'OBR-2026-0005', etiqueta: 'V-02', composicion: 'DVH 4+9+4', anchoMm: 518, altoMm: 835, cantidad: 4 },
      ],
      3210,
      2400,
      4,
    );

    expect(res.totalPiezas).toBe(14);
    expect(res.totalPlanchas).toBeLessThanOrEqual(2);
    expect(res.aprovechamientoGlobalPct).toBeGreaterThan(70);

    for (const pl of res.planchas) {
      for (let i = 0; i < pl.piezas.length; i++) {
        const a = pl.piezas[i];
        expect(a.xMm).toBeGreaterThanOrEqual(0);
        expect(a.yMm).toBeGreaterThanOrEqual(0);
        expect(a.xMm + a.anchoMm).toBeLessThanOrEqual(pl.anchoPlanchaMm);
        expect(a.yMm + a.altoMm).toBeLessThanOrEqual(pl.altoPlanchaMm);
        for (let j = i + 1; j < pl.piezas.length; j++) {
          const b = pl.piezas[j];
          const overlapX = a.xMm < b.xMm + b.anchoMm && a.xMm + a.anchoMm > b.xMm;
          const overlapY = a.yMm < b.yMm + b.altoMm && a.yMm + a.altoMm > b.yMm;
          expect(overlapX && overlapY).toBe(false);
        }
      }
    }
  });
});
