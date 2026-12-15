import { BadRequestException } from '@nestjs/common';
import { FacturacionService } from './facturacion.service';

describe('FacturacionService (ARCA / AFIP)', () => {
  const companyId = '11111111-1111-1111-1111-111111111111';

  function crearServicio(overrides?: {
    config?: Partial<any>;
    ultimaFactura?: any;
    facturaExistente?: any;
  }) {
    const cfgState: any = {
      id: 'cfg-1',
      companyId,
      cuitEmisor: '30712345679',
      razonSocial: 'Carpintería Test SRL',
      condicionIvaEmisor: 'RESPONSABLE_INSCRIPTO',
      puntoVenta: 4,
      ambiente: 'SIMULADO_HOMOLOGACION',
      domicilioFiscal: 'Av. Industrial 1200',
      iibb: '901-123456-7',
      inicioActividades: '2020-01-01',
      certificadoPem: null,
      clavePrivadaPem: null,
      ...(overrides?.config || {}),
    };

    const configRepo: any = {
      findOne: jest.fn(async () => cfgState),
      create: jest.fn((x) => x),
      save: jest.fn(async (x) => x),
    };
    const factRepo: any = {
      find: jest.fn(async () => []),
      findOne: jest.fn(async (q: any) => {
        if (q?.where?.id && overrides?.facturaExistente) return overrides.facturaExistente;
        if (q?.where?.cbteTipoAfip !== undefined) return overrides?.ultimaFactura ?? null;
        return null;
      }),
      create: jest.fn((x) => ({ id: 'fac-1', ...x })),
      save: jest.fn(async (x) => x),
    };
    const obraRepo: any = { findOne: jest.fn(async () => null) };
    const companyRepo: any = { findOne: jest.fn(async () => ({ id: companyId, name: 'Test', cuit: '30712345679' })) };

    const service = new FacturacionService(configRepo, factRepo, obraRepo, companyRepo);
    return { service, configRepo, factRepo };
  }

  it('construye QR AFIP RG 4291 válido con payload JSON Base64 decodificable', () => {
    const { service } = crearServicio();
    const url = service.construirQrAfipUrl({
      fecha: '2026-12-15',
      cuit: 30712345679,
      ptoVta: 4,
      tipoCmp: 1,
      nroCmp: 15,
      importe: 121000,
      tipoDocRec: 80,
      nroDocRec: 30709999991,
      codAut: 74260001123456,
    });
    expect(url.startsWith('https://www.afip.gob.ar/fe/qr/?p=')).toBe(true);
    const b64 = url.split('?p=')[1];
    const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    expect(parsed).toEqual({
      ver: 1,
      fecha: '2026-12-15',
      cuit: 30712345679,
      ptoVta: 4,
      tipoCmp: 1,
      nroCmp: 15,
      importe: 121000,
      moneda: 'PES',
      ctz: 1,
      tipoDocRec: 80,
      nroDocRec: 30709999991,
      tipoCodAut: 'E',
      codAut: 74260001123456,
    });
  });

  it('discrimina neto gravado e IVA 21% en Factura A y exige CUIT de 11 dígitos', async () => {
    const { service } = crearServicio();

    await expect(
      service.emitirComprobante(companyId, {
        tipoComprobante: 'FACTURA_A',
        clienteNombre: 'Estudio Sur',
        docNroReceptor: '12345',
        totalArs: 121000,
      }),
    ).rejects.toThrow(BadRequestException);

    const fac = await service.emitirComprobante(companyId, {
      tipoComprobante: 'FACTURA_A',
      clienteNombre: 'Constructora Sur SRL',
      docNroReceptor: '30-70999999-1',
      condicionIvaReceptor: 'RESPONSABLE_INSCRIPTO',
      totalArs: 121000,
    });
    expect(fac.cbteTipoAfip).toBe(1);
    expect(fac.netoGravado).toBe(100000);
    expect(fac.iva21).toBe(21000);
    expect(fac.totalArs).toBe(121000);
    expect(fac.ambienteEmision).toBe('SIMULADO_HOMOLOGACION');
    expect(fac.numeroComprobante).toBe(1);
  });

  it('impide Factura A/B si el emisor es Monotributo y exige certificados X.509 en PRODUCCION', async () => {
    const { service: srvMono } = crearServicio({ config: { condicionIvaEmisor: 'MONOTRIBUTO' } });
    await expect(
      srvMono.emitirComprobante(companyId, { tipoComprobante: 'FACTURA_B', totalArs: 50000 }),
    ).rejects.toThrow(BadRequestException);

    const facC = await srvMono.emitirComprobante(companyId, {
      clienteNombre: 'Juan Pérez',
      totalArs: 50000,
    });
    expect(facC.tipoComprobante).toBe('FACTURA_C');
    expect(facC.iva21).toBe(0);
    expect(facC.netoGravado).toBe(50000);

    const { service: srvProdSinCert } = crearServicio({ config: { ambiente: 'PRODUCCION' } });
    await expect(
      srvProdSinCert.emitirComprobante(companyId, { tipoComprobante: 'FACTURA_B', totalArs: 50000 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('emite Nota de Crédito vinculada y renderiza PDF fiscal real con QR sin red', async () => {
    const facturaMock = {
      id: 'fac-orig',
      companyId,
      obraId: null,
      codigoObra: 'OBR-2026-0007',
      tipoComprobante: 'FACTURA_B' as const,
      cbteTipoAfip: 6,
      puntoVenta: 4,
      numeroComprobante: 7,
      fechaEmision: new Date('2026-12-15T10:00:00Z'),
      clienteNombre: 'Familia Gómez',
      docTipoAfip: 96,
      docNroReceptor: '30111222',
      condicionIvaReceptor: 'CONSUMIDOR_FINAL',
      netoGravado: 100000,
      iva21: 21000,
      totalArs: 121000,
      moneda: 'PES',
      cae: '74260007123456',
      caeVencimiento: '2026-12-25',
      ambienteEmision: 'SIMULADO_HOMOLOGACION',
      qrAfipUrl: 'https://www.afip.gob.ar/fe/qr/?p=eyJ2ZXIiOjF9',
      itemsJson: [{ descripcion: 'Ventanal A40 2400x2100', cantidad: 1, precioUnitario: 121000, subtotal: 121000 }],
      estado: 'EMITIDA' as const,
      facturaAsociadaId: null,
    };
    const { service } = crearServicio({ facturaExistente: facturaMock });

    const { pdf, nombreArchivo } = await service.generarPdfFactura(companyId, 'fac-orig');
    expect(nombreArchivo).toBe('FACTURA_B-00004-00000007.pdf');
    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(2000);

    const nc = await service.emitirNotaCreditoAnulacion(companyId, 'fac-orig');
    expect(nc.tipoComprobante).toBe('NC_B');
    expect(nc.facturaAsociadaId).toBe('fac-orig');
    expect(facturaMock.estado).toBe('ANULADA_NC');
  });
});
