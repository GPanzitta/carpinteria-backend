import { generarDxfAbertura, generarDxfObra } from './dxf-export.util';
import { calcularDespieceModena } from './motor-modena.util';

describe('Aluar A40, Tecnoperfiles PVC y Exportación CAD DXF', () => {
  it('calcula despiece oficial Aluar A40 y Tecnoperfiles PVC Prime / Ecolife con refuerzo acero y barra 5800 mm', () => {
    const a40 = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'A40',
      anchoMm: 2200,
      altoMm: 1600,
      tipoVidrio: 'DVH',
      conPremarco: true,
    });
    expect(a40.extrusora).toBe('ALUAR');
    expect(a40.largoBarraMm).toBe(6000);
    expect(a40.perfiles.some((p) => p.codigo === '8215')).toBe(true);
    expect(a40.perfiles.some((p) => p.codigo === '8220')).toBe(true);
    expect(a40.perfiles.some((p) => p.codigo === '8216')).toBe(true);

    const pvcPrime = calcularDespieceModena({
      tipologia: 'VCDVH',
      lineaSistema: 'PVC_PRIME',
      anchoMm: 1800,
      altoMm: 1300,
      tipoVidrio: 'DVH',
    });
    expect(pvcPrime.extrusora).toBe('TECNOPERFILES');
    expect(pvcPrime.largoBarraMm).toBe(5800);
    expect(pvcPrime.perfiles.some((p) => p.codigo === '11250')).toBe(true);
    expect(pvcPrime.perfiles.some((p) => p.codigo === '11031')).toBe(true);
    expect(pvcPrime.perfiles.some((p) => p.codigo === '92009')).toBe(true);
  });

  it('genera archivos DXF R12/R2000 válidos con capas CAD para posición individual y obra completa', () => {
    const dxfSingle = generarDxfAbertura({
      etiqueta: 'V-01',
      tipologia: 'VCDVH',
      lineaSistema: 'A40',
      anchoMm: 2000,
      altoMm: 1500,
      conPremarco: true,
    });
    expect(dxfSingle).toContain('AC1009');
    expect(dxfSingle).toContain('LAYER');
    expect(dxfSingle).toContain('MARCO');
    expect(dxfSingle).toContain('HOJA');
    expect(dxfSingle).toContain('VIDRIO');
    expect(dxfSingle).toContain('COTAS');
    expect(dxfSingle).toContain('SIMBOLO_APERTURA');
    expect(dxfSingle.trim().endsWith('EOF')).toBe(true);

    const dxfObra = generarDxfObra({
      codigoObra: 'OBR-2026-TEST',
      nombreObra: 'Casa Nordelta',
      clienteNombre: 'Arq. López',
      aberturas: [
        { etiqueta: 'V-01', tipologia: 'VCDVH', lineaSistema: 'A40', anchoMm: 1800, altoMm: 1400 },
        { etiqueta: 'P-01', tipologia: 'PRR', lineaSistema: 'PVC_ECOLIFE', anchoMm: 950, altoMm: 2100 },
      ],
    });
    expect(dxfObra).toContain('PLANO DE CARPINTERIA CAD');
    expect(dxfObra).toContain('OBR-2026-TEST');
    expect(dxfObra.trim().endsWith('EOF')).toBe(true);
  });
});
