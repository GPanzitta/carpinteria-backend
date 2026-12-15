import { calcularDespieceModena, type DespieceAberturaResult, type TipologiaModena } from './motor-modena.util';
import { CATALOGO_LINEAS_EXTRUSORAS, normalizarLineaSistema } from './catalogos-extrusoras';

export interface DxfAberturaInput {
  etiqueta?: string;
  ubicacionObra?: string;
  tipologia: TipologiaModena;
  lineaSistema?: string;
  anchoMm: number;
  altoMm: number;
  colorAluminio?: string;
  tipoVidrio?: 'SIMPLE' | 'DVH' | 'TABLILLA';
  composicionVidrio?: string;
  conPremarco?: boolean;
  conTravesano?: boolean;
  osciloBatiente?: boolean;
  despiece?: DespieceAberturaResult;
}

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toFixed(2);
}

function dxfLine(layer: string, x1: number, y1: number, x2: number, y2: number, color?: number): string {
  return [
    '0',
    'LINE',
    '8',
    layer,
    ...(color !== undefined ? ['62', String(color)] : []),
    '10',
    fmt(x1),
    '20',
    fmt(y1),
    '30',
    '0.00',
    '11',
    fmt(x2),
    '21',
    fmt(y2),
    '31',
    '0.00',
  ].join('\n');
}

function dxfRect(layer: string, x: number, y: number, w: number, h: number, color?: number): string[] {
  return [
    dxfLine(layer, x, y, x + w, y, color),
    dxfLine(layer, x + w, y, x + w, y + h, color),
    dxfLine(layer, x + w, y + h, x, y + h, color),
    dxfLine(layer, x, y + h, x, y, color),
  ];
}

