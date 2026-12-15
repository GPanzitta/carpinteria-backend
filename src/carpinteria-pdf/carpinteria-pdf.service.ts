import { Injectable } from '@nestjs/common';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { renderizarPdf } from './pdf-render';
import { Obra } from '../obras/entities/obra.entity';
import type { ResultadoOptimizacionObra } from '../optimizador/optimizador-corte.util';
import { CATALOGO_LINEAS_EXTRUSORAS, normalizarLineaSistema } from '../modena/catalogos-extrusoras';

export type TipoPdfCarpinteria = 'presupuesto' | 'orden-corte' | 'pedido-vidrios' | 'remito-obra' | 'certificado-garantia';

function money(n: number | string): string {
  const num = Number(n || 0);
  return '$ ' + num.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatFechaAr(dateInput?: Date | string | null): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toLocaleDateString('es-AR');
  return d.toLocaleDateString('es-AR');
}

function sumarDiasAr(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, dias));
  return d.toLocaleDateString('es-AR');
}

function dibujarCroquisAberturaPdf(ab: any) {
  const ancho = Math.max(300, Number(ab.anchoMm || 1200));
  const alto = Math.max(300, Number(ab.altoMm || 1100));
  const ratio = Math.max(0.4, Math.min(2.0, ancho / alto));
  const maxW = 86;
  const maxH = 74;
  const w = ratio >= 1 ? maxW : Math.round(maxH * ratio);
  const h = ratio >= 1 ? Math.round(maxW / ratio) : maxH;

  const ox = 28;
  const oy = 14;
  const yCotaSup = 6;
  const xCotaIzq = 14;
  const tip = String(ab.tipologia || '').toUpperCase();

  const shapes: any[] = [
    // Cota Ancho (superior)
    { type: 'line', x1: ox, y1: yCotaSup - 3, x2: ox, y2: oy - 2, lineWidth: 0.55, lineColor: '#6B655D' },
    { type: 'line', x1: ox + w, y1: yCotaSup - 3, x2: ox + w, y2: oy - 2, lineWidth: 0.55, lineColor: '#6B655D' },
    { type: 'line', x1: ox, y1: yCotaSup, x2: ox + w, y2: yCotaSup, lineWidth: 0.75, lineColor: '#22201D' },
    { type: 'line', x1: ox - 2, y1: yCotaSup + 2, x2: ox + 2, y2: yCotaSup - 2, lineWidth: 0.9, lineColor: '#22201D' },
    { type: 'line', x1: ox + w - 2, y1: yCotaSup + 2, x2: ox + w + 2, y2: yCotaSup - 2, lineWidth: 0.9, lineColor: '#22201D' },

    // Cota Alto (izquierda)
    { type: 'line', x1: xCotaIzq - 3, y1: oy, x2: ox - 2, y2: oy, lineWidth: 0.55, lineColor: '#6B655D' },
    { type: 'line', x1: xCotaIzq - 3, y1: oy + h, x2: ox - 2, y2: oy + h, lineWidth: 0.55, lineColor: '#6B655D' },
    { type: 'line', x1: xCotaIzq, y1: oy, x2: xCotaIzq, y2: oy + h, lineWidth: 0.75, lineColor: '#22201D' },
    { type: 'line', x1: xCotaIzq - 2, y1: oy + 2, x2: xCotaIzq + 2, y2: oy - 2, lineWidth: 0.9, lineColor: '#22201D' },
    { type: 'line', x1: xCotaIzq - 2, y1: oy + h + 2, x2: xCotaIzq + 2, y2: oy + h - 2, lineWidth: 0.9, lineColor: '#22201D' },
  ];

  // Premarco punteado
  if (ab.conPremarco) {
    shapes.push({
      type: 'rect',
      x: ox - 3,
      y: oy - 3,
      w: w + 6,
      h: h + 6,
      lineWidth: 0.6,
      lineColor: '#9A5D33',
      dash: { length: 3, space: 2 },
    });
  }

  // Marco exterior + vidrio técnico
  shapes.push(
    { type: 'rect', x: ox, y: oy, w, h, color: '#FAF8F4', lineColor: '#22201D', lineWidth: 1.2 },
    { type: 'rect', x: ox + 4, y: oy + 4, w: w - 8, h: h - 8, color: '#E8F2EE', lineColor: '#2D4A3E', lineWidth: 0.7 },
  );

  // División interna según tipología
  if (tip.includes('3H')) {
    const t1 = ox + w / 3;
    const t2 = ox + (2 * w) / 3;
    shapes.push(
      { type: 'line', x1: t1, y1: oy + 4, x2: t1, y2: oy + h - 4, lineWidth: 1, lineColor: '#22201D' },
      { type: 'line', x1: t2, y1: oy + 4, x2: t2, y2: oy + h - 4, lineWidth: 1, lineColor: '#22201D' },
    );
  } else if (tip.startsWith('VC') || tip.startsWith('PC') || tip.includes('CORREDIZA')) {
    const mid = ox + w / 2;
    const cy = oy + h / 2;
    shapes.push(
      { type: 'line', x1: mid, y1: oy + 4, x2: mid, y2: oy + h - 4, lineWidth: 1.2, lineColor: '#22201D' },
      // Flechas esquemáticas de corredera
      { type: 'line', x1: ox + w * 0.16, y1: cy, x2: ox + w * 0.36, y2: cy, lineWidth: 0.85, lineColor: '#2D4A3E' },
      { type: 'line', x1: ox + w * 0.64, y1: cy, x2: ox + w * 0.84, y2: cy, lineWidth: 0.85, lineColor: '#2D4A3E' },
    );
  } else if (tip.includes('2') && (tip.includes('VAR') || tip.includes('PRR') || tip.includes('POR'))) {
    const mid = ox + w / 2;
    shapes.push(
      { type: 'line', x1: mid, y1: oy + 4, x2: mid, y2: oy + h - 4, lineWidth: 1.1, lineColor: '#22201D' },
      { type: 'line', x1: ox + 4, y1: oy + 4, x2: mid, y2: oy + h / 2, lineWidth: 0.55, lineColor: '#2D4A3E', dash: { length: 2, space: 2 } },
      { type: 'line', x1: ox + 4, y1: oy + h - 4, x2: mid, y2: oy + h / 2, lineWidth: 0.55, lineColor: '#2D4A3E', dash: { length: 2, space: 2 } },
    );
  } else if (!tip.startsWith('PF')) {
    // Hoja de abrir / banderola / proyectante (líneas punteadas de batiente)
    shapes.push(
      { type: 'line', x1: ox + 4, y1: oy + 4, x2: ox + w - 4, y2: oy + h / 2, lineWidth: 0.55, lineColor: '#2D4A3E', dash: { length: 2, space: 2 } },
      { type: 'line', x1: ox + 4, y1: oy + h - 4, x2: ox + w - 4, y2: oy + h / 2, lineWidth: 0.55, lineColor: '#2D4A3E', dash: { length: 2, space: 2 } },
    );
  }

  if (ab.conTravesano) {
    const ty = oy + h * 0.62;
    shapes.push({ type: 'line', x1: ox + 4, y1: ty, x2: ox + w - 4, y2: ty, lineWidth: 1.2, lineColor: '#22201D' });
  }

  return {
    width: 126,
    stack: [
      { text: `ANCHO: ${ancho} mm`, font: 'FigtreeSemi', fontSize: 7, color: '#2D4A3E', alignment: 'center' as const, margin: [14, 0, 0, 1] },
      { canvas: shapes },
      { text: `ALTO: ${alto} mm`, font: 'FigtreeSemi', fontSize: 7, color: '#2D4A3E', alignment: 'center' as const, margin: [14, 2, 0, 0] },
    ],
  };
}

