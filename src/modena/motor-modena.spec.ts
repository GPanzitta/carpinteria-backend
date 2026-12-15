import { calcularDespieceModena, seleccionarContravidrio } from './motor-modena.util';

describe('Motor Paramétrico Aluar Módena (Modena.pdf)', () => {
  it('calcula ventana corrediza 2H vidrio simple según tabla pág. 35', () => {
    const res = calcularDespieceModena({
      tipologia: 'VC',
      anchoMm: 1500,
      altoMm: 1100,
      tipoVidrio: 'SIMPLE',
      espesorVidrioMm: 4,
      conPremarco: true,
      conTapapremarco: true,
    });

    const p6201 = res.perfiles.find((p) => p.codigo === '6201');
    const p6200 = res.perfiles.find((p) => p.codigo === '6200');
    const p6203 = res.perfiles.find((p) => p.codigo === '6203');
    const p6204 = res.perfiles.find((p) => p.codigo === '6204' && p.posicion.includes('Zócalo'));

    expect(p6201?.medidaMm).toBe(1100); // H
    expect(p6200?.medidaMm).toBe(1458); // A - 42
    expect(p6203?.medidaMm).toBe(1021); // H - 79
    expect(p6204?.medidaMm).toBe(726); // (A/2) - 24
    expect(res.vidrios[0].cantidad).toBe(2);
    expect(res.accesorios.some((a) => a.codigo === 'R40')).toBe(true);
    expect(res.accesorios.some((a) => a.codigo === 'S9')).toBe(true);
  });

  it('aplica automáticamente zócalo alto 6252 y ruedas reforzadas R42 en puerta corrediza DVH grande (págs. 92-93)', () => {
    const res = calcularDespieceModena({
      tipologia: 'PCDVH',
      anchoMm: 2400,
      altoMm: 2200,
      tipoVidrio: 'DVH',
      espesorVidrioMm: 12,
    });

    expect(res.perfiles.some((p) => p.codigo === '6252')).toBe(true);
    expect(res.perfiles.some((p) => p.codigo === '6251')).toBe(true);
    expect(res.accesorios.some((a) => a.codigo === 'R42')).toBe(true);
    expect(res.validaciones.refuerzosAplicados.length).toBeGreaterThan(0);
  });

  it('selecciona contravidrio correcto para Simple (11mm) vs DVH (25mm) según págs. 26-27', () => {
    expect(seleccionarContravidrio(false, false, false)).toBe('6212');
    expect(seleccionarContravidrio(true, false, false)).toBe('6225');
    expect(seleccionarContravidrio(false, true, false)).toBe('6257');
    expect(seleccionarContravidrio(true, true, false)).toBe('6232');
  });

  it('calcula postigón de rebatir con tablillas 6277 cada paso 55 mm (págs. 77-78)', () => {
    const res = calcularDespieceModena({
      tipologia: 'POR2',
      anchoMm: 1400,
      altoMm: 1200,
    });
    const tablilla = res.perfiles.find((p) => p.codigo === '6277');
    expect(tablilla).toBeDefined();
    expect(tablilla!.medidaMm).toBe(547); // (1400/2) - 153
    expect(tablilla!.cantidad).toBeGreaterThanOrEqual(36);
  });

  it('emite perfiles, pesos reales y largos de barra auténticos para Aluar A30 New, Hydro Rotonda 640 / HA62, Fexa Patagonia Plus y Alcemar Mediterránea', () => {
    const a30 = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'A30_NEW',
      anchoMm: 1800,
      altoMm: 1400,
      tipoVidrio: 'DVH',
      conPremarco: true,
    });
    expect(a30.extrusora).toBe('ALUAR');
    expect(a30.largoBarraMm).toBe(6000);
    expect(a30.perfiles.some((p) => p.codigo === '6036')).toBe(true);
    expect(a30.perfiles.some((p) => p.codigo === '6037')).toBe(true);
    expect(a30.perfiles.some((p) => p.codigo === '6071')).toBe(true);
    expect(a30.perfiles.some((p) => p.codigo === '6021')).toBe(true);

    const hydroR640 = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'HYDRO_ROTONDA_640',
      anchoMm: 1800,
      altoMm: 1400,
      tipoVidrio: 'DVH',
      conPremarco: true,
    });
    expect(hydroR640.extrusora).toBe('HYDRO');
    expect(hydroR640.largoBarraMm).toBe(6020);
    expect(hydroR640.perfiles.some((p) => p.codigo === 'ADR 63')).toBe(true);
    expect(hydroR640.perfiles.some((p) => p.codigo === 'ADR 374')).toBe(true);
    expect(hydroR640.perfiles.some((p) => p.codigo === 'ADR 230')).toBe(true);

    const fexa = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'FEXA_PATAGONIA',
      anchoMm: 1800,
      altoMm: 1400,
      tipoVidrio: 'DVH',
    });
    expect(fexa.extrusora).toBe('FEXA');
    expect(fexa.perfiles.some((p) => p.codigo === '03401')).toBe(true);
    expect(fexa.perfiles.some((p) => p.codigo === '03433')).toBe(true);

    const fexaAbrir = calcularDespieceModena({
      tipologia: 'VAR',
      lineaSistema: 'FEXA_PATAGONIA',
      anchoMm: 900,
      altoMm: 1200,
      tipoVidrio: 'DVH',
    });
    expect(fexaAbrir.contravidrio?.codigo).toBe('03425');

    const ha62 = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'HYDRO_HA62',
      anchoMm: 2000,
      altoMm: 1400,
      tipoVidrio: 'DVH',
    });
    expect(ha62.extrusora).toBe('HYDRO');
    expect(ha62.largoBarraMm).toBe(6020);
    expect(ha62.perfiles.some((p) => p.codigo === 'ADR 1768')).toBe(true);

    const rpt = calcularDespieceModena({
      tipologia: 'VAR',
      lineaSistema: 'MODENA_RPT',
      anchoMm: 850,
      altoMm: 1200,
      tipoVidrio: 'DVH',
    });
    expect(rpt.perfiles.some((p) => p.codigo === 'RPT-035')).toBe(true);
    expect(rpt.perfiles.some((p) => p.codigo === 'RPT-036')).toBe(true);

    const alcemar = calcularDespieceModena({
      tipologia: 'PCDVH',
      lineaSistema: 'ALCEMAR_MEDITERRANEA',
      anchoMm: 2000,
      altoMm: 2100,
      tipoVidrio: 'DVH',
    });
    expect(alcemar.extrusora).toBe('ALCEMAR');
    expect(alcemar.largoBarraMm).toBe(6150);
    expect(alcemar.perfiles.some((p) => p.codigo === '554')).toBe(true);
    expect(alcemar.perfiles.some((p) => p.codigo === '817')).toBe(true);

    const herrero = calcularDespieceModena({
      tipologia: 'VC',
      lineaSistema: 'HERRERO',
      anchoMm: 1500,
      altoMm: 1100,
      tipoVidrio: 'SIMPLE',
    });
    expect(herrero.perfiles.some((p) => p.codigo === '3501')).toBe(true);
    expect(herrero.perfiles.some((p) => p.codigo === '3508')).toBe(true);
    expect(herrero.resumenPeso.pesoAluminioPorUnidadKg).toBeLessThan(a30.resumenPeso.pesoAluminioPorUnidadKg);
  });
});
