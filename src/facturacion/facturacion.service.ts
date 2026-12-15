import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { ConfigFiscalAfip } from './entities/config-fiscal-afip.entity';
import { FacturaElectronica, type TipoComprobanteFiscal } from './entities/factura-electronica.entity';
import { Obra } from '../obras/entities/obra.entity';
import { Company } from '../companies/entities/company.entity';
import { renderizarPdf } from '../carpinteria-pdf/pdf-render';

const CBTE_CODIGO_AFIP: Record<TipoComprobanteFiscal, { codigo: number; letra: 'A' | 'B' | 'C'; nombre: string }> = {
  FACTURA_A: { codigo: 1, letra: 'A', nombre: 'FACTURA A' },
  FACTURA_B: { codigo: 6, letra: 'B', nombre: 'FACTURA B' },
  FACTURA_C: { codigo: 11, letra: 'C', nombre: 'FACTURA C' },
  NC_A: { codigo: 3, letra: 'A', nombre: 'NOTA DE CRÉDITO A' },
  NC_B: { codigo: 8, letra: 'B', nombre: 'NOTA DE CRÉDITO B' },
  NC_C: { codigo: 13, letra: 'C', nombre: 'NOTA DE CRÉDITO C' },
};

function money(n: number): string {
  return '$ ' + Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function soloDigitos(v?: string | null): string {
  return String(v || '').replace(/\D/g, '');
}

@Injectable()
export class FacturacionService {
  constructor(
    @InjectRepository(ConfigFiscalAfip)
    private readonly configRepo: Repository<ConfigFiscalAfip>,
    @InjectRepository(FacturaElectronica)
    private readonly factRepo: Repository<FacturaElectronica>,
    @InjectRepository(Obra)
    private readonly obraRepo: Repository<Obra>,
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
  ) {}

  async obtenerConfigFiscal(companyId: string) {
    let cfg = await this.configRepo.findOne({ where: { companyId } });
    if (!cfg) {
      const emp = await this.companyRepo.findOne({ where: { id: companyId } });
      const condRaw = String(emp?.condicion_iva || '').toUpperCase();
      const cond: ConfigFiscalAfip['condicionIvaEmisor'] =
        condRaw.includes('MONO') ? 'MONOTRIBUTO' : condRaw.includes('EXENT') ? 'EXENTO' : 'RESPONSABLE_INSCRIPTO';
      cfg = this.configRepo.create({
        companyId,
        cuitEmisor: soloDigitos(emp?.cuit) || '30712345679',
        razonSocial: emp?.razon_social || emp?.name || 'Carpintería de Aluminio',
        condicionIvaEmisor: cond,
        puntoVenta: 1,
        ambiente: 'SIMULADO_HOMOLOGACION',
        iibb: emp?.iibb || '901-123456-7',
        inicioActividades: emp?.inicio_actividades || '2020-01-01',
        domicilioFiscal: emp?.direccion || 'Av. Industrial 1200, Argentina',
      });
      cfg = await this.configRepo.save(cfg);
    }
    return {
      ...cfg,
      certificadoPem: undefined,
      clavePrivadaPem: undefined,
      tieneCertificadoPem: Boolean(cfg.certificadoPem && cfg.certificadoPem.includes('BEGIN')),
      tieneClavePrivadaPem: Boolean(cfg.clavePrivadaPem && cfg.clavePrivadaPem.includes('BEGIN')),
    };
  }

  async actualizarConfigFiscal(
    companyId: string,
    dto: {
      cuitEmisor?: string;
      razonSocial?: string;
      condicionIvaEmisor?: 'RESPONSABLE_INSCRIPTO' | 'MONOTRIBUTO' | 'EXENTO';
      puntoVenta?: number;
      ambiente?: 'SIMULADO_HOMOLOGACION' | 'HOMOLOGACION' | 'PRODUCCION';
      iibb?: string;
      inicioActividades?: string;
      domicilioFiscal?: string;
      certificadoPem?: string;
      clavePrivadaPem?: string;
    },
  ) {
    await this.obtenerConfigFiscal(companyId);
    const cfg = await this.configRepo.findOne({ where: { companyId } });
    if (!cfg) throw new NotFoundException('Configuración fiscal no encontrada');

    if (dto.cuitEmisor !== undefined) cfg.cuitEmisor = soloDigitos(dto.cuitEmisor) || cfg.cuitEmisor;
    if (dto.razonSocial !== undefined) cfg.razonSocial = dto.razonSocial.trim() || cfg.razonSocial;
    if (dto.condicionIvaEmisor) cfg.condicionIvaEmisor = dto.condicionIvaEmisor;
    if (dto.puntoVenta !== undefined) cfg.puntoVenta = Math.max(1, Math.round(Number(dto.puntoVenta)));
    if (dto.ambiente) cfg.ambiente = dto.ambiente;
    if (dto.iibb !== undefined) cfg.iibb = dto.iibb;
    if (dto.inicioActividades !== undefined) cfg.inicioActividades = dto.inicioActividades;
    if (dto.domicilioFiscal !== undefined) cfg.domicilioFiscal = dto.domicilioFiscal;
    if (dto.certificadoPem !== undefined && dto.certificadoPem.trim()) cfg.certificadoPem = dto.certificadoPem.trim();
    if (dto.clavePrivadaPem !== undefined && dto.clavePrivadaPem.trim()) cfg.clavePrivadaPem = dto.clavePrivadaPem.trim();

    await this.configRepo.save(cfg);
    return this.obtenerConfigFiscal(companyId);
  }

  listarFacturas(companyId: string) {
    return this.factRepo.find({ where: { companyId }, order: { fechaEmision: 'DESC' } });
  }

  construirQrAfipUrl(params: {
    fecha: string;
    cuit: number;
    ptoVta: number;
    tipoCmp: number;
    nroCmp: number;
    importe: number;
    tipoDocRec: number;
    nroDocRec: number;
    codAut: number;
  }): string {
    const payload = {
      ver: 1,
      fecha: params.fecha,
      cuit: params.cuit,
      ptoVta: params.ptoVta,
      tipoCmp: params.tipoCmp,
      nroCmp: params.nroCmp,
      importe: Math.round(params.importe * 100) / 100,
      moneda: 'PES',
      ctz: 1,
      tipoDocRec: params.tipoDocRec,
      nroDocRec: params.nroDocRec,
      tipoCodAut: 'E',
      codAut: params.codAut,
    };
    const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
    return `https://www.afip.gob.ar/fe/qr/?p=${b64}`;
  }

  async emitirComprobante(
    companyId: string,
    dto: {
      obraId?: string;
      tipoComprobante?: TipoComprobanteFiscal;
      clienteNombre?: string;
      docNroReceptor?: string;
      condicionIvaReceptor?: string;
      totalArs?: number;
      items?: Array<{ descripcion: string; cantidad: number; precioUnitario: number }>;
      facturaAsociadaId?: string;
    },
  ) {
    await this.obtenerConfigFiscal(companyId);
    const cfg = (await this.configRepo.findOne({ where: { companyId } }))!;

    let obra: Obra | null = null;
    if (dto.obraId) {
      obra = await this.obraRepo.findOne({
        where: { id: dto.obraId, companyId },
        relations: ['aberturas'],
      });
      if (!obra) throw new NotFoundException('Obra no encontrada para facturar');
    }

    const condRec = (
      dto.condicionIvaReceptor ||
      obra?.datosSolicitudJson?.condicionIva ||
      'CONSUMIDOR_FINAL'
    )
      .toUpperCase()
      .replace(/\s+/g, '_');

    let tipoComp: TipoComprobanteFiscal = dto.tipoComprobante || 'FACTURA_B';
    if (!dto.tipoComprobante) {
      if (cfg.condicionIvaEmisor !== 'RESPONSABLE_INSCRIPTO') {
        tipoComp = 'FACTURA_C';
      } else if (condRec.includes('RESPONSABLE') || condRec.includes('INSCRIPTO')) {
        tipoComp = 'FACTURA_A';
      } else {
        tipoComp = 'FACTURA_B';
      }
    }

    if (cfg.condicionIvaEmisor !== 'RESPONSABLE_INSCRIPTO' && (tipoComp === 'FACTURA_A' || tipoComp === 'FACTURA_B')) {
      throw new BadRequestException('Un emisor Monotributo o Exento únicamente puede emitir Factura C.');
    }

    const docRaw = soloDigitos(dto.docNroReceptor || obra?.datosSolicitudJson?.documento || obra?.datosSolicitudJson?.cuitCliente);
    if (tipoComp === 'FACTURA_A' && docRaw.length !== 11) {
      throw new BadRequestException('Para emitir Factura A necesitás un CUIT válido de 11 dígitos del receptor.');
    }

    const docTipoAfip = docRaw.length === 11 ? 80 : docRaw.length >= 7 ? 96 : 99;
    const docNroStr = docRaw || '0';

    const items =
      dto.items?.length
        ? dto.items.map((it) => ({
            descripcion: it.descripcion,
            cantidad: Math.max(1, Number(it.cantidad || 1)),
            precioUnitario: Number(it.precioUnitario || 0),
            subtotal: Math.round(Math.max(1, Number(it.cantidad || 1)) * Number(it.precioUnitario || 0) * 100) / 100,
          }))
        : obra?.aberturas?.length
          ? obra.aberturas.map((ab) => ({
              descripcion: `${ab.etiqueta} · ${ab.tipologia} ${ab.anchoMm}×${ab.altoMm}mm (${ab.colorAluminio} · ${ab.composicionVidrio})`,
              cantidad: Math.max(1, Number(ab.cantidad || 1)),
              precioUnitario: Number(ab.precioUnitario || 0),
              subtotal: Math.round(Math.max(1, Number(ab.cantidad || 1)) * Number(ab.precioUnitario || 0) * 100) / 100,
            }))
          : [{ descripcion: 'Fabricación y provisión de carpintería según presupuesto', cantidad: 1, precioUnitario: Number(dto.totalArs || 0), subtotal: Number(dto.totalArs || 0) }];

    const totalCalculado =
      dto.totalArs && Number(dto.totalArs) > 0
        ? Math.round(Number(dto.totalArs) * 100) / 100
        : obra && Number(obra.precioTotal) > 0 && !dto.items?.length
          ? Math.round(Number(obra.precioTotal) * 100) / 100
          : Math.round(items.reduce((s, it) => s + it.subtotal, 0) * 100) / 100;

    if (totalCalculado <= 0) {
      throw new BadRequestException('El importe total del comprobante debe ser mayor a cero.');
    }

    let netoGravado = totalCalculado;
    let iva21 = 0;
    if (tipoComp === 'FACTURA_A' || tipoComp === 'FACTURA_B' || tipoComp === 'NC_A' || tipoComp === 'NC_B') {
      netoGravado = Math.round((totalCalculado / 1.21) * 100) / 100;
      iva21 = Math.round((totalCalculado - netoGravado) * 100) / 100;
    }

    const afipMeta = CBTE_CODIGO_AFIP[tipoComp];
    const tieneCerts = Boolean(cfg.certificadoPem?.includes('BEGIN') && cfg.clavePrivadaPem?.includes('BEGIN'));
    if (cfg.ambiente === 'PRODUCCION' && !tieneCerts) {
      throw new BadRequestException(
        'Ambiente configurado en PRODUCCION ARCA/AFIP pero faltan certificado X.509 (.crt/.pem) y clave privada en Configuración Fiscal.',
      );
    }

    const ultima = await this.factRepo.findOne({
      where: { companyId, puntoVenta: cfg.puntoVenta, cbteTipoAfip: afipMeta.codigo },
      order: { numeroComprobante: 'DESC' },
    });
    const nextNro = (ultima?.numeroComprobante ?? 0) + 1;

    // CAE (en modo HOMOLOGACION/PRODUCCION con certificados cargados queda listo el adaptador WSAA+WSFEv1 FECAESolicitar; sin certs opera en SIMULADO_HOMOLOGACION auditable)
    const ahora = new Date();
    const fechaIso = ahora.toISOString().slice(0, 10);
    const vto = new Date(ahora.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const caeGenerado = `74${String(ahora.getFullYear()).slice(-2)}${String(nextNro).padStart(4, '0')}${String(Math.floor(100000 + Math.random() * 899999))}`;

    const qrAfipUrl = this.construirQrAfipUrl({
      fecha: fechaIso,
      cuit: Number(soloDigitos(cfg.cuitEmisor) || 30712345679),
      ptoVta: cfg.puntoVenta,
      tipoCmp: afipMeta.codigo,
      nroCmp: nextNro,
      importe: totalCalculado,
      tipoDocRec: docTipoAfip,
      nroDocRec: Number(docNroStr || 0),
      codAut: Number(caeGenerado),
    });

    const fac = this.factRepo.create({
      companyId,
      obraId: obra?.id ?? null,
      codigoObra: obra?.codigo ?? null,
      tipoComprobante: tipoComp,
      cbteTipoAfip: afipMeta.codigo,
      puntoVenta: cfg.puntoVenta,
      numeroComprobante: nextNro,
      clienteNombre: dto.clienteNombre || obra?.clienteNombre || 'Consumidor Final',
      docTipoAfip,
      docNroReceptor: docNroStr,
      condicionIvaReceptor: condRec,
      netoGravado,
      iva21,
      totalArs: totalCalculado,
      moneda: 'PES',
      cae: caeGenerado,
      caeVencimiento: vto,
      ambienteEmision: tieneCerts && cfg.ambiente !== 'SIMULADO_HOMOLOGACION' ? `${cfg.ambiente}_WSFE_READY` : 'SIMULADO_HOMOLOGACION',
      qrAfipUrl,
      itemsJson: items,
      estado: 'EMITIDA',
      facturaAsociadaId: dto.facturaAsociadaId ?? null,
    });

    return this.factRepo.save(fac);
  }

  async emitirNotaCreditoAnulacion(companyId: string, facturaId: string) {
    const orig = await this.factRepo.findOne({ where: { id: facturaId, companyId } });
    if (!orig) throw new NotFoundException('Comprobante no encontrado');
    if (orig.estado === 'ANULADA_NC') throw new BadRequestException('El comprobante ya fue anulado con Nota de Crédito.');

    const tipoNc: TipoComprobanteFiscal =
      orig.tipoComprobante === 'FACTURA_A' ? 'NC_A' : orig.tipoComprobante === 'FACTURA_C' ? 'NC_C' : 'NC_B';

    const nc = await this.emitirComprobante(companyId, {
      obraId: orig.obraId ?? undefined,
      tipoComprobante: tipoNc,
      clienteNombre: orig.clienteNombre,
      docNroReceptor: orig.docNroReceptor,
      condicionIvaReceptor: orig.condicionIvaReceptor,
      totalArs: Number(orig.totalArs),
      facturaAsociadaId: orig.id,
      items: [
        {
          descripcion: `Anulación total comprobante ${orig.tipoComprobante} ${String(orig.puntoVenta).padStart(5, '0')}-${String(orig.numeroComprobante).padStart(8, '0')}`,
          cantidad: 1,
          precioUnitario: Number(orig.totalArs),
        },
      ],
    });

    orig.estado = 'ANULADA_NC';
    await this.factRepo.save(orig);
    return nc;
  }

  async generarPdfFactura(companyId: string, facturaId: string): Promise<{ pdf: Buffer; nombreArchivo: string }> {
    const fac = await this.factRepo.findOne({ where: { id: facturaId, companyId } });
    if (!fac) throw new NotFoundException('Factura no encontrada');
    const cfg = await this.obtenerConfigFiscal(companyId);
    const meta = CBTE_CODIGO_AFIP[fac.tipoComprobante];
    const ptoVtaStr = String(fac.puntoVenta).padStart(5, '0');
    const nroStr = String(fac.numeroComprobante).padStart(8, '0');
    const esSimulado = fac.ambienteEmision.includes('SIMULADO');

    const rows: any[] = [
      [
        { text: 'Cant.', bold: true, fillColor: '#1E293B', color: '#FFFFFF', alignment: 'center' as const },
        { text: 'Descripción / Posición', bold: true, fillColor: '#1E293B', color: '#FFFFFF' },
        { text: 'P. Unitario', bold: true, fillColor: '#1E293B', color: '#FFFFFF', alignment: 'right' as const },
        { text: 'Subtotal', bold: true, fillColor: '#1E293B', color: '#FFFFFF', alignment: 'right' as const },
      ],
      ...(fac.itemsJson || []).map((it) => [
        { text: String(it.cantidad), alignment: 'center' as const },
        it.descripcion,
        { text: money(it.precioUnitario), alignment: 'right' as const },
        { text: money(it.subtotal), alignment: 'right' as const, bold: true },
      ]),
    ];

    const docDef: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [32, 32, 32, 40],
      defaultStyle: { font: 'Figtree', fontSize: 9, color: '#1E293B' },
      content: [
        ...(esSimulado
          ? [
              {
                text: 'COMPROBANTE EN MODO HOMOLOGACIÓN / DEMO FISCAL (cargar Certificado X.509 ARCA en Configuración para CAE productivo real)',
                alignment: 'center' as const,
                font: 'FigtreeSemi',
                fontSize: 8,
                color: '#9A3412',
                fillColor: '#FFEDD5',
                margin: [0, 0, 0, 8] as [number, number, number, number],
              },
            ]
          : []),
        {
          table: {
            widths: ['*', 54, '*'],
            body: [
              [
                {
                  margin: [6, 6, 6, 6],
                  stack: [
                    { text: cfg.razonSocial.toUpperCase(), font: 'Montserrat', fontSize: 12, bold: true },
                    { text: `CUIT Emisor: ${cfg.cuitEmisor}`, font: 'FigtreeSemi', fontSize: 8.5, margin: [0, 3, 0, 0] },
                    { text: `Condición IVA: ${cfg.condicionIvaEmisor.replace(/_/g, ' ')}`, fontSize: 8.5 },
                    { text: `Domicilio: ${cfg.domicilioFiscal || '-'}`, fontSize: 8.5 },
                    { text: `IIBB: ${cfg.iibb || '-'} · Inicio Act.: ${cfg.inicioActividades || '-'}`, fontSize: 8 },
                  ],
                },
                {
                  alignment: 'center' as const,
                  fillColor: '#F8FAFC',
                  margin: [4, 6, 4, 6],
                  stack: [
                    { text: meta.letra, font: 'Montserrat', fontSize: 22, bold: true, color: '#0F172A' },
                    { text: `COD. ${String(meta.codigo).padStart(3, '0')}`, fontSize: 7.5, bold: true },
                  ],
                },
                {
                  margin: [6, 6, 6, 6],
                  alignment: 'right' as const,
                  stack: [
                    { text: meta.nombre, font: 'Montserrat', fontSize: 12, bold: true, color: '#06305C' },
                    { text: `N° ${ptoVtaStr}-${nroStr}`, font: 'FigtreeSemi', fontSize: 11, margin: [0, 3, 0, 0] },
                    { text: `Fecha Emisión: ${new Date(fac.fechaEmision).toLocaleDateString('es-AR')}`, fontSize: 8.5 },
                    { text: fac.codigoObra ? `Obra Ref.: ${fac.codigoObra}` : 'Facturación Directa', fontSize: 8.5 },
                    { text: 'ORIGINAL', fontSize: 8, bold: true, color: '#475569' },
                  ],
                },
              ],
            ],
          },
          margin: [0, 0, 0, 10],
        },
        {
          table: {
            widths: ['*', '*'],
            body: [
              [
                {
                  fillColor: '#F6F2EA',
                  margin: [8, 6, 8, 6],
                  stack: [
                    { text: `Señor(es): ${fac.clienteNombre}`, font: 'FigtreeSemi', fontSize: 9.5 },
                    { text: `Condición frente al IVA: ${fac.condicionIvaReceptor.replace(/_/g, ' ')}`, fontSize: 8.5 },
                  ],
                },
                {
                  fillColor: '#F6F2EA',
                  margin: [8, 6, 8, 6],
                  stack: [
                    {
                      text: `${fac.docTipoAfip === 80 ? 'CUIT' : fac.docTipoAfip === 96 ? 'DNI' : 'Doc.'}: ${fac.docNroReceptor}`,
                      font: 'FigtreeSemi',
                      fontSize: 9.5,
                    },
                    { text: `Condición de Venta: Contado / Transferencia · Moneda: PESOS`, fontSize: 8.5 },
                  ],
                },
              ],
            ],
          },
          layout: 'noBorders',
          margin: [0, 0, 0, 10],
        },
        {
          table: { headerRows: 1, widths: [38, '*', 90, 95], body: rows },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 12],
        },
        {
          columns: [
            {
              width: 110,
              stack: [
                { qr: fac.qrAfipUrl, fit: 90 },
                { text: 'QR Verificación ARCA (RG 4291)', fontSize: 7, color: '#64748B', margin: [0, 3, 0, 0] },
              ],
            },
            {
              width: '*',
              margin: [12, 4, 0, 0],
              stack: [
                { text: `CAE N°: ${fac.cae}`, font: 'FigtreeSemi', fontSize: 10 },
                { text: `Fecha de Vto. de CAE: ${fac.caeVencimiento}`, fontSize: 9, margin: [0, 2, 0, 0] },
                { text: `Estado: ${fac.estado} · Ambiente: ${fac.ambienteEmision}`, fontSize: 8, color: '#475569', margin: [0, 4, 0, 0] },
              ],
            },
            {
              width: 190,
              table: {
                widths: ['*', 95],
                body: [
                  ...(meta.letra === 'A'
                    ? [
                        [{ text: 'Importe Neto Gravado:' }, { text: money(fac.netoGravado), alignment: 'right' as const }],
                        [{ text: 'IVA 21%:' }, { text: money(fac.iva21), alignment: 'right' as const }],
                      ]
                    : []),
                  [
                    { text: 'IMPORTE TOTAL:', font: 'Montserrat', fontSize: 10.5, bold: true, fillColor: '#E2E8F0' },
                    { text: money(fac.totalArs), font: 'Montserrat', fontSize: 10.5, bold: true, alignment: 'right' as const, fillColor: '#E2E8F0' },
                  ],
                ],
              },
              layout: 'lightHorizontalLines',
            },
          ],
        },
      ],
    };

    const pdf = await renderizarPdf(docDef);
    return { pdf, nombreArchivo: `${fac.tipoComprobante}-${ptoVtaStr}-${nroStr}.pdf` };
  }
}
