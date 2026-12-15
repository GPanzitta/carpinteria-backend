import { exportarPlanCorteCsv, optimizarCortes1D } from './optimizador-corte.util';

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
});
