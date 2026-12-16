import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Response } from 'express';
import { existsSync } from 'fs';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { Obra } from '../obras/entities/obra.entity';
import { Company } from '../companies/entities/company.entity';
import { AgendaObra } from '../operaciones/entities/agenda-obra.entity';
import { GarantiaObra } from '../postventa/entities/garantia-obra.entity';
import { ObrasService } from '../obras/obras.service';
import { CarpinteriaPdfService } from '../carpinteria-pdf/carpinteria-pdf.service';
import { SolicitudesServicioService } from '../solicitudes-servicio/solicitudes-servicio.service';
import { CrearSolicitudServicioPublicaDto } from '../solicitudes-servicio/dto/solicitud-servicio.dto';
import { esFotoPublicaPermitida } from '../solicitudes-servicio/solicitud-servicio.util';
import { formatoDeFoto } from '../common/tipo-archivo.util';
import { calcularBeneficiosVolumenObra, type PackComercialId } from '../modena/evaluacion-tecnica.util';
import { CATALOGO_LINEAS_EXTRUSORAS, EXTRUSORAS_CATALOGO } from '../modena/catalogos-extrusoras';

/** Endpoints públicos por token para el portal del cliente / arquitecto (sin JWT). */
@Controller('portal-obra')
export class PortalObraController {
  constructor(
    @InjectRepository(Obra)
    private readonly obraRepo: Repository<Obra>,
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    @InjectRepository(AgendaObra)
    private readonly agendaRepo: Repository<AgendaObra>,
    @InjectRepository(GarantiaObra)
    private readonly garRepo: Repository<GarantiaObra>,
    private readonly obrasService: ObrasService,
    private readonly pdfService: CarpinteriaPdfService,
    private readonly solicitudesServicio: SolicitudesServicioService,
  ) {}

  @Get('extrusoras')
  extrusorasPublicas() {
    return {
      extrusoras: EXTRUSORAS_CATALOGO,
      lineas: Object.values(CATALOGO_LINEAS_EXTRUSORAS),
    };
  }

  @Get('opiniones/publicas')
  async opinionesPublicas() {
    const rows = await this.garRepo.find({ order: { createdAt: 'DESC' }, take: 12 });
    const conNps = rows.filter((r) => r.npsPuntaje && r.npsPuntaje > 0);
    if (conNps.length > 0) {
      return conNps.map((r) => ({
        cliente: r.clienteNombre,
        puntaje: r.npsPuntaje,
        comentario: r.npsComentario || 'Excelente terminación en Línea Módena.',
        fecha: r.createdAt,
      }));
    }
    return [
      { cliente: 'Arq. Martín Pérez', puntaje: 5, comentario: 'Excelente hermeticidad en DVH y entrega puntual en Nordelta.' },
      { cliente: 'Lucía Fernández', puntaje: 5, comentario: 'Las puertas balcón Módena quedaron impecables, el visor 3D ayudó muchísimo.' },
      { cliente: 'Estudio Sur Arquitectura', puntaje: 5, comentario: 'Muy prolijo el despiece, los premarcos y la colocación en obra.' },
    ];
  }

  private normalizarTipologia(raw?: string): any {
    const t = String(raw || 'VCDVH').toUpperCase();
    const aliases: Record<string, string> = {
      MODENA_CORREDIZA_2H: 'VCDVH',
      OSCILOBATIENTE_1H: 'VAR',
      PANO_FIJO: 'PFR',
      BANDEROLA: 'VBR',
      PUERTA_ABRIR_1H: 'PRR',
    };
    return aliases[t] || t;
  }

