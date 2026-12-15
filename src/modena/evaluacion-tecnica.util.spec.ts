import {
  calcularBeneficiosVolumenObra,
  calcularGeometriaCompuesta,
  combinarEficienciaModulos,
  evaluarEficienciaTermicaAcustica,
  fusionarDespieceCompuesto,
} from './evaluacion-tecnica.util';
import { calcularDespieceModena } from './motor-modena.util';

describe('Evaluación técnica, compuestos y volumen de obra', () => {
  it('calcula menor Uw y mayor dB para Módena RPT + DVH Laminado + Low-E que para Herrero Simple', () => {
    const basica = evaluarEficienciaTermicaAcustica({
      tipologia: 'VC',
      anchoMm: 1500,
      altoMm: 1100,
      tipoVidrio: 'SIMPLE',
      composicionVidrio: 'Float 4mm',
      lineaSistema: 'HERRERO',
    });

    const altaPrestacion = evaluarEficienciaTermicaAcustica({
      tipologia: 'VAR',
      anchoMm: 1200,
      altoMm: 1200,
      tipoVidrio: 'DVH',
      composicionVidrio: 'DVH Laminado 3+3 / 4',
      lineaSistema: 'MODENA_RPT',
      lowE: true,
      osciloBatiente: true,
    });

    expect(altaPrestacion.uw).toBeLessThan(basica.uw);
    expect(altaPrestacion.aislacionAcusticaDb).toBeGreaterThan(basica.aislacionAcusticaDb);
    expect(altaPrestacion.etiquetaEnergetica === 'A+' || altaPrestacion.etiquetaEnergetica === 'A').toBe(true);
    expect(basica.etiquetaEnergetica).toBe('D');
  });

  it('calcula geometría y despiece fusionado en frente compuesto HORIZONTAL y VERTICAL con acople', () => {
    const geomV = calcularGeometriaCompuesta('VERTICAL', '6261', [
      { anchoMm: 1800, altoMm: 1200 },
      { anchoMm: 1800, altoMm: 900 },
    ]);
    expect(geomV.anchoTotalMm).toBe(1800);
    expect(geomV.altoTotalMm).toBe(2140); // 1200 + 900 + 40mm de acople 6261
    expect(geomV.cantAcoples).toBe(1);

    const geomH = calcularGeometriaCompuesta('HORIZONTAL', '6261', [
      { anchoMm: 2000, altoMm: 2100 },
      { anchoMm: 1000, altoMm: 2100 },
    ]);
    expect(geomH.anchoTotalMm).toBe(3040);
    expect(geomH.altoTotalMm).toBe(2100);

    const d1 = calcularDespieceModena({ tipologia: 'PCDVH', anchoMm: 2000, altoMm: 2100, tipoVidrio: 'DVH' });
    const d2 = calcularDespieceModena({ tipologia: 'PFR', anchoMm: 1000, altoMm: 2100, tipoVidrio: 'DVH' });
    const fusion = fusionarDespieceCompuesto(
      {
        tipologia: 'PCDVH',
        anchoTotalMm: geomH.anchoTotalMm,
        altoTotalMm: geomH.altoTotalMm,
        cantidad: 1,
        colorAluminio: 'Negro Anodizado',
        codigoAcople: '6261',
        cantAcoples: geomH.cantAcoples,
        longitudUnionMm: geomH.longitudUnionMm,
      },
      [d1, d2],
    );

    expect(fusion.perfiles.some((p) => p.codigo === '6261' && p.medidaMm === 2100)).toBe(true);
    expect(fusion.vidrios.length).toBe(d1.vidrios.length + d2.vidrios.length);

    const efComb = combinarEficienciaModulos([
      {
        areaM2: 4.2,
        eficiencia: evaluarEficienciaTermicaAcustica({
          tipologia: 'PCDVH',
          anchoMm: 2000,
          altoMm: 2100,
          tipoVidrio: 'DVH',
        }),
      },
      {
        areaM2: 2.1,
        eficiencia: evaluarEficienciaTermicaAcustica({
          tipologia: 'PFR',
          anchoMm: 1000,
          altoMm: 2100,
          tipoVidrio: 'DVH',
        }),
      },
    ]);
    expect(efComb.uw).toBeGreaterThan(1.3);
    expect(efComb.aislacionAcusticaDb).toBeGreaterThanOrEqual(30);
  });

  it('aplica escala de beneficios por volumen y calcula pack de servicios correctamente', () => {
    const unitario = calcularBeneficiosVolumenObra({
      unidades: 1,
      subtotalAberturasArs: 500_000,
      packId: 'LLAVE_EN_MANO',
    });
    expect(unitario.descuentoPorcentaje).toBe(0);
    expect(unitario.medicionBonificadaPct).toBe(0);
    expect(unitario.costoMedicionArs).toBe(45_000);
    expect(unitario.proximoObjetivo).toBeTruthy();

    const tier1 = calcularBeneficiosVolumenObra({
      unidades: 3,
      subtotalAberturasArs: 1_200_000,
      packId: 'LLAVE_EN_MANO',
    });
    expect(tier1.descuentoPorcentaje).toBe(3);
    expect(tier1.medicionBonificadaPct).toBe(50);
    expect(tier1.costoMedicionArs).toBe(22_500);

    const tier2 = calcularBeneficiosVolumenObra({
      unidades: 5,
      subtotalAberturasArs: 2_500_000,
      packId: 'LLAVE_EN_MANO',
    });
    expect(tier2.descuentoPorcentaje).toBe(5);
    expect(tier2.medicionBonificadaPct).toBe(100);
    expect(tier2.costoMedicionArs).toBe(0);

    const tier3 = calcularBeneficiosVolumenObra({
      unidades: 8,
      subtotalAberturasArs: 6_000_000,
      packId: 'ENVIO_OBRA',
    });
    expect(tier3.descuentoPorcentaje).toBe(8);
    expect(tier3.fleteBonificado).toBe(true);
    expect(tier3.costoFleteArs).toBe(0);
    expect(tier3.descuentoMontoArs).toBe(480_000);
    expect(tier3.totalIntegralArs).toBe(5_520_000);

    const fabrica = calcularBeneficiosVolumenObra({
      unidades: 4,
      subtotalAberturasArs: 1_800_000,
      packId: 'SOLO_FABRICA',
      requiereRetiroUsada: true,
    });
    expect(fabrica.costoServiciosArs).toBe(0);
  });
});
