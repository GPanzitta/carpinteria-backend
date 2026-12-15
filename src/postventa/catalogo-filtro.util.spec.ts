import { clasificarFamiliaCatalogo, clasificarTipoVidrioCatalogo, filtrarYOrdenarCatalogoPublico } from './catalogo-filtro.util';

describe('catalogo-filtro.util', () => {
  const muestras = [
    {
      nombre: 'Ventana Corrediza Herrero 1200x1100 Float 4mm',
      tipologia: 'VC',
      anchoMm: 1200,
      altoMm: 1100,
      colorAluminio: 'Blanco Pintado',
      composicionVidrio: 'Float 4mm',
      lineaSistema: 'HERRERO',
      ambiente: 'Cocina',
      precioVenta: 198000,
      stockListo: 9,
    },
    {
      nombre: 'Ventana Corrediza A30 New DVH 1800x1400',
      tipologia: 'VCDVH',
      anchoMm: 1800,
      altoMm: 1400,
      colorAluminio: 'Negro Anodizado',
      composicionVidrio: 'DVH 4+12+4',
      lineaSistema: 'A30_NEW',
      ambiente: 'Living / Comedor',
      precioVenta: 685000,
      stockListo: 0,
    },
    {
      nombre: 'Banderola Baño Módena 600x450 Esmerilado',
      tipologia: 'VBR',
      anchoMm: 600,
      altoMm: 450,
      colorAluminio: 'Blanco Pintado',
      composicionVidrio: 'Esmerilado / Pacific 4mm',
      lineaSistema: 'MODENA',
      ambiente: 'Baño',
      precioVenta: 135000,
      stockListo: 4,
    },
  ];

  it('clasifica correctamente familias y vidrios técnicos', () => {
    expect(clasificarFamiliaCatalogo('VCDVH', 'Ventana Corrediza')).toBe('CORR');
    expect(clasificarFamiliaCatalogo('PCDVH', 'Puerta Balcón')).toBe('PUERTA');
    expect(clasificarFamiliaCatalogo('VAR', 'Oscilobatiente')).toBe('BAT');
    expect(clasificarFamiliaCatalogo('VBR', 'Banderola')).toBe('FIJO');
    expect(clasificarTipoVidrioCatalogo('DVH Control Solar')).toBe('DVH');
    expect(clasificarTipoVidrioCatalogo('Laminado Seguridad 3+3')).toBe('LAMINADO');
    expect(clasificarTipoVidrioCatalogo('Esmerilado 4mm')).toBe('ESMERILADO');
    expect(clasificarTipoVidrioCatalogo('Float 4mm')).toBe('SIMPLE');
  });

  it('filtra por medidas ingresadas en centímetros (180x140 -> 1800x1400) y línea', () => {
    const res = filtrarYOrdenarCatalogoPublico(muestras, { q: '180x140', linea: 'A30_NEW' });
    expect(res).toHaveLength(1);
    expect(res[0].tipologia).toBe('VCDVH');
  });

  it('filtra por stock inmediato, vidrio y ordena por precio ascendente/descendente', () => {
    const conStock = filtrarYOrdenarCatalogoPublico(muestras, { soloStock: true, orden: 'precio_asc' });
    expect(conStock.map((x) => x.tipologia)).toEqual(['VBR', 'VC']);

    const dvh = filtrarYOrdenarCatalogoPublico(muestras, { vidrio: 'DVH' });
    expect(dvh).toHaveLength(1);
    expect(dvh[0].colorAluminio).toBe('Negro Anodizado');
  });
});
