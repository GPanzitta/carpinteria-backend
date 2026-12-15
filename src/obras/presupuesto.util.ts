import { whatsappArgentino } from '../common/whatsapp.util';

export interface CondicionesPresupuesto {
  descuentoPct?: number;
  colocacionArs?: number;
  fleteArs?: number;
  retiroUsadaArs?: number;
  validezDias?: number;
  plazoEntregaDias?: number;
  condicionPago?: string;
  ivaModo?: string;
  senaPct?: number;
  subtotalAberturasArs?: number;
}

export function calcularTotalComercialObra(
  subtotalAberturasRaw: number,
  cond?: CondicionesPresupuesto | null,
) {
  const subtotalAberturas = Math.round(Math.max(0, Number(subtotalAberturasRaw || 0)) * 100) / 100;
  const descuentoPct = Math.max(0, Math.min(80, Number(cond?.descuentoPct || 0)));
  const descuentoArs = Math.round(subtotalAberturas * (descuentoPct / 100) * 100) / 100;
  const colocacionArs = Math.round(Math.max(0, Number(cond?.colocacionArs || 0)) * 100) / 100;
  const fleteArs = Math.round(Math.max(0, Number(cond?.fleteArs || 0)) * 100) / 100;
  const retiroUsadaArs = Math.round(Math.max(0, Number(cond?.retiroUsadaArs || 0)) * 100) / 100;
  const totalFinal = Math.round(
    Math.max(0, subtotalAberturas - descuentoArs + colocacionArs + fleteArs + retiroUsadaArs) * 100,
  ) / 100;
  const senaPct = Math.max(0, Math.min(100, Number(cond?.senaPct ?? 50)));
  const senaSugerida = Math.round(totalFinal * (senaPct / 100) * 100) / 100;

  return {
    subtotalAberturas,
    descuentoPct,
    descuentoArs,
    colocacionArs,
    fleteArs,
    retiroUsadaArs,
    totalFinal,
    senaPct,
    senaSugerida,
  };
}

export function armarMensajeWhatsappPresupuesto(params: {
  codigo: string;
  nombreObra: string;
  clienteNombre?: string | null;
  aberturas: Array<{
    etiqueta: string;
    tipologia: string;
    anchoMm: number;
    altoMm: number;
    cantidad: number;
    colorAluminio?: string;
    composicionVidrio?: string;
    precioUnitario?: number;
  }>;
  precioTotal: number;
  validezDias?: number;
  plazoEntregaDias?: number;
  condicionPago?: string;
  linkPortal: string;
  nombreEmpresa?: string;
}): string {
  const moneyAr = (n: number) =>
    '$ ' + Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const saludo = params.clienteNombre ? `Hola *${params.clienteNombre}*!` : 'Hola!';
  const encabezado = `${saludo} Te enviamos el presupuesto *${params.codigo}* (${params.nombreObra}) de *${params.nombreEmpresa || 'Carpintería de Aluminio Módena'}*.`;

  const resumenItems = params.aberturas.slice(0, 10).map((ab) => {
    const qty = Math.max(1, Number(ab.cantidad || 1));
    const sub = Number(ab.precioUnitario || 0) * qty;
    return `• *${ab.etiqueta}* (${ab.tipologia}) ${ab.anchoMm}×${ab.altoMm} mm ×${qty} · ${ab.colorAluminio || 'Blanco'} · ${ab.composicionVidrio || 'Float 4mm'} — ${moneyAr(sub)}`;
  });
  if (params.aberturas.length > 10) {
    resumenItems.push(`• ... y ${params.aberturas.length - 10} posición(es) más en el PDF adjunto.`);
  }

  const detallesCond: string[] = [
    `*Total presupuesto:* ${moneyAr(params.precioTotal)}`,
    `Validez: ${params.validezDias || 15} días · Entrega est.: ${params.plazoEntregaDias || 20} días hábiles`,
  ];
  if (params.condicionPago) {
    detallesCond.push(`Forma de pago: ${params.condicionPago}`);
  }

  return [
    encabezado,
    '',
    '*Detalle de aberturas Aluar Módena:*',
    ...resumenItems,
    '',
    ...detallesCond,
    '',
    `Podés ver los croquis técnicos, descargar el PDF completo y aprobar online acá:`,
    params.linkPortal,
  ].join('\n');
}

export function armarWhatsappUrlPresupuesto(telefono: string | null | undefined, mensaje: string): {
  whatsappE164: string | null;
  whatsappUrl: string;
} {
  const e164 = whatsappArgentino(telefono);
  const encoded = encodeURIComponent(mensaje);
  const whatsappUrl = e164 ? `https://wa.me/${e164}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  return { whatsappE164: e164, whatsappUrl };
}