  @Post('cotizar-item')
  async cotizarItemPublico(@Body() body: any) {
    const empresas = await this.companyRepo.find({ take: 1 });
    if (!empresas.length) throw new NotFoundException('No hay empresa configurada');
    const tipoVidrio = body.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH';
    return this.obrasService.cotizarItemParaPortal(empresas[0].id, {
      tipologia: this.normalizarTipologia(body.tipologia),
      anchoMm: Number(body.anchoMm || 1500),
      altoMm: Number(body.altoMm || 1100),
      cantidad: Math.max(1, Number(body.cantidad || 1)),
      tipoVidrio,
      espesorVidrioMm: Number(body.espesorVidrioMm || (tipoVidrio === 'SIMPLE' ? 4 : 8)),
      composicionVidrio: body.composicionVidrio,
      colorAluminio: body.colorAluminio || 'Blanco Pintado',
      lineaSistema: body.lineaSistema || 'MODENA',
      alturaEdificioM: body.alturaEdificioM !== undefined ? Number(body.alturaEdificioM) : 6,
      conPremarco: Boolean(body.conPremarco),
      conTapapremarco: Boolean(body.conTapapremarco),
      conMosquitero: Boolean(body.conMosquitero),
      conTravesano: Boolean(body.conTravesano),
      osciloBatiente: Boolean(body.osciloBatiente),
      lowE: Boolean(body.lowE),
      manoApertura: body.manoApertura || 'BILATERAL',
      manijaTipo: body.manijaTipo || 'ESTANDAR',
      umbralTransitable: Boolean(body.umbralTransitable),
      persianaCajon: Boolean(body.persianaCajon),
    });
  }

  @Post('cotizar-compuesto')
  async cotizarCompuestoPublico(@Body() body: any) {
    const empresas = await this.companyRepo.find({ take: 1 });
    if (!empresas.length) throw new NotFoundException('No hay empresa configurada');
    const tipoVidrio = body.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH';
    const modulos = Array.isArray(body.modulos) ? body.modulos : [];
    return this.obrasService.cotizarCompuestoParaPortal(empresas[0].id, {
      disposicion: body.disposicion === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL',
      codigoAcople: body.codigoAcople,
      modulos: modulos.slice(0, 3).map((m: any) => ({
        tipologia: this.normalizarTipologia(m?.tipologia),
        anchoMm: Number(m?.anchoMm || 1000),
        altoMm: Number(m?.altoMm || 1100),
        conTravesano: Boolean(m?.conTravesano),
        osciloBatiente: Boolean(m?.osciloBatiente),
        manoApertura: m?.manoApertura,
      })),
      cantidad: Math.max(1, Number(body.cantidad || 1)),
      tipoVidrio,
      espesorVidrioMm: Number(body.espesorVidrioMm || (tipoVidrio === 'SIMPLE' ? 4 : 8)),
      composicionVidrio: body.composicionVidrio,
      colorAluminio: body.colorAluminio || 'Blanco Pintado',
      lineaSistema: body.lineaSistema || 'MODENA',
      alturaEdificioM: body.alturaEdificioM !== undefined ? Number(body.alturaEdificioM) : 6,
      conPremarco: Boolean(body.conPremarco),
      conTapapremarco: Boolean(body.conTapapremarco),
      lowE: Boolean(body.lowE),
    });
  }

