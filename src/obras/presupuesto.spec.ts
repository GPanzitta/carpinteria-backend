import { CarpinteriaPdfService } from '../carpinteria-pdf/carpinteria-pdf.service';
import {
  armarMensajeWhatsappPresupuesto,
  armarWhatsappUrlPresupuesto,
  calcularTotalComercialObra,
} from './presupuesto.util';

describe('Presupuesto Rápido & Documentos Completos', () => {
  it('calcula totales comerciales con descuento global, colocación, flete y seña', () => {
    const res = calcularTotalComercialObra(1_000_000, {
      descuentoPct: 10,
      colocacionArs: 120_000,
      fleteArs: 35_000,
      retiroUsadaArs: 15_000,
      senaPct: 50,
    });
    expect(res.subtotalAberturas).toBe(1_000_000);
    expect(res.descuentoArs).toBe(100_000);
    expect(res.totalFinal).toBe(1_070_000);
    expect(res.senaSugerida).toBe(535_000);
  });

  it('arma mensaje de WhatsApp itemizado y normaliza teléfono argentino E.164', () => {
    const msg = armarMensajeWhatsappPresupuesto({
      codigo: 'OBR-2026-0099',
      nombreObra: 'Casa Nordelta Lote 12',
      clienteNombre: 'Mariano López',
      aberturas: [
        {
          etiqueta: 'V-01',
          tipologia: 'VCDVH',
          anchoMm: 1800,
          altoMm: 1400,
          cantidad: 2,
          colorAluminio: 'Negro Anodizado',
          composicionVidrio: 'DVH 4+9+4',
          precioUnitario: 420_000,
        },
      ],
      precioTotal: 840_000,
      validezDias: 15,
      plazoEntregaDias: 20,
      condicionPago: '50% seña / 50% entrega',
      linkPortal: 'http://localhost:3301/o/abc123',
      nombreEmpresa: 'Aberturas Módena Atelier',
    });

    expect(msg).toContain('OBR-2026-0099');
    expect(msg).toContain('Mariano López');
    expect(msg).toContain('V-01');
    expect(msg).toContain('http://localhost:3301/o/abc123');

    const wpp = armarWhatsappUrlPresupuesto('11 5544-3322', msg);
    expect(wpp.whatsappE164).toBe('5491155443322');
    expect(wpp.whatsappUrl.startsWith('https://wa.me/5491155443322?text=')).toBe(true);
  });

  it('genera PDF de presupuesto completo con croquis y condiciones, y pedido-vidrios sin aprobar obra', async () => {
    const pdfService = new CarpinteriaPdfService();
    const obraMock: any = {
      codigo: 'OBR-2026-0100',
      nombreObra: 'Dúplex Palermo',
      clienteNombre: 'Lucía Fernández',
      direccionObra: 'Gorriti 4850, CABA',
      estado: 'PRESUPUESTO',
      observaciones: 'Incluye sellado con silicona neutra.',
      pesoTotalAluminioKg: '48.50',
      superficieTotalVidrioM2: '6.84',
      precioTotal: '1980000.00',
      senaRecibida: '0.00',
      pedidoVidrioJson: null,
      datosSolicitudJson: {
        telefono: '11 4988-2211',
        email: 'lucia@ejemplo.com',
        documento: '27-30445566-1',
        condicionIva: 'consumidor_final',
        condicionesPresupuesto: {
          descuentoPct: 5,
          colocacionArs: 150_000,
          fleteArs: 40_000,
          validezDias: 15,
          plazoEntregaDias: 18,
          condicionPago: '50% seña / 50% contra entrega',
          ivaModo: 'Consumidor Final · IVA incluido',
        },
      },
      aberturas: [
        {
          etiqueta: 'V-01',
          ubicacionObra: 'Living',
          tipologia: 'VCDVH',
          anchoMm: 1800,
          altoMm: 1500,
          cantidad: 2,
          colorAluminio: 'Negro Anodizado',
          composicionVidrio: 'DVH 4+9+4',
          conPremarco: true,
          conTapapremarco: true,
          conMosquitero: true,
          conTravesano: false,
          osciloBatiente: false,
          precioUnitario: 940_000,
          estadoFabricacion: 'PENDIENTE',
          despieceJson: {
            vidrios: [{ anchoMm: 810, altoMm: 1380, cantidad: 2, areaTotalM2: 2.24 }],
            personalizacion: {
              eficiencia: { etiquetaEnergetica: 'A', uw: 2.1, aislacionAcusticaDb: 34 },
            },
          },
        },
        {
          etiqueta: 'B-01',
          ubicacionObra: 'Baño PB',
          tipologia: 'VB',
          anchoMm: 800,
          altoMm: 600,
          cantidad: 1,
          colorAluminio: 'Negro Anodizado',
          composicionVidrio: 'Float 4mm',
          conPremarco: false,
          conTapapremarco: false,
          conMosquitero: false,
          conTravesano: false,
          osciloBatiente: false,
          precioUnitario: 210_000,
          estadoFabricacion: 'PENDIENTE',
          despieceJson: {
            vidrios: [{ anchoMm: 710, altoMm: 510, cantidad: 1, areaTotalM2: 0.36 }],
          },
        },
      ],
    };

    const pdfPres = await pdfService.generar(obraMock, 'presupuesto', 'Aberturas Módena · Gorriti 1200');
    expect(Buffer.isBuffer(pdfPres)).toBe(true);
    expect(pdfPres.slice(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdfPres.length).toBeGreaterThan(2500);

    const pdfVid = await pdfService.generar(obraMock, 'pedido-vidrios', 'Aberturas Módena');
    expect(Buffer.isBuffer(pdfVid)).toBe(true);
    expect(pdfVid.slice(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdfVid.length).toBeGreaterThan(2000);
  });
});