@Injectable()
export class CarpinteriaPdfService {
  async generar(obra: Obra, tipo: TipoPdfCarpinteria, nombreEmpresa = 'Carpintería de Aluminio Módena'): Promise<Buffer> {
    const aberturas = obra.aberturas ?? [];
    const dsHead = (obra.datosSolicitudJson || {}) as any;
    const telCli = dsHead.telefono || dsHead.whatsapp || '';
    const emailCli = dsHead.email || '';
    const docCli = dsHead.documento || dsHead.cuitCliente || '';
    const ivaCli = dsHead.condicionIva || '';
    const totalUnidades = aberturas.reduce((s, a) => s + Math.max(1, Number(a.cantidad || 1)), 0);
    const lineasObraNombres = Array.from(
      new Set(
        aberturas.map((a) => {
          const lin = (a.despieceJson as any)?.personalizacion?.lineaSistema || (a.despieceJson as any)?.lineaSistema;
          return CATALOGO_LINEAS_EXTRUSORAS[normalizarLineaSistema(lin)]?.nombreCorto || 'Aluar Módena';
        }),
      ),
    );
    const subtituloSistemas = lineasObraNombres.length ? lineasObraNombres.join(' · ') : 'Aluar / Hydro / Fexa / Alcemar';

    const headerBar = (titulo: string, subtitulo: string) => [
      {
        columns: [
          {
            stack: [
              { text: nombreEmpresa.toUpperCase(), font: 'Montserrat', fontSize: 12, bold: true, color: '#22201D' },
              { text: `Sistemas ${subtituloSistemas} · Carpintería Integral de Aluminio y DVH`, font: 'Figtree', fontSize: 8.5, color: '#6B655D' },
            ],
          },
          {
            width: 210,
            alignment: 'right' as const,
            stack: [
              { text: titulo, font: 'Montserrat', fontSize: 11, bold: true, color: '#2D4A3E' },
              { text: `${obra.codigo} · ${subtitulo}`, font: 'FigtreeSemi', fontSize: 8.5, color: '#9A5D33' },
              { text: `Emitido: ${formatFechaAr(new Date())}`, font: 'Figtree', fontSize: 7.5, color: '#6B655D' },
            ],
          },
        ],
        margin: [0, 0, 0, 8] as [number, number, number, number],
      },
      { canvas: [{ type: 'line' as const, x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: '#2D4A3E' }], margin: [0, 0, 0, 8] as [number, number, number, number] },
      {
        table: {
          widths: ['*', '*'],
          body: [
            [
              {
                fillColor: '#F6F2EA',
                margin: [8, 6, 8, 6],
                stack: [
                  { text: 'OBRA / PROYECTO', font: 'FigtreeSemi', fontSize: 7, color: '#9A5D33' },
                  { text: `${obra.nombreObra || 'Obra s/n'} (${totalUnidades} abertura${totalUnidades === 1 ? '' : 's'})`, font: 'FigtreeSemi', fontSize: 9.5, color: '#22201D' },
                  { text: `Dirección: ${obra.direccionObra || 'A confirmar en medición'}`, font: 'Figtree', fontSize: 8, color: '#4A463F' },
                ],
              },
              {
                fillColor: '#F6F2EA',
                margin: [8, 6, 8, 6],
                stack: [
                  { text: 'CLIENTE Y CONTACTO', font: 'FigtreeSemi', fontSize: 7, color: '#2D4A3E' },
                  { text: obra.clienteNombre || 'Consumidor Final', font: 'FigtreeSemi', fontSize: 9.5, color: '#22201D' },
                  {
                    text: [
                      telCli ? `Tel/Wpp: ${telCli}` : null,
                      emailCli ? `Email: ${emailCli}` : null,
                      docCli ? `DNI/CUIT: ${docCli}` : null,
                      ivaCli ? `IVA: ${ivaCli}` : null,
                    ].filter(Boolean).join(' · ') || 'Sin datos de contacto adicionales',
                    font: 'Figtree',
                    fontSize: 8,
                    color: '#4A463F',
                  },
                ],
              },
            ],
          ],
        },
        layout: {
          hLineColor: () => '#DDD5C7',
          vLineColor: () => '#DDD5C7',
          hLineWidth: () => 0.75,
          vLineWidth: () => 0.75,
        },
        margin: [0, 0, 0, 12] as [number, number, number, number],
      },
    ];

    let content: any[] = [];

    if (tipo === 'presupuesto') {
      const ds = dsHead;
      const benef = ds.beneficiosComerciales;
      const cond = ds.condicionesPresupuesto || {};
      const esBorrador = Boolean(ds.esBorradorWeb);
      const validezDias = Number(cond.validezDias || 15);
      const plazoEntregaDias = Number(cond.plazoEntregaDias || 20);
      const condicionPago = cond.condicionPago || '50% seña de acopio al confirmar · 50% contra entrega en obra';
      const ivaModo = cond.ivaModo || 'Consumidor Final · Precios en Pesos Argentinos (ARS)';
      const senaPct = Number(cond.senaPct || 50);

      const subtotalAberturas = aberturas.reduce(
        (s, ab) => s + Number(ab.precioUnitario || 0) * Math.max(1, Number(ab.cantidad || 1)),
        0,
      );
      const descuentoPct = Number(cond.descuentoPct || 0);
      const descuentoArs = Math.round(subtotalAberturas * (descuentoPct / 100) * 100) / 100;
      const colocacionArs = Number(cond.colocacionArs || 0);
      const fleteArs = Number(cond.fleteArs || 0);
      const retiroUsadaArs = Number(cond.retiroUsadaArs || 0);
      const totalNetoCalculado = Math.max(0, subtotalAberturas - descuentoArs + colocacionArs + fleteArs + retiroUsadaArs);
      const totalFinal = benef ? Number(benef.totalIntegralArs || totalNetoCalculado) : Number(obra.precioTotal || totalNetoCalculado);
      const senaSugerida = Math.round(totalFinal * (senaPct / 100) * 100) / 100;

      const filas = [
        [
          { text: 'Pos.', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Tipología / Ambiente', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Medidas y Vano', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Terminación / Vidrio / Eficiencia', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Cant.', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Unitario', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF', alignment: 'right' as const },
          { text: 'Subtotal', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF', alignment: 'right' as const },
        ],
        ...aberturas.map((ab) => {
          const pers = (ab.despieceJson as any)?.personalizacion;
          const ef = pers?.eficiencia;
          const mods: any[] | undefined = pers?.esCompuesto ? pers?.modulosCompuestos : undefined;
          const descTip = mods?.length
            ? `Frente Compuesto (${mods.map((m) => m.tipologia).join(' + ')} · Acople ${pers.codigoAcople})`
            : ab.tipologia;
          const badgesAcc = [
            ab.conPremarco ? 'Premarco' : null,
            ab.conTapapremarco ? 'Tapaprem.' : null,
            ab.conMosquitero ? 'Mosq.' : null,
            ab.conTravesano ? 'Travesaño' : null,
            ab.osciloBatiente ? 'Oscilo' : null,
          ].filter(Boolean);
          const holgura = ab.conPremarco ? 36 : 20;
          const vanoRec = `${ab.anchoMm + holgura}×${ab.altoMm + holgura}`;
          const descEfic = ef
            ? `\nClase ${ef.etiquetaEnergetica} · Uw ${ef.uw} W/m²K · ${ef.aislacionAcusticaDb} dB`
            : '';
          return [
            { text: ab.etiqueta, bold: true, color: '#22201D' },
            `${descTip}${ab.ubicacionObra ? '\n' + ab.ubicacionObra : ''}${badgesAcc.length ? '\n+ ' + badgesAcc.join(', ') : ''}`,
            `${ab.anchoMm} × ${ab.altoMm} mm\nVano: ${vanoRec}`,
            `${ab.colorAluminio} · ${ab.composicionVidrio}${descEfic}`,
            { text: String(ab.cantidad), alignment: 'center' as const, bold: true },
            { text: money(ab.precioUnitario), alignment: 'right' as const },
            { text: money(Number(ab.precioUnitario) * ab.cantidad), alignment: 'right' as const, bold: true },
          ];
        }),
      ];

      const filasTotales: any[] = [
        {
          columns: [
            { text: 'Subtotal aberturas:', font: 'Figtree', fontSize: 9, color: '#4A463F' },
            { text: money(subtotalAberturas), font: 'FigtreeSemi', fontSize: 9.5, color: '#22201D', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        },
      ];
      if (benef && benef.descuentoPorcentaje > 0) {
        filasTotales.push({
          columns: [
            { text: `Bonificación ${benef.nivelNombre} (-${benef.descuentoPorcentaje}%):`, font: 'Figtree', fontSize: 9, color: '#2D6A4F' },
            { text: `-${money(benef.descuentoMontoArs)}`, font: 'FigtreeSemi', fontSize: 9, color: '#2D6A4F', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }
      if (descuentoPct > 0) {
        filasTotales.push({
          columns: [
            { text: `Descuento comercial (-${descuentoPct}%):`, font: 'Figtree', fontSize: 9, color: '#2D6A4F' },
            { text: `-${money(descuentoArs)}`, font: 'FigtreeSemi', fontSize: 9, color: '#2D6A4F', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }
      if (benef) {
        filasTotales.push({
          columns: [
            { text: `Pack ${benef.packNombre}:`, font: 'Figtree', fontSize: 8.5, color: '#4A463F' },
            { text: benef.costoServiciosArs > 0 ? money(benef.costoServiciosArs) : 'Bonificado', font: 'FigtreeSemi', fontSize: 8.5, color: '#22201D', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }
      if (colocacionArs > 0) {
        filasTotales.push({
          columns: [
            { text: 'Colocación y sellado en obra:', font: 'Figtree', fontSize: 9, color: '#4A463F' },
            { text: money(colocacionArs), font: 'FigtreeSemi', fontSize: 9, color: '#22201D', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }
      if (fleteArs > 0) {
        filasTotales.push({
          columns: [
            { text: 'Flete / logística de entrega:', font: 'Figtree', fontSize: 9, color: '#4A463F' },
            { text: money(fleteArs), font: 'FigtreeSemi', fontSize: 9, color: '#22201D', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }
      if (retiroUsadaArs > 0) {
        filasTotales.push({
          columns: [
            { text: 'Retiro de aberturas existentes:', font: 'Figtree', fontSize: 9, color: '#4A463F' },
            { text: money(retiroUsadaArs), font: 'FigtreeSemi', fontSize: 9, color: '#22201D', alignment: 'right' as const },
          ],
          margin: [0, 0, 0, 2],
        });
      }

      filasTotales.push({ canvas: [{ type: 'line' as const, x1: 0, y1: 0, x2: 215, y2: 0, lineWidth: 1, lineColor: '#DDD5C7' }], margin: [0, 4, 0, 4] });
      filasTotales.push({
        columns: [
          { text: esBorrador ? 'TOTAL ESTIMADO:' : 'TOTAL PRESUPUESTO:', font: 'Montserrat', fontSize: 10.5, bold: true, color: '#2D4A3E' },
          { text: money(totalFinal), font: 'Montserrat', fontSize: 11.5, bold: true, color: '#22201D', alignment: 'right' as const },
        ],
      });

      if (!esBorrador) {
        const senaRecibida = Number(obra.senaRecibida || 0);
        if (senaRecibida > 0) {
          filasTotales.push({
            columns: [
              { text: 'Seña recibida:', font: 'Figtree', fontSize: 8.5, color: '#2D6A4F' },
              { text: money(senaRecibida), font: 'FigtreeSemi', fontSize: 8.5, color: '#2D6A4F', alignment: 'right' as const },
            ],
            margin: [0, 3, 0, 0],
          });
          filasTotales.push({
            columns: [
              { text: 'Saldo pendiente:', font: 'FigtreeSemi', fontSize: 8.5, color: '#9A5D33' },
              { text: money(Math.max(0, totalFinal - senaRecibida)), font: 'FigtreeSemi', fontSize: 8.5, color: '#9A5D33', alignment: 'right' as const },
            ],
          });
        } else {
          filasTotales.push({
            columns: [
              { text: `Seña requerida (${senaPct}%):`, font: 'Figtree', fontSize: 8.5, color: '#9A5D33' },
              { text: money(senaSugerida), font: 'FigtreeSemi', fontSize: 8.5, color: '#9A5D33', alignment: 'right' as const },
            ],
            margin: [0, 3, 0, 0],
          });
        }
      }

      // Grilla 2 columnas de Croquis Técnicos para el Anexo de Presupuesto
      const croquisCards = aberturas.map((ab) => {
        const pers = (ab.despieceJson as any)?.personalizacion;
        const ef = pers?.eficiencia;
        const holgura = ab.conPremarco ? 36 : 20;
        const vano = `${ab.anchoMm + holgura} × ${ab.altoMm + holgura} mm`;
        const accs = [
          ab.conPremarco ? 'Premarco' : null,
          ab.conTapapremarco ? 'Tapapremarco' : null,
          ab.conMosquitero ? 'Mosquitero' : null,
          ab.conTravesano ? 'Travesaño' : null,
          ab.osciloBatiente ? 'Oscilobatiente' : null,
        ].filter(Boolean);
        return {
          unbreakable: true,
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: `${ab.etiqueta} · ${ab.tipologia} (Cant: ${ab.cantidad}) · ${ab.ubicacionObra || 'General'}`,
                  bold: true,
                  fontSize: 8,
                  color: '#FFFFFF',
                  fillColor: '#22201D',
                  margin: [6, 3, 6, 3],
                },
              ],
              [
                {
                  columns: [
                    dibujarCroquisAberturaPdf(ab),
                    {
                      width: '*',
                      margin: [4, 2, 2, 2],
                      stack: [
                        { text: `${ab.anchoMm} × ${ab.altoMm} mm`, font: 'FigtreeSemi', fontSize: 9, color: '#22201D' },
                        { text: `Vano albañilería rec.: ${vano}`, font: 'FigtreeSemi', fontSize: 7.5, color: '#9A5D33', margin: [0, 1, 0, 2] },
                        { text: `Color: ${ab.colorAluminio}`, font: 'Figtree', fontSize: 7.5, color: '#4A463F' },
                        { text: `Vidrio: ${ab.composicionVidrio}`, font: 'Figtree', fontSize: 7.5, color: '#4A463F' },
                        { text: `Opcionales: ${accs.length ? accs.join(', ') : 'Estándar'}`, font: 'Figtree', fontSize: 7.5, color: '#4A463F', margin: [0, 1, 0, 0] },
                        ...(ef ? [{ text: `Clase ${ef.etiquetaEnergetica} · Uw ${ef.uw} · ${ef.aislacionAcusticaDb} dB`, font: 'FigtreeSemi', fontSize: 7.5, color: '#2D4A3E', margin: [0, 2, 0, 0] }] : []),
                      ],
                    },
                  ],
                  columnGap: 4,
                  margin: [2, 4, 2, 4],
                },
              ],
            ],
          },
          layout: {
            hLineColor: () => '#DDD5C7',
            vLineColor: () => '#DDD5C7',
            hLineWidth: () => 0.75,
            vLineWidth: () => 0.75,
          },
          margin: [0, 0, 0, 8] as [number, number, number, number],
        };
      });

      const croquisRows: any[] = [];
      for (let i = 0; i < croquisCards.length; i += 2) {
        croquisRows.push({
          columns: [
            { width: '*', stack: [croquisCards[i]] },
            croquisCards[i + 1] ? { width: '*', stack: [croquisCards[i + 1]] } : { width: '*', text: '' },
          ],
          columnGap: 10,
        });
      }

      content = [
        ...headerBar(
          esBorrador ? 'PLANILLA Y PRESUPUESTO PRELIMINAR DE OBRA' : 'PRESUPUESTO COMERCIAL Y TÉCNICO DE OBRA',
          esBorrador ? 'Simulación Web 3D · Sujeto a medición' : `Estado: ${obra.estado}`,
        ),
        {
          table: { headerRows: 1, widths: [38, '*', 74, 128, 28, 62, 68], body: filas },
          layout: {
            hLineWidth: (i: number) => (i === 1 ? 1.2 : 0.5),
            vLineWidth: () => 0,
            hLineColor: () => '#DDD5C7',
            paddingTop: () => 5,
            paddingBottom: () => 5,
          },
          fontSize: 8,
        },
        {
          margin: [0, 14, 0, 0],
          columns: [
            {
              width: '*',
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      fillColor: '#F6F2EA',
                      margin: [8, 7, 8, 7],
                      stack: [
                        { text: 'CONDICIONES COMERCIALES E INGENIERÍA', font: 'FigtreeSemi', fontSize: 7.5, color: '#2D4A3E', margin: [0, 0, 0, 4] },
                        { text: `• Validez de la propuesta: ${validezDias} días (hasta ${sumarDiasAr(validezDias)})`, font: 'Figtree', fontSize: 8, color: '#22201D' },
                        { text: `• Plazo estimado de entrega: ${plazoEntregaDias} días hábiles desde aprobación y replanteo`, font: 'Figtree', fontSize: 8, color: '#22201D' },
                        { text: `• Forma de pago: ${condicionPago}`, font: 'Figtree', fontSize: 8, color: '#22201D' },
                        { text: `• Régimen / moneda: ${ivaModo}`, font: 'Figtree', fontSize: 8, color: '#22201D' },
                        { text: `• Totales técnicos: ${obra.pesoTotalAluminioKg || 0} kg aluminio est. · ${obra.superficieTotalVidrioM2 || 0} m² vidrio`, font: 'Figtree', fontSize: 8, color: '#4A463F', margin: [0, 2, 0, 0] },
                        ...(benef?.medicionBonificadaPct ? [{ text: `• Medición técnica en obra: ${benef.medicionBonificadaPct}% bonificada`, font: 'FigtreeSemi', fontSize: 8, color: '#2D6A4F' }] : []),
                        ...(obra.observaciones ? [{ text: `Notas: ${obra.observaciones}`, font: 'Figtree', fontSize: 8, color: '#6B655D', margin: [0, 3, 0, 0] }] : []),
                      ],
                    },
                  ],
                ],
              },
              layout: { hLineColor: () => '#DDD5C7', vLineColor: () => '#DDD5C7', hLineWidth: () => 0.75, vLineWidth: () => 0.75 },
            },
            {
              width: 235,
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      fillColor: '#FAF8F4',
                      margin: [10, 8, 10, 8],
                      stack: filasTotales,
                    },
                  ],
                ],
              },
              layout: { hLineColor: () => '#2D4A3E', vLineColor: () => '#2D4A3E', hLineWidth: () => 1, vLineWidth: () => 1 },
            },
          ],
          columnGap: 12,
        },
        ...(croquisRows.length
          ? [
              {
                text: `ANEXO DE CROQUIS TÉCNICOS Y VANOS RECOMENDADOS (${aberturas.length} POSICIONES)`,
                font: 'Montserrat',
                fontSize: 10.5,
                bold: true,
                color: '#2D4A3E',
                pageBreak: 'before' as const,
                margin: [0, 0, 0, 8],
              },
              ...croquisRows,
              {
                margin: [0, 10, 0, 0],
                table: {
                  widths: ['*', '*'],
                  body: [
                    [
                      { text: 'CONFORMIDAD CLIENTE (Firma y Aclaración)\n\n________________________________________   DNI: ____________', font: 'Figtree', fontSize: 8, color: '#4A463F', margin: [8, 8, 8, 8] },
                      { text: `EMISIÓN TÉCNICO-COMERCIAL (${nombreEmpresa})\n\nFecha aceptación: ____ / ____ / 20____`, font: 'Figtree', fontSize: 8, color: '#4A463F', margin: [8, 8, 8, 8] },
                    ],
                  ],
                },
                layout: { hLineColor: () => '#DDD5C7', vLineColor: () => '#DDD5C7', hLineWidth: () => 0.75, vLineWidth: () => 0.75 },
              },
            ]
          : []),
      ];
    } else if (tipo === 'orden-corte') {
      const opt = obra.resumenOptimizacionJson as ResultadoOptimizacionObra | null;
      const totalUnidades = aberturas.reduce((s, a) => s + Math.max(1, a.cantidad || 1), 0);

      // 1. Resumen de retiro de aluminio en Pañol
      const retiroRows: any[] = [
        [
          { text: 'Perfil', bold: true, fillColor: '#06305C', color: '#FFFFFF' },
          { text: 'Descripción', bold: true, fillColor: '#06305C', color: '#FFFFFF' },
          { text: 'Color', bold: true, fillColor: '#06305C', color: '#FFFFFF' },
          { text: 'Barras', bold: true, fillColor: '#06305C', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Retazos Pañol', bold: true, fillColor: '#06305C', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Aprov. %', bold: true, fillColor: '#06305C', color: '#FFFFFF', alignment: 'right' as const },
        ],
      ];
      for (const g of opt?.grupos ?? []) {
        retiroRows.push([
          { text: g.codigoPerfil, bold: true, color: '#0B6BC2' },
          g.descripcionPerfil || '-',
          g.colorAluminio || '-',
          { text: String(g.barrasNuevas ?? 0), alignment: 'center' as const, bold: true },
          { text: String(g.retazosReutilizados ?? 0), alignment: 'center' as const },
          { text: `${g.aprovechamientoPct ?? 0}%`, alignment: 'right' as const, bold: true },
        ]);
      }

      // 2. Plan visual barra por barra para la Tronzadora
      const bloquesBarras: any[] = [];
      const coloresBarra = ['#0B6BC2', '#0E7490', '#2563EB', '#059669', '#D97706', '#4F46E5'];

      for (const g of opt?.grupos ?? []) {
        bloquesBarras.push({
          margin: [0, 10, 0, 4],
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: `PERFIL ${g.codigoPerfil} — ${g.descripcionPerfil}  |  Color: ${g.colorAluminio}  |  Aprovechamiento: ${g.aprovechamientoPct}%`,
                  bold: true,
                  fontSize: 9.5,
                  color: '#FFFFFF',
                  fillColor: '#06305C',
                  margin: [4, 3, 4, 3],
                },
              ],
            ],
          },
          layout: 'noBorders',
        });

        for (const b of g.planBarras) {
          const largoIni = Math.max(1, b.largoInicialMm || 6000);
          const anchoTotalPt = 515;
          const yBar = 12;
          const altoBarPt = 22;
          const yCotaInf = yBar + altoBarPt + 8;
          const rectCanvas: any[] = [];
          const labelCols: any[] = [];
          let xCursor = 0;

          // Cota superior total (L = XXXX mm)
          rectCanvas.push(
            { type: 'line', x1: 0, y1: 1, x2: 0, y2: yBar - 2, lineWidth: 0.6, lineColor: '#334155' },
            { type: 'line', x1: anchoTotalPt, y1: 1, x2: anchoTotalPt, y2: yBar - 2, lineWidth: 0.6, lineColor: '#334155' },
            { type: 'line', x1: 0, y1: 5, x2: anchoTotalPt, y2: 5, lineWidth: 0.7, lineColor: '#0F172A' },
            // Ticks arquitectónicos 45° en cota total
            { type: 'line', x1: -2, y1: 7, x2: 2, y2: 3, lineWidth: 0.9, lineColor: '#0F172A' },
            { type: 'line', x1: anchoTotalPt - 2, y1: 7, x2: anchoTotalPt + 2, y2: 3, lineWidth: 0.9, lineColor: '#0F172A' },
          );

          b.cortes.forEach((c: any) => {
            const wPt = Math.max(4, (Number(c.medidaMm || 0) / largoIni) * anchoTotalPt);
            const es45 = String(c.corte || '').includes('45');

            // Cuerpo técnico del tramo cortado (blanco limpio con borde grafito)
            rectCanvas.push({
              type: 'rect',
              x: xCursor,
              y: yBar,
              w: wPt,
              h: altoBarPt,
              color: '#FFFFFF',
              lineColor: '#0F172A',
              lineWidth: 1,
            });

            // Línea eje longitudinal tenue en el centro del perfil
            rectCanvas.push({
              type: 'line',
              x1: xCursor + 2,
              y1: yBar + altoBarPt / 2,
              x2: xCursor + wPt - 2,
              y2: yBar + altoBarPt / 2,
              lineWidth: 0.35,
              lineColor: '#CBD5E1',
              dash: { length: 3, space: 2 },
            });

            // Representación de ángulo de corte (45° diagonal vs 90° recto)
            if (es45 && wPt > 16) {
              rectCanvas.push(
                { type: 'line', x1: xCursor, y1: yBar, x2: xCursor + 6, y2: yBar + altoBarPt, lineWidth: 0.75, lineColor: '#334155' },
                { type: 'line', x1: xCursor + wPt - 6, y1: yBar + altoBarPt, x2: xCursor + wPt, y2: yBar, lineWidth: 0.75, lineColor: '#334155' },
              );
            }

            // Líneas auxiliares y cota parcial inferior
            rectCanvas.push(
              { type: 'line', x1: xCursor, y1: yBar + altoBarPt, x2: xCursor, y2: yCotaInf + 4, lineWidth: 0.55, lineColor: '#475569' },
              { type: 'line', x1: xCursor, y1: yCotaInf, x2: xCursor + wPt, y2: yCotaInf, lineWidth: 0.7, lineColor: '#0F172A' },
              { type: 'line', x1: xCursor - 2, y1: yCotaInf + 2, x2: xCursor + 2, y2: yCotaInf - 2, lineWidth: 0.85, lineColor: '#0F172A' },
            );

            labelCols.push({
              width: wPt,
              text: wPt >= 34 ? `${c.medidaMm}` : '',
              font: 'FigtreeSemi',
              fontSize: 7,
              color: '#0F172A',
              alignment: 'center' as const,
            });

            xCursor += wPt;
          });

          // Cierre de última línea auxiliar de los tramos
          rectCanvas.push(
            { type: 'line', x1: xCursor, y1: yBar + altoBarPt, x2: xCursor, y2: yCotaInf + 4, lineWidth: 0.55, lineColor: '#475569' },
            { type: 'line', x1: xCursor - 2, y1: yCotaInf + 2, x2: xCursor + 2, y2: yCotaInf - 2, lineWidth: 0.85, lineColor: '#0F172A' },
          );

          // Sobrante técnico rayado (achurado 45°)
          if (b.sobranteMm > 0) {
            const wSob = Math.max(2, anchoTotalPt - xCursor);
            rectCanvas.push({
              type: 'rect',
              x: xCursor,
              y: yBar,
              w: wSob,
              h: altoBarPt,
              color: '#F1F5F9',
              lineColor: '#64748B',
              lineWidth: 0.8,
            });
            for (let hx = xCursor + 4; hx < xCursor + wSob - 2; hx += 6) {
              rectCanvas.push({
                type: 'line',
                x1: hx,
                y1: yBar + altoBarPt,
                x2: Math.min(xCursor + wSob, hx + 6),
                y2: yBar,
                lineWidth: 0.45,
                lineColor: '#94A3B8',
              });
            }
            rectCanvas.push(
              { type: 'line', x1: anchoTotalPt, y1: yBar + altoBarPt, x2: anchoTotalPt, y2: yCotaInf + 4, lineWidth: 0.55, lineColor: '#475569' },
              { type: 'line', x1: xCursor, y1: yCotaInf, x2: anchoTotalPt, y2: yCotaInf, lineWidth: 0.6, lineColor: '#64748B', dash: { length: 2, space: 2 } },
              { type: 'line', x1: anchoTotalPt - 2, y1: yCotaInf + 2, x2: anchoTotalPt + 2, y2: yCotaInf - 2, lineWidth: 0.85, lineColor: '#64748B' },
            );
            labelCols.push({
              width: wSob,
              text: wSob >= 30 ? `Sob. ${b.sobranteMm}` : '',
              font: 'Figtree',
              fontSize: 6.5,
              color: b.esRetazoUtil ? '#047857' : '#64748B',
              alignment: 'center' as const,
            });
          }

          const tablaCortesBarra: any[] = [
            [
              { text: 'OK', bold: true, fillColor: '#F1F5F9', color: '#475569', alignment: 'center' as const },
              { text: 'Medida (mm)', bold: true, fillColor: '#F1F5F9', color: '#0F172A', alignment: 'right' as const },
              { text: 'Ángulo', bold: true, fillColor: '#F1F5F9', color: '#0F172A', alignment: 'center' as const },
              { text: 'Abertura', bold: true, fillColor: '#F1F5F9', color: '#0F172A' },
              { text: 'Posición / Pieza', bold: true, fillColor: '#F1F5F9', color: '#0F172A' },
            ],
            ...b.cortes.map((c: any) => [
              { text: '[  ]', alignment: 'center' as const, fontSize: 8.5 },
              { text: `${c.medidaMm} mm`, bold: true, fontSize: 9.5, alignment: 'right' as const, color: '#06305C' },
              { text: c.corte || '90-90', bold: true, alignment: 'center' as const, color: c.corte === '45-45' ? '#B45309' : '#1E293B' },
              { text: c.etiquetaAbertura || '-', bold: true },
              c.posicion || '-',
            ]),
          ];

          bloquesBarras.push({
            unbreakable: true,
            margin: [0, 6, 0, 8],
            stack: [
              {
                columns: [
                  {
                    text: `BARRA #${b.numeroBarra}  ·  ${b.origen === 'RETAZO_PANOL' ? 'RETAZO PAÑOL ' + (b.codigoRetazoOrigen ?? '') : 'BARRA NUEVA ' + b.largoInicialMm + ' mm'}`,
                    font: 'FigtreeSemi',
                    fontSize: 8.5,
                    color: '#0F172A',
                  },
                  {
                    text: `L total = ${largoIni} mm  |  Sobrante: ${b.sobranteMm} mm ${b.esRetazoUtil ? '(RETAZO ÚTIL)' : '(Descarte)'}`,
                    font: 'FigtreeSemi',
                    fontSize: 8,
                    alignment: 'right' as const,
                    color: b.esRetazoUtil ? '#047857' : '#475569',
                  },
                ],
                margin: [0, 0, 0, 3],
              },
              {
                text: `L = ${largoIni} mm`,
                font: 'FigtreeSemi',
                fontSize: 7,
                color: '#0F172A',
                alignment: 'center' as const,
                margin: [0, 0, 0, 1],
              },
              { canvas: rectCanvas, margin: [0, 0, 0, 1] },
              ...(labelCols.length ? [{ columns: labelCols, margin: [0, 0, 0, 5] }] : []),
              {
                table: { headerRows: 1, widths: [26, 72, 48, 95, '*'], body: tablaCortesBarra },
                layout: 'lightHorizontalLines',
                fontSize: 8,
              },
            ],
          });
        }
      }

      // 3. Ficha de Armado, Herrajes y Mecanizados por Abertura (para el Banco)
      const fichasArmado: any[] = [];
      for (const ab of aberturas) {
        const desp: any = ab.despieceJson || {};
        const accs: any[] = desp.accesorios || [];
        const refuerzos: string[] = desp.validaciones?.refuerzosAplicados || [];
        const alertas: string[] = desp.validaciones?.alertas || [];

        const rowsAcc: any[] = [
          [
            { text: 'OK', bold: true, fillColor: '#F1F5F9', alignment: 'center' as const },
            { text: 'Código', bold: true, fillColor: '#F1F5F9' },
            { text: 'Herraje / Accesorio / Burlete', bold: true, fillColor: '#F1F5F9' },
            { text: 'Cant.', bold: true, fillColor: '#F1F5F9', alignment: 'center' as const },
          ],
          ...accs.map((a) => [
            { text: '[  ]', alignment: 'center' as const },
            { text: a.codigo || '-', bold: true, color: '#0B6BC2' },
            a.descripcion || a.codigo || '-',
            { text: String((a.cantidad || 1) * Math.max(1, ab.cantidad || 1)), alignment: 'center' as const, bold: true },
          ]),
        ];

        fichasArmado.push({
          unbreakable: true,
          margin: [0, 0, 0, 10],
          stack: [
            {
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      text: `${ab.etiqueta} — ${ab.tipologia}  |  ${ab.anchoMm} × ${ab.altoMm} mm (Cant: ${ab.cantidad})  |  ${ab.colorAluminio}  |  ${ab.composicionVidrio}  |  Ubic: ${ab.ubicacionObra || 'General'}`,
                      bold: true,
                      fontSize: 9,
                      color: '#FFFFFF',
                      fillColor: '#1E293B',
                      margin: [4, 3, 4, 3],
                    },
                  ],
                ],
              },
              layout: 'noBorders',
            },
            {
              columns: [
                dibujarCroquisAberturaPdf(ab),
                {
                  width: '*',
                  stack: [
                    {
                      text: `Premarco: ${ab.conPremarco ? 'SÍ' : 'NO'}   |   Tapapremarco: ${ab.conTapapremarco ? 'SÍ' : 'NO'}   |   Mosquitero: ${ab.conMosquitero ? 'SÍ' : 'NO'}   |   Travesaño: ${ab.conTravesano ? 'SÍ' : 'NO'}   |   Oscilo: ${ab.osciloBatiente ? 'SÍ' : 'NO'}${desp.contravidrio ? '   |   Contravidrio: ' + desp.contravidrio.codigo + ' (' + desp.contravidrio.metrosPorAbertura + ' m)' : ''}`,
                      fontSize: 8,
                      color: '#334155',
                      margin: [0, 4, 0, 4],
                    },
                    ...(refuerzos.length ? [{ text: `Refuerzos: ${refuerzos.join(' · ')}`, fontSize: 8, bold: true, color: '#0B6BC2', margin: [0, 0, 0, 3] }] : []),
                    ...(alertas.length ? [{ text: `Atención taller: ${alertas.join(' · ')}`, fontSize: 8, bold: true, color: '#B45309', margin: [0, 0, 0, 3] }] : []),
                    ...(accs.length
                      ? [{ table: { headerRows: 1, widths: [26, 56, '*', 38], body: rowsAcc }, layout: 'lightHorizontalLines', fontSize: 8 }]
                      : [{ text: 'Sin accesorios listados en despiece.', fontSize: 8, color: '#64748B' }]),
                  ],
                },
              ],
              columnGap: 10,
              margin: [0, 4, 0, 0],
            },
          ],
        });
      }

      // Consolidado de Herrajes + Cortes Netos de Vidrio de toda la obra
      const accTotales = new Map<string, { codigo: string; descripcion: string; cantidad: number }>();
      const vidriosTotales: any[] = [];
      for (const ab of aberturas) {
        const qtyAb = Math.max(1, ab.cantidad || 1);
        const desp: any = ab.despieceJson || {};
        for (const a of desp.accesorios || []) {
          const prev = accTotales.get(a.codigo) || { codigo: a.codigo, descripcion: a.descripcion || a.codigo, cantidad: 0 };
          prev.cantidad += Number(a.cantidad || 1) * qtyAb;
          accTotales.set(a.codigo, prev);
        }
        for (const v of desp.vidrios || []) {
          vidriosTotales.push({
            etiqueta: ab.etiqueta,
            composicion: ab.composicionVidrio || v.composicion || 'Float 4mm',
            medida: `${v.anchoMm} × ${v.altoMm} mm`,
            cantidad: (v.cantidad || 1) * qtyAb,
            m2: Math.round(Number(v.areaTotalM2 || 0) * qtyAb * 100) / 100,
          });
        }
      }

      const bodyAccConsolidado: any[] = [
        [
          { text: 'OK', bold: true, fillColor: '#0F172A', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Código', bold: true, fillColor: '#0F172A', color: '#FFFFFF' },
          { text: 'Herraje / Felpa / Burlete / Insumo', bold: true, fillColor: '#0F172A', color: '#FFFFFF' },
          { text: 'Total Obra', bold: true, fillColor: '#0F172A', color: '#FFFFFF', alignment: 'right' as const },
        ],
        ...Array.from(accTotales.values()).map((a) => [
          { text: '[  ]', alignment: 'center' as const },
          { text: a.codigo, bold: true, color: '#0B6BC2' },
          a.descripcion,
          { text: String(a.cantidad), alignment: 'right' as const, bold: true },
        ]),
      ];

      const bodyVidCorte: any[] = [
        [
          { text: 'OK', bold: true, fillColor: '#0369A1', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Pos.', bold: true, fillColor: '#0369A1', color: '#FFFFFF' },
          { text: 'Composición', bold: true, fillColor: '#0369A1', color: '#FFFFFF' },
          { text: 'Medida Corte Neto (mm)', bold: true, fillColor: '#0369A1', color: '#FFFFFF', alignment: 'right' as const },
          { text: 'Cant.', bold: true, fillColor: '#0369A1', color: '#FFFFFF', alignment: 'center' as const },
        ],
        ...vidriosTotales.map((v) => [
          { text: '[  ]', alignment: 'center' as const },
          { text: v.etiqueta, bold: true },
          v.composicion,
          { text: v.medida, alignment: 'right' as const, bold: true, color: '#06305C' },
          { text: String(v.cantidad), alignment: 'center' as const, bold: true },
        ]),
      ];

      content = [
        ...headerBar('ORDEN DE CORTE Y ARMADO PARA TALLER', `Aprovechamiento: ${opt?.aprovechamientoGlobalPct ?? 0}%`),
        {
          columns: [
            { text: `Aberturas totales: ${totalUnidades} u.`, font: 'FigtreeSemi', fontSize: 9 },
            { text: `Barras nuevas 6000mm: ${opt?.totalBarrasNuevas ?? 0}`, font: 'FigtreeSemi', fontSize: 9 },
            { text: `Retazos pañol usados: ${opt?.totalRetazosReutilizados ?? 0}`, font: 'FigtreeSemi', fontSize: 9 },
            { text: `Retazos a guardar: ${opt?.totalRetazosNuevosGenerados ?? 0}`, font: 'FigtreeSemi', fontSize: 9, color: '#047857' },
          ],
          margin: [0, 0, 0, 8],
        },
        ...(opt?.grupos?.length
          ? [
              { text: '1. RETIRO DE ALUMINIO EN PAÑOL', font: 'Montserrat', fontSize: 10, bold: true, color: '#06305C', margin: [0, 2, 0, 4] },
              { table: { headerRows: 1, widths: [46, '*', 85, 68, 65, 48], body: retiroRows }, layout: 'lightHorizontalLines', fontSize: 8 },
              ...(accTotales.size
                ? [
                    { text: '1B. RETIRO CONSOLIDADO DE HERRAJES Y BURLETES', font: 'Montserrat', fontSize: 9.5, bold: true, color: '#06305C', margin: [0, 10, 0, 4] },
                    { table: { headerRows: 1, widths: [26, 60, '*', 58], body: bodyAccConsolidado }, layout: 'lightHorizontalLines', fontSize: 8 },
                  ]
                : []),
              ...(vidriosTotales.length
                ? [
                    { text: '1C. MEDIDAS NETAS DE CORTE DE VIDRIO / DVH', font: 'Montserrat', fontSize: 9.5, bold: true, color: '#0369A1', margin: [0, 10, 0, 4] },
                    { table: { headerRows: 1, widths: [26, 48, '*', 110, 38], body: bodyVidCorte }, layout: 'lightHorizontalLines', fontSize: 8 },
                  ]
                : []),
              { text: '2. PLAN DE CORTE GRÁFICO EN TRONZADORA', font: 'Montserrat', fontSize: 10, bold: true, color: '#06305C', margin: [0, 12, 0, 2] },
              ...bloquesBarras,
            ]
          : [
              {
                text: 'Nota: Esta obra aún no fue optimizada en barras de 6000 mm.',
                fontSize: 9,
                color: '#B45309',
                margin: [0, 4, 0, 10],
              },
            ]),
        { text: '3. HOJA DE ARMADO, HERRAJES Y ACCESORIOS POR ABERTURA', font: 'Montserrat', fontSize: 10, bold: true, color: '#06305C', pageBreak: 'before', margin: [0, 0, 0, 8] },
        ...fichasArmado,
        {
          margin: [0, 14, 0, 0],
          columns: [
            { text: 'Operario Tronzadora: _________________________', fontSize: 8.5 },
            { text: 'Operario Armado / Calidad: _________________________', fontSize: 8.5, alignment: 'right' as const },
          ],
        },
      ];
    } else if (tipo === 'pedido-vidrios') {
      let vidrios: any[] = Array.isArray(obra.pedidoVidrioJson) ? [...obra.pedidoVidrioJson] : [];
      if (!vidrios.length && aberturas.length) {
        for (const ab of aberturas) {
          const qtyAb = Math.max(1, Number(ab.cantidad || 1));
          const listaVid = (ab.despieceJson as any)?.vidrios || [];
          for (const v of listaVid) {
            const cantPano = Math.max(1, Number(v.cantidad || 1)) * qtyAb;
            const areaM2 = Math.round(Number(v.areaTotalM2 || (Number(v.anchoMm || 0) * Number(v.altoMm || 0)) / 1_000_000) * qtyAb * 100) / 100;
            vidrios.push({
              etiqueta: ab.etiqueta,
              ubicacion: ab.ubicacionObra || '-',
              composicion: ab.composicionVidrio || v.composicion || 'Float 4mm',
              anchoMm: v.anchoMm,
              altoMm: v.altoMm,
              cantidad: cantPano,
              areaTotalM2: areaM2,
            });
          }
        }
      }

      const resumenPorComposicion = new Map<string, { composicion: string; panos: number; areaM2: number }>();
      let m2TotalVidrio = 0;
      for (const v of vidrios) {
        const comp = String(v.composicion || 'Float 4mm');
        const panos = Math.max(1, Number(v.cantidad || 1));
        const m2 = Number(v.areaTotalM2 || 0);
        m2TotalVidrio += m2;
        const prev = resumenPorComposicion.get(comp) || { composicion: comp, panos: 0, areaM2: 0 };
        prev.panos += panos;
        prev.areaM2 = Math.round((prev.areaM2 + m2) * 100) / 100;
        resumenPorComposicion.set(comp, prev);
      }

      const bodyVid: any[] = [
        [
          { text: 'Abertura', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Ubicación', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Composición', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Ancho × Alto (mm)', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF' },
          { text: 'Cant.', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'm²', bold: true, fillColor: '#2D4A3E', color: '#FFFFFF', alignment: 'right' as const },
        ],
        ...vidrios.map((v: any) => [
          { text: v.etiqueta, bold: true },
          v.ubicacion ?? '-',
          v.composicion,
          `${v.anchoMm} × ${v.altoMm} mm`,
          { text: String(v.cantidad), alignment: 'center' as const, bold: true },
          { text: Number(v.areaTotalM2 || 0).toFixed(2), alignment: 'right' as const },
        ]),
      ];

      const bodyComp: any[] = [
        [
          { text: 'Composición / DVH', bold: true, fillColor: '#9A5D33', color: '#FFFFFF' },
          { text: 'Paños Totales', bold: true, fillColor: '#9A5D33', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Superficie Total (m²)', bold: true, fillColor: '#9A5D33', color: '#FFFFFF', alignment: 'right' as const },
        ],
        ...Array.from(resumenPorComposicion.values()).map((r) => [
          r.composicion,
          { text: String(r.panos), alignment: 'center' as const, bold: true },
          { text: r.areaM2.toFixed(2), alignment: 'right' as const, bold: true },
        ]),
      ];

      content = [
        ...headerBar('PEDIDO A VIDRIERÍA (MEDIDAS NETAS)', `Total: ${Number(obra.superficieTotalVidrioM2 || m2TotalVidrio).toFixed(2)} m²`),
        {
          table: { headerRows: 1, widths: [56, 78, '*', 95, 36, 48], body: bodyVid },
          layout: 'lightHorizontalLines',
          fontSize: 8.5,
        },
        ...(resumenPorComposicion.size
          ? [
              { text: 'CONSOLIDADO DE COMPRA POR COMPOSICIÓN', font: 'FigtreeSemi', fontSize: 9, color: '#2D4A3E', margin: [0, 14, 0, 5] },
              {
                table: { headerRows: 1, widths: ['*', 80, 110], body: bodyComp },
                layout: 'lightHorizontalLines',
                fontSize: 8.5,
              },
            ]
          : []),
      ];
    } else if (tipo === 'certificado-garantia') {
      const bodyGar: any[] = [
        [
          { text: 'Etiqueta', bold: true, fillColor: '#1E3A8A', color: '#FFFFFF' },
          { text: 'Tipología', bold: true, fillColor: '#1E3A8A', color: '#FFFFFF' },
          { text: 'Medidas (mm)', bold: true, fillColor: '#1E3A8A', color: '#FFFFFF' },
          { text: 'Color / Vidrio', bold: true, fillColor: '#1E3A8A', color: '#FFFFFF' },
          { text: 'Cant.', bold: true, fillColor: '#1E3A8A', color: '#FFFFFF', alignment: 'center' as const },
        ],
        ...aberturas.map((ab) => [
          ab.etiqueta,
          ab.tipologia,
          `${ab.anchoMm} x ${ab.altoMm}`,
          `${ab.colorAluminio} / ${ab.composicionVidrio}`,
          { text: String(ab.cantidad), alignment: 'center' as const },
        ]),
      ];
      content = [
        ...headerBar('CERTIFICADO OFICIAL DE GARANTÍA', `Obra ${obra.codigo}`),
        {
          text: '1. COBERTURA DE PERFILERÍA Y ARMADO (12 MESES): Garantizamos la fabricación, escuadrado, sellado perimetral, regulación de cierres, bisagras y rodamientos de las aberturas Aluar Sistema Módena detalladas abajo.\n\n2. COBERTURA DE HERMETICIDAD DVH (5 AÑOS): En unidades con Doble Vidriado Hermético (DVH), se garantiza la estanqueidad de la cámara de aire contra condensación interna por fallas de sellado de fábrica.\n\n3. EXCLUSIONES: Rotura de vidrios por impacto, mal uso, falta de limpieza de guías de desagüe o modificaciones realizadas por terceros.',
          font: 'Figtree',
          fontSize: 8.5,
          margin: [0, 0, 0, 12],
        },
        {
          table: { headerRows: 1, widths: [55, 65, 85, '*', 40], body: bodyGar },
          layout: 'lightHorizontalLines',
          fontSize: 8.5,
        },
        { text: '\n\nEmitido por: ' + nombreEmpresa + '     |     Fecha de emisión: ' + new Date().toLocaleDateString('es-AR'), font: 'FigtreeSemi', fontSize: 9 },
      ];
    } else {
      const bodyRem: any[] = [
        [
          { text: 'Etiqueta', bold: true, fillColor: '#047857', color: '#FFFFFF' },
          { text: 'Ubicación en Obra', bold: true, fillColor: '#047857', color: '#FFFFFF' },
          { text: 'Tipología', bold: true, fillColor: '#047857', color: '#FFFFFF' },
          { text: 'Medidas (mm)', bold: true, fillColor: '#047857', color: '#FFFFFF' },
          { text: 'Cant.', bold: true, fillColor: '#047857', color: '#FFFFFF', alignment: 'center' as const },
          { text: 'Estado', bold: true, fillColor: '#047857', color: '#FFFFFF' },
        ],
        ...aberturas.map((ab) => [
          ab.etiqueta,
          ab.ubicacionObra ?? '-',
          ab.tipologia,
          `${ab.anchoMm} x ${ab.altoMm}`,
          { text: String(ab.cantidad), alignment: 'center' as const },
          ab.estadoFabricacion,
        ]),
      ];
      content = [
        ...headerBar('REMITO DE ENTREGA Y COLOCACIÓN EN OBRA', `Total unidades: ${aberturas.reduce((s, a) => s + a.cantidad, 0)}`),
        {
          table: { headerRows: 1, widths: [55, '*', 65, 85, 36, 75], body: bodyRem },
          layout: 'lightHorizontalLines',
          fontSize: 8.5,
        },
        { text: '\n\nFirma conforme en obra: ________________________________________     DNI / Aclaración: ____________________________', font: 'Figtree', fontSize: 9 },
      ];
    }

    const doc: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 36, 40, 42],
      defaultStyle: { font: 'Figtree', fontSize: 9, color: '#0F172A' },
      footer: (currentPage: number, pageCount: number) => ({
        columns: [
          { text: `${nombreEmpresa} · ${obra.codigo}`, font: 'Figtree', fontSize: 7.5, color: '#64748B' },
          { text: `Página ${currentPage} de ${pageCount}`, font: 'Figtree', fontSize: 7.5, color: '#64748B', alignment: 'right' as const },
        ],
        margin: [40, 10, 40, 0],
      }),
      content,
    };

    return renderizarPdf(doc);
  }
}