function dxfText(layer: string, x: number, y: number, h: number, texto: string, rot = 0, color?: number): string {
  const clean = String(texto || '')
    .replace(/[\r\n]+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return [
    '0',
    'TEXT',
    '8',
    layer,
    ...(color !== undefined ? ['62', String(color)] : []),
    '10',
    fmt(x),
    '20',
    fmt(y),
    '30',
    '0.00',
    '40',
    fmt(h),
    '50',
    fmt(rot),
    '1',
    clean,
  ].join('\n');
}

function construirEntidadesAbertura(
  item: DxfAberturaInput,
  offsetX: number,
  offsetY: number,
): string[] {
  const entidades: string[] = [];
  const W = Math.max(300, Math.round(item.anchoMm || 1200));
  const H = Math.max(300, Math.round(item.altoMm || 1100));
  const tip = String(item.tipologia || 'VCDVH').toUpperCase() as TipologiaModena;
  const lin = normalizarLineaSistema(item.lineaSistema);
  const spec = CATALOGO_LINEAS_EXTRUSORAS[lin];
  const marcoAncho = Math.min(72, Math.max(36, spec.anchoMarcoVisualMm || 52));

  // Premarco exterior punteado simulado si aplica
  if (item.conPremarco) {
    entidades.push(...dxfRect('MARCO', offsetX - 18, offsetY - 18, W + 36, H + 36, 8));
  }

  // Marco exterior e interior
  entidades.push(...dxfRect('MARCO', offsetX, offsetY, W, H, 5));
  entidades.push(...dxfRect('MARCO', offsetX + marcoAncho, offsetY + marcoAncho, W - marcoAncho * 2, H - marcoAncho * 2, 5));

  const innerX = offsetX + marcoAncho;
  const innerY = offsetY + marcoAncho;
  const innerW = Math.max(100, W - marcoAncho * 2);
  const innerH = Math.max(100, H - marcoAncho * 2);

  // Hojas / Paños según tipología
  const is3H = tip.includes('3H');
  const is2H = tip.startsWith('VC') || tip.startsWith('PC') || tip.endsWith('2') || tip === 'POR2';
  const isCorr = tip.startsWith('VC') || tip.startsWith('PC');
  const hojas = is3H ? 3 : is2H ? 2 : 1;
  const pasoX = innerW / hojas;
  const sashFrame = 36;

  for (let i = 0; i < hojas; i++) {
    const sx = innerX + i * pasoX;
    entidades.push(...dxfRect('HOJA', sx, innerY, pasoX, innerH, 3));
    entidades.push(...dxfRect('VIDRIO', sx + sashFrame, innerY + sashFrame, Math.max(40, pasoX - sashFrame * 2), Math.max(40, innerH - sashFrame * 2), 4));

    if (item.conTravesano) {
      const ty = innerY + innerH / 2;
      entidades.push(dxfLine('HOJA', sx + sashFrame, ty - 14, sx + pasoX - sashFrame, ty - 14, 3));
      entidades.push(dxfLine('HOJA', sx + sashFrame, ty + 14, sx + pasoX - sashFrame, ty + 14, 3));
    }

    const cx = sx + pasoX / 2;
    const cy = innerY + innerH / 2;
    if (isCorr) {
      const dir = i % 2 === 0 ? 1 : -1;
      const len = Math.min(180, pasoX * 0.25);
      entidades.push(dxfLine('SIMBOLO_APERTURA', cx - len * dir, cy, cx + len * dir, cy, 1));
      entidades.push(dxfLine('SIMBOLO_APERTURA', cx + len * dir, cy, cx + (len - 35) * dir, cy + 25, 1));
      entidades.push(dxfLine('SIMBOLO_APERTURA', cx + len * dir, cy, cx + (len - 35) * dir, cy - 25, 1));
    } else if (tip === 'PFR' || tip === 'PFC') {
      entidades.push(dxfLine('SIMBOLO_APERTURA', sx + sashFrame, innerY + sashFrame, sx + pasoX - sashFrame, innerY + innerH - sashFrame, 8));
      entidades.push(dxfLine('SIMBOLO_APERTURA', sx + sashFrame, innerY + innerH - sashFrame, sx + pasoX - sashFrame, innerY + sashFrame, 8));
    } else if (tip.startsWith('VB') || tip.startsWith('VP')) {
      entidades.push(dxfLine('SIMBOLO_APERTURA', sx, innerY, cx, innerY + innerH, 1));
      entidades.push(dxfLine('SIMBOLO_APERTURA', sx + pasoX, innerY, cx, innerY + innerH, 1));
    } else {
      // Abrir / Rebatir
      const hingeLeft = i % 2 === 0;
      const hx = hingeLeft ? sx : sx + pasoX;
      const ox = hingeLeft ? sx + pasoX : sx;
      entidades.push(dxfLine('SIMBOLO_APERTURA', hx, innerY, ox, cy, 1));
      entidades.push(dxfLine('SIMBOLO_APERTURA', hx, innerY + innerH, ox, cy, 1));
      if (item.osciloBatiente) {
        entidades.push(dxfLine('SIMBOLO_APERTURA', sx, innerY, cx, innerY + innerH, 2));
        entidades.push(dxfLine('SIMBOLO_APERTURA', sx + pasoX, innerY, cx, innerY + innerH, 2));
      }
    }
  }

  // Cotas externas (Ancho superior, Alto izquierdo)
  const yCota = offsetY + H + 110;
  entidades.push(dxfLine('COTAS', offsetX, offsetY + H + 20, offsetX, yCota + 20, 2));
  entidades.push(dxfLine('COTAS', offsetX + W, offsetY + H + 20, offsetX + W, yCota + 20, 2));
  entidades.push(dxfLine('COTAS', offsetX, yCota, offsetX + W, yCota, 2));
  entidades.push(dxfText('COTAS', offsetX + W / 2 - 90, yCota + 22, 42, `${W} mm`, 0, 2));

  const xCota = offsetX - 110;
  entidades.push(dxfLine('COTAS', offsetX - 20, offsetY, xCota - 20, offsetY, 2));
  entidades.push(dxfLine('COTAS', offsetX - 20, offsetY + H, xCota - 20, offsetY + H, 2));
  entidades.push(dxfLine('COTAS', xCota, offsetY, xCota, offsetY + H, 2));
  entidades.push(dxfText('COTAS', xCota - 25, offsetY + H / 2 - 70, 42, `${H} mm`, 90, 2));

  // Sección de corte lateral simplificada a la derecha (profundidad real spec.espesorMarcoMm)
  const secX = offsetX + W + 90;
  const prof = spec.espesorMarcoMm || 45;
  entidades.push(...dxfRect('SECCION', secX, offsetY, prof, H, 6));
  entidades.push(dxfText('SECCION', secX, offsetY - 45, 24, `CORTE A-A (${prof}mm)`, 0, 6));

  // Rótulo inferior
  const lbl = `${item.etiqueta || 'POS-01'} | ${tip} (${W}x${H} mm) | ${spec.nombreCorto}`;
  const sub = `${item.colorAluminio || 'Blanco Pintado'} | ${item.composicionVidrio || 'DVH 4+9+4'} | Ub: ${item.ubicacionObra || 'General'}`;
  entidades.push(dxfText('TEXTO', offsetX, offsetY - 75, 36, lbl, 0, 7));
  entidades.push(dxfText('TEXTO', offsetX, offsetY - 120, 26, sub, 0, 7));

  return entidades;
}

function envolverDxf(entidades: string[]): string {
  const layers = [
    ['MARCO', '5'],
    ['HOJA', '3'],
    ['VIDRIO', '4'],
    ['COTAS', '2'],
    ['SIMBOLO_APERTURA', '1'],
    ['SECCION', '6'],
    ['TEXTO', '7'],
  ]
    .map(
      ([nom, col]) =>
        `0\nLAYER\n2\n${nom}\n70\n0\n62\n${col}\n6\nCONTINUOUS`,
    )
    .join('\n');

  return [
    '0',
    'SECTION',
    '2',
    'HEADER',
    '9',
    '$ACADVER',
    '1',
    'AC1009',
    '9',
    '$INSUNITS',
    '70',
    '4',
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'TABLES',
    '0',
    'TABLE',
    '2',
    'LAYER',
    '70',
    '7',
    layers,
    '0',
    'ENDTAB',
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'ENTITIES',
    entidades.join('\n'),
    '0',
    'ENDSEC',
    '0',
    'EOF',
  ].join('\n');
}

export function generarDxfAbertura(input: DxfAberturaInput): string {
  const desp =
    input.despiece ??
    calcularDespieceModena({
      tipologia: input.tipologia,
      lineaSistema: input.lineaSistema,
      anchoMm: input.anchoMm,
      altoMm: input.altoMm,
      tipoVidrio: input.tipoVidrio,
      composicionVidrio: input.composicionVidrio,
      colorAluminio: input.colorAluminio,
      conPremarco: input.conPremarco,
      conTravesano: input.conTravesano,
      osciloBatiente: input.osciloBatiente,
    });
  const ents = construirEntidadesAbertura({ ...input, despiece: desp }, 0, 0);
  return envolverDxf(ents);
}

export function generarDxfObra(params: {
  codigoObra: string;
  nombreObra: string;
  clienteNombre?: string | null;
  aberturas: DxfAberturaInput[];
}): string {
  const entidades: string[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let filaAltoMax = 0;
  let maxAnchoUsado = 0;

  entidades.push(
    dxfText(
      'TEXTO',
      0,
      -260,
      58,
      `PLANO DE CARPINTERIA CAD - ${params.codigoObra} - ${params.nombreObra} (${params.clienteNombre || 'Cliente'})`,
      0,
      7,
    ),
  );

  for (let i = 0; i < (params.aberturas || []).length; i++) {
    const ab = params.aberturas[i];
    const w = Math.max(400, Number(ab.anchoMm || 1200));
    const h = Math.max(400, Number(ab.altoMm || 1100));
    if (i > 0 && i % 4 === 0) {
      cursorX = 0;
      cursorY -= filaAltoMax + 520;
      filaAltoMax = 0;
    }
    entidades.push(...construirEntidadesAbertura(ab, cursorX, cursorY));
    cursorX += w + 550;
    filaAltoMax = Math.max(filaAltoMax, h);
    maxAnchoUsado = Math.max(maxAnchoUsado, cursorX);
  }

  // Recuadro general de lámina
  if (maxAnchoUsado > 0) {
    entidades.push(...dxfRect('TEXTO', -250, cursorY - 220, maxAnchoUsado + 250, Math.abs(cursorY) + filaAltoMax + 620, 7));
  }

  return envolverDxf(entidades);
}