  @Post('presupuesto-previo.pdf')
  async descargarPresupuestoPrevio(@Body() body: any, @Res() res: Response) {
    const empresas = await this.companyRepo.find({ take: 1 });
    if (!empresas.length) throw new NotFoundException('No hay empresa configurada');
    const emp = empresas[0];
    const items = Array.isArray(body.aberturas) ? body.aberturas : [];
    if (!items.length) {
      throw new BadRequestException('Agregá al menos una abertura para generar el presupuesto PDF.');
    }
    const itemsNormalizados = items.slice(0, 60).map((a: any, idx: number) => ({
      ...a,
      etiqueta: a.etiqueta || `AB-${String(idx + 1).padStart(2, '0')}`,
      tipologia: this.normalizarTipologia(a.tipologia),
      modulosCompuestos: Array.isArray(a.modulosCompuestos)
        ? a.modulosCompuestos.slice(0, 3).map((m: any) => ({
            ...m,
            tipologia: this.normalizarTipologia(m?.tipologia),
          }))
        : undefined,
    }));
    const packId: PackComercialId = ['SOLO_FABRICA', 'ENVIO_OBRA', 'LLAVE_EN_MANO'].includes(String(body.packComercialId))
      ? body.packComercialId
      : 'LLAVE_EN_MANO';

    const obraVirtual = await this.obrasService.armarObraVirtualParaPdf(emp.id, {
      nombreObra: body.nombreObra,
      clienteNombre: body.clienteNombre,
      direccionObra: body.direccionObra,
      packId,
      requiereRetiroUsada: Boolean(body.requiereRetiroUsada),
      aberturas: itemsNormalizados,
    });
    const membrete = [emp.name, emp.direccion, emp.telefono, emp.cuit ? `CUIT ${emp.cuit}` : ''].filter(Boolean).join(' · ');
    const buf = await this.pdfService.generar(obraVirtual, 'presupuesto', membrete || undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Planilla-Presupuesto-Casa.pdf"');
    res.send(buf);
  }

  @Post('solicitar-presupuesto')
  async solicitarPresupuesto(@Body() body: any) {
    const empresas = await this.companyRepo.find({ take: 1 });
    if (!empresas.length) throw new NotFoundException('No hay empresa configurada');
    const items = Array.isArray(body.aberturas) && body.aberturas.length
      ? body.aberturas
      : [
          {
            etiqueta: body.etiqueta || 'WEB-01',
            ubicacionObra: body.ubicacionObra || 'General',
            tipologia: body.tipologia || 'VCDVH',
            anchoMm: Number(body.anchoMm || 1500),
            altoMm: Number(body.altoMm || 1100),
            cantidad: Number(body.cantidad || 1),
            colorAluminio: body.colorAluminio || 'Blanco Pintado',
            tipoVidrio: body.tipoVidrio || 'DVH',
            composicionVidrio: body.composicionVidrio,
            lineaSistema: body.lineaSistema || 'MODENA',
            conPremarco: Boolean(body.conPremarco),
            conTapapremarco: Boolean(body.conTapapremarco),
            conMosquitero: Boolean(body.conMosquitero),
            conTravesano: Boolean(body.conTravesano),
            osciloBatiente: Boolean(body.osciloBatiente),
            lowE: Boolean(body.lowE),
            manoApertura: body.manoApertura || 'BILATERAL',
            manijaTipo: body.manijaTipo || 'ESTANDAR',
            umbralTransitable: Boolean(body.umbralTransitable),
            persianaCajon: Boolean(body.persianaCajon),
          },
        ];

    const fotosObraJson = Array.isArray(body.fotosObra)
      ? body.fotosObra
          .filter((f: any) => f && esFotoPublicaPermitida(f.url))
          .slice(0, 6)
          .map((f: any) => ({
            url: String(f.url),
            nombre: String(f.nombre || 'Foto obra').slice(0, 80),
            detalle: f.detalle ? String(f.detalle).slice(0, 140) : undefined,
          }))
      : undefined;

    const datosSolicitudJson =
      body.datosSolicitud && typeof body.datosSolicitud === 'object' ? body.datosSolicitud : undefined;

    const obra = await this.obrasService.crearObra(empresas[0].id, {
      nombreObra: body.nombreObra || `Solicitud Web — ${body.clienteNombre || 'Cliente'}`,
      clienteNombre: body.clienteNombre || 'Cliente Web',
      direccionObra: body.direccionObra || '',
      observaciones: body.observaciones || 'Solicitud desde Portal Web',
      fotosObraJson,
      datosSolicitudJson,
      aberturas: items.map((a: any, idx: number) => ({
        etiqueta: a.etiqueta || `AB-${String(idx + 1).padStart(2, '0')}`,
        ubicacionObra: a.ubicacionObra || 'General',
        tipologia: this.normalizarTipologia(a.tipologia),
        anchoMm: Number(a.anchoMm || 1500),
        altoMm: Number(a.altoMm || 1100),
        cantidad: Math.max(1, Number(a.cantidad || 1)),
        colorAluminio: a.colorAluminio || 'Blanco Pintado',
        tipoVidrio: a.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH',
        espesorVidrioMm: a.espesorVidrioMm ? Number(a.espesorVidrioMm) : a.tipoVidrio === 'SIMPLE' ? 4 : 8,
        composicionVidrio: a.composicionVidrio,
        lineaSistema: a.lineaSistema || 'MODENA',
        alturaEdificioM: a.alturaEdificioM !== undefined ? Number(a.alturaEdificioM) : 6,
        conPremarco: Boolean(a.conPremarco),
        conTapapremarco: Boolean(a.conTapapremarco),
        conMosquitero: Boolean(a.conMosquitero),
        conTravesano: Boolean(a.conTravesano),
        osciloBatiente: Boolean(a.osciloBatiente),
        lowE: Boolean(a.lowE),
        manoApertura: a.manoApertura || 'BILATERAL',
        manijaTipo: a.manijaTipo || 'ESTANDAR',
        umbralTransitable: Boolean(a.umbralTransitable),
        persianaCajon: Boolean(a.persianaCajon),
        esCompuesto: Boolean(a.esCompuesto),
        disposicionCompuesta: a.disposicionCompuesta === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL',
        codigoAcople: a.codigoAcople,
        modulosCompuestos: Array.isArray(a.modulosCompuestos)
          ? a.modulosCompuestos.slice(0, 3).map((m: any) => ({
              tipologia: this.normalizarTipologia(m?.tipologia),
              anchoMm: Number(m?.anchoMm || 1000),
              altoMm: Number(m?.altoMm || 1100),
              conTravesano: Boolean(m?.conTravesano),
              osciloBatiente: Boolean(m?.osciloBatiente),
              manoApertura: m?.manoApertura,
            }))
          : undefined,
      })),
    });

    const unidadesTotal = (obra.aberturas ?? []).reduce((s, a) => s + Math.max(1, a.cantidad), 0);
    const packIdRaw = String(datosSolicitudJson?.packComercialId || '');
    const packId: PackComercialId = ['SOLO_FABRICA', 'ENVIO_OBRA', 'LLAVE_EN_MANO'].includes(packIdRaw)
      ? (packIdRaw as PackComercialId)
      : datosSolicitudJson?.servicioRequerido?.includes('retiro por taller')
        ? 'SOLO_FABRICA'
        : datosSolicitudJson?.servicioRequerido?.includes('sin colocación')
          ? 'ENVIO_OBRA'
          : 'LLAVE_EN_MANO';

    const beneficios = calcularBeneficiosVolumenObra({
      unidades: unidadesTotal,
      subtotalAberturasArs: Number(obra.precioTotal || 0),
      packId,
      requiereRetiroUsada: Boolean(datosSolicitudJson?.requiereRetiroUsada),
    });

    obra.datosSolicitudJson = {
      ...(datosSolicitudJson || {}),
      beneficiosComerciales: beneficios,
    };
    await this.obraRepo.save(obra);

    return {
      ok: true,
      codigo: obra.codigo,
      tokenPublico: obra.tokenPublico,
      precioTotal: obra.precioTotal,
      beneficiosComerciales: beneficios,
    };
  }

  /**
   * Pedido Web desde `/pedir-servicio` (replicando el circuito de Pedidos Web
   * del taller): registra la solicitud en la bandeja del ERP con número
   * correlativo `PW-YYYY-NNNN` sin inventar presupuestos automáticos ni crear
   * una Obra hasta que el operador la acepte.
   */
  @Post('solicitudes-servicio')
  crearSolicitudServicioPublica(@Body() dto: CrearSolicitudServicioPublicaDto) {
    return this.solicitudesServicio.crearPublica(dto);
  }

  @Post('subir-fotos')
  @UseInterceptors(FilesInterceptor('fotos', 6, { limits: { fileSize: 10 * 1024 * 1024 } }))
  async subirFotosPublicas(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) {
      throw new BadRequestException('Seleccioná al menos una foto en formato JPG, PNG, WebP o HEIC.');
    }
    const usarCloudinary = (process.env.CLOUDINARY_URL ?? '').trim().startsWith('cloudinary://');
    if (usarCloudinary) {
      cloudinary.config({ secure: true });
    }
    const folderCloud = [process.env.CLOUDINARY_CARPETA?.trim(), 'portal-obras'].filter(Boolean).join('/');
    const dir = join(process.cwd(), 'uploads', 'portal-obras');
    if (!usarCloudinary) {
      await mkdir(dir, { recursive: true });
    }
    const fotos: Array<{ url: string; nombre: string; formato: string }> = [];

    for (const file of files.slice(0, 6)) {
      const ext = formatoDeFoto(file.buffer);
      if (!ext) {
        throw new BadRequestException(`El archivo "${file.originalname || 'foto'}" no es una imagen válida (JPG/PNG/WebP/HEIC).`);
      }
      if (usarCloudinary) {
        const secureUrl = await new Promise<string>((resolve, reject) => {
          const flujo = cloudinary.uploader.upload_stream(
            { folder: folderCloud, resource_type: 'image', overwrite: false },
            (error, resultado) => {
              if (error || !resultado?.secure_url) {
                return reject(error ?? new Error('Cloudinary no devolvió URL de imagen'));
              }
              resolve(resultado.secure_url);
            },
          );
          flujo.end(file.buffer);
        });
        fotos.push({
          url: secureUrl,
          nombre: String(file.originalname || `foto.${ext}`).slice(0, 80),
          formato: ext,
        });
      } else {
        const archivo = `${randomUUID()}.${ext}`;
        await writeFile(join(dir, archivo), file.buffer);
        fotos.push({
          url: `/api/portal-obra/foto/${archivo}`,
          nombre: String(file.originalname || `foto.${ext}`).slice(0, 80),
          formato: ext,
        });
      }
    }
    return { fotos };
  }

