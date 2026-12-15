export interface CatalogoQueryFiltros {
  q?: string;
  familia?: string;
  linea?: string;
  vidrio?: string;
  color?: string;
  ambiente?: string;
  soloStock?: boolean;
  precioMin?: number;
  precioMax?: number;
  orden?: string;
}

export function clasificarFamiliaCatalogo(tipologia = '', nombre = ''): string {
  const tx = `${tipologia} ${nombre}`.toUpperCase();
  if (tx.includes('PCDVH') || tx.startsWith('PC') || tx.includes('BALC') || tx.startsWith('PR') || tx.includes('PUERTA') || tx.startsWith('PV')) {
    return 'PUERTA';
  }
  if (tx.startsWith('VC') || tx.includes('CORREDIZA')) return 'CORR';
  if (tx.startsWith('VA') || tx.startsWith('POR') || tx.includes('ABRIR') || tx.includes('OSCILO') || tx.includes('POSTIG')) {
    return 'BAT';
  }
  return 'FIJO';
}

export function clasificarTipoVidrioCatalogo(comp = ''): string {
  const v = comp.toUpperCase();
  if (v.includes('DVH') || v.includes('HERMETIC') || v.includes('SOLAR')) return 'DVH';
  if (v.includes('LAMINADO') || v.includes('3+3') || v.includes('4+4')) return 'LAMINADO';
  if (v.includes('ESMERILADO') || v.includes('PACIFIC') || v.includes('OPAC')) return 'ESMERILADO';
  return 'SIMPLE';
}

export function filtrarYOrdenarCatalogoPublico<
  T extends {
    nombre: string;
    tipologia: string;
    anchoMm: number;
    altoMm: number;
    colorAluminio: string;
    composicionVidrio: string;
    lineaSistema?: string;
    ambiente?: string;
    precioVenta: number | string;
    stockListo?: number | boolean;
  },
>(items: T[], filtros: CatalogoQueryFiltros): T[] {
  const q = String(filtros.q || '').trim().toLowerCase();
  const fam = String(filtros.familia || '').trim().toUpperCase();
  const lin = String(filtros.linea || '').trim().toUpperCase();
  const vid = String(filtros.vidrio || '').trim().toUpperCase();
  const col = String(filtros.color || '').trim().toLowerCase();
  const amb = String(filtros.ambiente || '').trim().toLowerCase();
  const soloStock = Boolean(filtros.soloStock);
  const pMin = Number(filtros.precioMin || 0);
  const pMax = Number(filtros.precioMax || 0);

  const filtrados = (items || []).filter((item) => {
    if (soloStock && Number(item.stockListo || 0) <= 0) return false;
    const precio = Number(item.precioVenta || 0);
    if (pMin > 0 && precio < pMin) return false;
    if (pMax > 0 && precio > pMax) return false;
    if (fam && fam !== 'TODAS' && clasificarFamiliaCatalogo(item.tipologia, item.nombre) !== fam) return false;
    if (lin && lin !== 'TODAS' && String(item.lineaSistema || 'MODENA').toUpperCase() !== lin) return false;
    if (vid && vid !== 'TODOS' && clasificarTipoVidrioCatalogo(item.composicionVidrio) !== vid) return false;
    if (col && !String(item.colorAluminio || '').toLowerCase().includes(col)) return false;
    if (amb && !String(item.ambiente || '').toLowerCase().includes(amb)) return false;
    if (q) {
      const dimMm = `${item.anchoMm}x${item.altoMm}`;
      const dimCm = `${Math.round(item.anchoMm / 10)}x${Math.round(item.altoMm / 10)}`;
      const blob = `${item.nombre} ${item.tipologia} ${item.colorAluminio} ${item.composicionVidrio} ${item.lineaSistema || ''} ${item.ambiente || ''} ${dimMm} ${dimCm}`.toLowerCase();
      const tokens = q.split(/\s+/).filter(Boolean);
      if (!tokens.every((tk) => blob.includes(tk))) return false;
    }
    return true;
  });

  const orden = String(filtros.orden || '').toLowerCase();
  return [...filtrados].sort((a, b) => {
    if (orden === 'precio_asc') return Number(a.precioVenta) - Number(b.precioVenta);
    if (orden === 'precio_desc') return Number(b.precioVenta) - Number(a.precioVenta);
    if (orden === 'ancho_asc') return Number(a.anchoMm) - Number(b.anchoMm);
    if (orden === 'ancho_desc') return Number(b.anchoMm) - Number(a.anchoMm);
    if (orden === 'stock_primero') return Number(b.stockListo || 0) - Number(a.stockListo || 0);
    return Number(Boolean(b.stockListo)) - Number(Boolean(a.stockListo)) || Number(a.precioVenta) - Number(b.precioVenta);
  });
}