  @Get('foto/:archivo')
  verFotoPublica(@Param('archivo') archivo: string, @Res() res: Response) {
    if (!/^[0-9a-f-]+\.(jpg|png|webp|heic)$/i.test(archivo)) {
      throw new BadRequestException('Nombre de archivo inválido');
    }
    const ruta = join(process.cwd(), 'uploads', 'portal-obras', archivo);
    if (!existsSync(ruta)) throw new NotFoundException('Foto no encontrada');
    return res.sendFile(ruta);
  }

  @Get(':token')
  async verObraPublica(@Param('token') token: string) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token }, relations: ['aberturas'] });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const [empresa, turnos, garantias] = await Promise.all([
      this.companyRepo.findOne({ where: { id: obra.companyId } }),
      this.agendaRepo.find({ where: { obraId: obra.id }, order: { fecha: 'ASC' } }),
      this.garRepo.find({ where: { obraId: obra.id }, order: { createdAt: 'DESC' } }),
    ]);
    const ds = obra.datosSolicitudJson || {};
    return {
      codigo: obra.codigo,
      nombreObra: obra.nombreObra,
      clienteNombre: obra.clienteNombre,
      direccionObra: obra.direccionObra,
      observaciones: obra.observaciones,
      estado: obra.estado,
      precioTotal: obra.precioTotal,
      senaRecibida: obra.senaRecibida,
      pesoTotalAluminioKg: obra.pesoTotalAluminioKg,
      superficieTotalVidrioM2: obra.superficieTotalVidrioM2,
      aprobadaEl: obra.aprobadaEl,
      fotosObra: obra.fotosObraJson || [],
      datosObraPublicos: obra.datosSolicitudJson
        ? {
            tipoProyecto: ds.tipoProyecto || null,
            tipoPropiedad: ds.tipoPropiedad || null,
            pisoAcceso: ds.pisoAcceso || null,
            servicioRequerido: ds.servicioRequerido || null,
            urgencia: ds.urgencia || null,
            horarioPreferido: ds.horarioPreferido || null,
            localidad: ds.localidad || null,
            requiereRetiroUsada: Boolean(ds.requiereRetiroUsada),
            beneficiosComerciales: ds.beneficiosComerciales || null,
          }
        : null,
      empresa: empresa
        ? { nombre: empresa.name, direccion: empresa.direccion, telefono: empresa.telefono }
        : { nombre: 'Carpintería Módena Pro', direccion: 'Av. Lafuente 67, CABA', telefono: '11-4455-8899' },
      turnos,
      garantias,
      aberturas: (obra.aberturas ?? []).map((a) => ({
        etiqueta: a.etiqueta,
        ubicacionObra: a.ubicacionObra,
        tipologia: a.tipologia,
        anchoMm: a.anchoMm,
        altoMm: a.altoMm,
        cantidad: a.cantidad,
        colorAluminio: a.colorAluminio,
        composicionVidrio: a.composicionVidrio,
        conPremarco: a.conPremarco,
        conTapapremarco: a.conTapapremarco,
        conMosquitero: a.conMosquitero,
        conTravesano: a.conTravesano,
        osciloBatiente: a.osciloBatiente,
        personalizacion: (a.despieceJson as any)?.personalizacion || null,
        precioUnitario: a.precioUnitario,
        estadoFabricacion: a.estadoFabricacion,
      })),
    };
  }

  @Post(':token/aprobar')
  async aprobarOnline(@Param('token') token: string) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token } });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const aprobada = await this.obrasService.aprobarObra(obra.companyId, obra.id);
    return {
      ok: true,
      codigo: aprobada.codigo,
      estado: aprobada.estado,
      aprobadaEl: aprobada.aprobadaEl,
      ordenCorteGenerada: aprobada.ordenCorteGenerada,
      pedidoVidrioGenerado: aprobada.pedidoVidrioGenerado,
    };
  }

  @Post(':token/turno')
  async agendarTurnoPublico(
    @Param('token') token: string,
    @Body() body: { tipo?: 'MEDICION' | 'COLOCACION'; fecha: string; franjaHoraria: string; notas?: string },
  ) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token } });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    return this.agendaRepo.save(
      this.agendaRepo.create({
        companyId: obra.companyId,
        obraId: obra.id,
        tipo: body.tipo || 'COLOCACION',
        clienteNombre: obra.clienteNombre || 'Cliente Web',
        direccion: obra.direccionObra || 'A confirmar',
        fecha: body.fecha,
        franjaHoraria: body.franjaHoraria || '09:00 a 11:00',
        notas: body.notas || null,
        estado: 'PENDIENTE',
      }),
    );
  }

  @Post(':token/opinion')
  async dejarOpinion(
    @Param('token') token: string,
    @Body() body: { puntaje: number; comentario?: string },
  ) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token } });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const count = await this.garRepo.count({ where: { companyId: obra.companyId } });
    return this.garRepo.save(
      this.garRepo.create({
        companyId: obra.companyId,
        obraId: obra.id,
        codigoReclamo: `NPS-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`,
        clienteNombre: obra.clienteNombre || 'Cliente',
        motivo: 'Encuesta de Satisfacción Web',
        estado: 'RESUELTA',
        npsPuntaje: Math.max(1, Math.min(5, Number(body.puntaje || 5))),
        npsComentario: body.comentario || null,
      }),
    );
  }

  @Post(':token/garantia')
  async solicitarGarantia(
    @Param('token') token: string,
    @Body() body: { motivo: string; detalle?: string },
  ) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token } });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const count = await this.garRepo.count({ where: { companyId: obra.companyId } });
    return this.garRepo.save(
      this.garRepo.create({
        companyId: obra.companyId,
        obraId: obra.id,
        codigoReclamo: `GAR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`,
        clienteNombre: obra.clienteNombre || 'Cliente',
        direccion: obra.direccionObra || null,
        motivo: body.motivo || 'Regulación de Cierres / Ruedas',
        detalle: body.detalle || null,
        estado: 'ABIERTA',
      }),
    );
  }

  @Get(':token/garantia.pdf')
  async descargarGarantia(@Param('token') token: string, @Res() res: Response) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token }, relations: ['aberturas'] });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const emp = await this.companyRepo.findOne({ where: { id: obra.companyId } });
    const membrete = [emp?.name, emp?.direccion, emp?.telefono, emp?.cuit ? `CUIT ${emp.cuit}` : ''].filter(Boolean).join(' · ');
    const buf = await this.pdfService.generar(obra, 'certificado-garantia', membrete || undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${obra.codigo}-garantia.pdf"`);
    res.send(buf);
  }

  @Get(':token/presupuesto.pdf')
  async descargarPresupuesto(@Param('token') token: string, @Res() res: Response) {
    const obra = await this.obraRepo.findOne({ where: { tokenPublico: token }, relations: ['aberturas'] });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    const emp = await this.companyRepo.findOne({ where: { id: obra.companyId } });
    const membrete = [emp?.name, emp?.direccion, emp?.telefono, emp?.cuit ? `CUIT ${emp.cuit}` : ''].filter(Boolean).join(' · ');
    const buf = await this.pdfService.generar(obra, 'presupuesto', membrete || undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${obra.codigo}-presupuesto.pdf"`);
    res.send(buf);
  }
}
