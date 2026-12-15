import { BadRequestException, forwardRef, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { Obra } from './entities/obra.entity';
import { AberturaObra, EstadoFabricacionAbertura } from './entities/abertura-obra.entity';
import { ConfigPreciosCarpinteria } from './entities/config-precios.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PerfilAluminio } from '../modena/entities/perfil-aluminio.entity';
import { AccesorioAluminio } from '../modena/entities/accesorio-aluminio.entity';
import { VidrioCarpinteria } from '../modena/entities/vidrio-carpinteria.entity';
import {
  CalculoAberturaInput,
  DespieceAberturaResult,
  TipologiaModena,
  calcularDespieceModena,
} from '../modena/motor-modena.util';
import {
  buscarPerfilCatalogo,
  CATALOGO_LINEAS_EXTRUSORAS,
  normalizarLineaSistema,
} from '../modena/catalogos-extrusoras';
import { ACCESORIOS_MAP } from '../modena/modena.catalogo';
import {
  CodigoAcopleCompuesto,
  DisposicionCompuesta,
  ModuloCompuestoInput,
  PackComercialId,
  calcularBeneficiosVolumenObra,
  calcularGeometriaCompuesta,
  combinarEficienciaModulos,
  evaluarEficienciaTermicaAcustica,
  fusionarDespieceCompuesto,
} from '../modena/evaluacion-tecnica.util';
import { OptimizadorService } from '../optimizador/optimizador.service';
import { CorteRequeridoInput, type OpcionesOptimizacion } from '../optimizador/optimizador-corte.util';
import { PanolService } from '../panol/panol.service';
import { EventsGateway } from '../events/events.gateway';
import { MailerService } from '../mensajes/mailer.service';
import { CompaniesService } from '../companies/companies.service';
import { CarpinteriaPdfService } from '../carpinteria-pdf/carpinteria-pdf.service';
import {
  armarMensajeWhatsappPresupuesto,
  armarWhatsappUrlPresupuesto,
  calcularTotalComercialObra,
} from './presupuesto.util';

@Injectable()
export class ObrasService {
  constructor(
    @InjectRepository(Obra)
    private readonly obraRepo: Repository<Obra>,
    @InjectRepository(AberturaObra)
    private readonly aberturaRepo: Repository<AberturaObra>,
    @InjectRepository(ConfigPreciosCarpinteria)
    private readonly configRepo: Repository<ConfigPreciosCarpinteria>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(PerfilAluminio)
    private readonly perfilRepo: Repository<PerfilAluminio>,
    @InjectRepository(AccesorioAluminio)
    private readonly accRepo: Repository<AccesorioAluminio>,
    @InjectRepository(VidrioCarpinteria)
    private readonly vidrioRepo: Repository<VidrioCarpinteria>,
    private readonly optimizadorService: OptimizadorService,
    private readonly panolService: PanolService,
    private readonly eventsGateway: EventsGateway,
    private readonly mailerService: MailerService,
    private readonly companiesService: CompaniesService,
    @Inject(forwardRef(() => CarpinteriaPdfService))
    private readonly pdfService: CarpinteriaPdfService,
  ) {}

  async obtenerOCrearConfigPrecios(companyId: string): Promise<ConfigPreciosCarpinteria> {
    let cfg = await this.configRepo.findOne({ where: { companyId } });
    if (!cfg) {
      cfg = this.configRepo.create({ companyId });
      cfg = await this.configRepo.save(cfg);
    }
    return cfg;
  }

  async actualizarConfigPrecios(companyId: string, body: Partial<ConfigPreciosCarpinteria>) {
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    Object.assign(cfg, body, { companyId });
    return this.configRepo.save(cfg);
  }

  async actualizarDolarYSincronizar(
    companyId: string,
    dto: {
      cotizacionUsd: number;
      tipoDolar?: string;
      monedaLista?: 'ARS' | 'USD';
      precioKgAluminioUsd?: number;
      precioM2VidrioSimpleUsd?: number;
      precioM2DvhUsd?: number;
      recalcularDesdeUsd?: boolean;
      recalcularPresupuestosAbiertos?: boolean;
    },
  ) {
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const tc = Math.max(1, Number(dto.cotizacionUsd || cfg.cotizacionUsd || 1200));
    const tcAnterior = Math.max(1, Number(cfg.cotizacionUsd || tc));

    cfg.cotizacionUsd = tc;
    if (dto.tipoDolar) cfg.tipoDolar = dto.tipoDolar;
    if (dto.monedaLista) cfg.monedaLista = dto.monedaLista;
    if (dto.precioKgAluminioUsd !== undefined) cfg.precioKgAluminioUsd = Number(dto.precioKgAluminioUsd);
    if (dto.precioM2VidrioSimpleUsd !== undefined) cfg.precioM2VidrioSimpleUsd = Number(dto.precioM2VidrioSimpleUsd);
    if (dto.precioM2DvhUsd !== undefined) cfg.precioM2DvhUsd = Number(dto.precioM2DvhUsd);
    cfg.ultimaActualizacionUsd = new Date();

    if (dto.recalcularDesdeUsd !== false) {
      cfg.precioKgAluminioBase = Math.round(Number(cfg.precioKgAluminioUsd || 9.58) * tc * 100) / 100;
      cfg.precioM2VidrioSimple = Math.round(Number(cfg.precioM2VidrioSimpleUsd || 35) * tc * 100) / 100;
      cfg.precioM2Dvh = Math.round(Number(cfg.precioM2DvhUsd || 81.67) * tc * 100) / 100;

      // Actualizar vidrios de la tabla según proporción o USD
      const factorTc = tc / tcAnterior;
      const vidrios = await this.vidrioRepo.find({ where: { companyId, activo: true } });
      for (const v of vidrios) {
        if (v.codigo === 'DVH-4+9+4') v.precioM2 = cfg.precioM2Dvh;
        else if (v.codigo === 'FLOAT-4') v.precioM2 = cfg.precioM2VidrioSimple;
        else if (Math.abs(factorTc - 1) > 0.001) v.precioM2 = Math.round(Number(v.precioM2) * factorTc * 100) / 100;
      }
      if (vidrios.length) await this.vidrioRepo.save(vidrios);

      // Si hay perfiles con override especial, escalarlos por la variación del dólar cuando corresponda
      if (Math.abs(factorTc - 1) > 0.001) {
        const perfiles = await this.perfilRepo.find({ where: { companyId } });
        const conOv = perfiles.filter((p) => p.precioKgOverride !== null && Number(p.precioKgOverride) > 0);
        for (const p of conOv) {
          p.precioKgOverride = Math.round(Number(p.precioKgOverride) * factorTc * 100) / 100;
        }
        if (conOv.length) await this.perfilRepo.save(conOv, { chunk: 100 });
      }
    }

    await this.configRepo.save(cfg);

    let obrasRecalculadas = 0;
    if (dto.recalcularPresupuestosAbiertos) {
      const abiertas = await this.obraRepo.find({ where: { companyId, estado: 'PRESUPUESTO' }, select: ['id'] });
      for (const o of abiertas) {
        await this.recalcularPreciosObra(companyId, o.id);
        obrasRecalculadas++;
      }
    }

    return {
      config: cfg,
      obrasRecalculadas,
    };
  }

  private factorLinea(linea?: string): number {
    const key = normalizarLineaSistema(linea);
    return CATALOGO_LINEAS_EXTRUSORAS[key]?.factorExtrusionPrecio ?? 1.0;
  }

  private async sincronizarEstadoObra(companyId: string, obraId: string) {
    const obra = await this.obtenerObra(companyId, obraId);
    const estados = (obra.aberturas ?? []).map((x) => x.estadoFabricacion);
    if (!estados.length) return;
    if (estados.every((e) => e === 'COLOCADO')) obra.estado = 'COLOCADA';
    else if (estados.every((e) => e === 'LISTO' || e === 'COLOCADO')) obra.estado = 'LISTA';
    else if (estados.some((e) => e === 'ARMADO' || e === 'ACRISTALADO' || e === 'MECANIZADO')) obra.estado = 'EN_ARMADO';
    else if (estados.some((e) => e === 'EN_CORTE')) obra.estado = 'EN_CORTE';
    await this.obraRepo.save(obra);
  }

  private async cotizarAbertura(
    companyId: string,
    despiece: DespieceAberturaResult,
    tipoVidrio: string,
    cfg: ConfigPreciosCarpinteria,
    composicionVidrio?: string,
  ): Promise<{ costoUnitario: number; precioUnitario: number }> {
    const fallbackMults: Record<string, number> = {
      'Blanco Pintado': 1,
      'Natural Anodizado': 0.95,
      'Negro Anodizado': 1.18,
      'Negro Texturado Micro': 1.22,
      'Gris Grafito': 1.15,
      'Champagne Anodizado': 1.12,
      'Bronce Colonial': 1.15,
      'Folio Madera': 1.35,
      'Folio Madera Roble': 1.35,
    };
    const multColor =
      cfg.multiplicadoresColor?.[despiece.colorAluminio] ??
      fallbackMults[despiece.colorAluminio] ??
      1;
    const [perfilesDb, accsDb, vidriosDb] = await Promise.all([
      this.perfilRepo.find({ where: { companyId } }),
      this.accRepo.find({ where: { companyId } }),
      this.vidrioRepo.find({ where: { companyId } }),
    ]);
    const perfilOverMap = new Map<string, number | null>();
    for (const p of perfilesDb) {
      perfilOverMap.set(`${p.linea || 'MODENA'}::${p.codigo}`, p.precioKgOverride);
      if (!perfilOverMap.has(p.codigo)) perfilOverMap.set(p.codigo, p.precioKgOverride);
    }
    const accPriceMap = new Map(accsDb.map((a) => [a.codigo, Number(a.precioUnitario)]));

    const lineaDesp = despiece.lineaSistema || 'MODENA';
    const costoAluminio = despiece.perfiles.reduce((sum, p) => {
      const ov = perfilOverMap.get(`${lineaDesp}::${p.codigo}`) ?? perfilOverMap.get(p.codigo);
      const precioKg = (ov ? Number(ov) : Number(cfg.precioKgAluminioBase)) * Number(multColor);
      return sum + p.pesoTotalKg * precioKg;
    }, 0);

    const areaVidrio = despiece.vidrios.reduce((s, v) => s + v.areaTotalM2, 0);
    const comp = (composicionVidrio || '').toLowerCase();
    const vidrioMatch =
      (comp
        ? vidriosDb.find(
            (v) =>
              comp.includes(v.codigo.toLowerCase()) ||
              (comp.includes('5+9+5') && v.codigo === 'DVH-5+9+5') ||
              ((comp.includes('low-e') || comp.includes('solar')) && v.codigo === 'DVH-SOLAR') ||
              ((comp.includes('laminado') || comp.includes('3+3')) && v.codigo === 'LAM-3+3') ||
              (comp.includes('6mm') && v.codigo === 'FLOAT-6') ||
              (comp.includes('5mm') && v.codigo === 'FLOAT-5'),
          )
        : undefined) || vidriosDb.find((v) => v.tipo === tipoVidrio);
    const precioM2 = vidrioMatch
      ? Number(vidrioMatch.precioM2)
      : tipoVidrio === 'DVH'
        ? Number(cfg.precioM2Dvh)
        : Number(cfg.precioM2VidrioSimple);
    const costoVidrio = areaVidrio * precioM2;

    const costoAccesorios = despiece.accesorios.reduce((s, a) => {
      const dbPrice = accPriceMap.get(a.codigo);
      const ref = ACCESORIOS_MAP.get(a.codigo);
      const unitPrice = dbPrice !== undefined ? dbPrice : ref ? ref.precioReferenciaArs : 1500;
      return s + unitPrice * a.cantidad;
    }, 0);

    const costoMateriales = costoAluminio + costoVidrio + costoAccesorios;
    const manoObra = costoMateriales * (Number(cfg.porcentajeManoObra) / 100);
    const costoUnitario = Math.round((costoMateriales + manoObra) * 100) / 100;
    const precioUnitario = Math.round(costoUnitario * (1 + Number(cfg.porcentajeMargen) / 100) * 100) / 100;
    return { costoUnitario, precioUnitario };
  }

  async cotizarItemParaPortal(
    companyId: string,
    dto: CalculoAberturaInput & {
      composicionVidrio?: string;
      lineaSistema?: string;
      alturaEdificioM?: number;
      lowE?: boolean;
      manoApertura?: string;
      manijaTipo?: string;
      umbralTransitable?: boolean;
      persianaCajon?: boolean;
    },
  ) {
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const despiece = calcularDespieceModena(dto);
    const tipoVidrio = dto.tipoVidrio ?? (dto.tipologia.endsWith('DVH') ? 'DVH' : 'SIMPLE');
    const baseCot = await this.cotizarAbertura(companyId, despiece, tipoVidrio, cfg, dto.composicionVidrio);
    const factorLinea = this.factorLinea(dto.lineaSistema);
    const costoUnitario = Math.round(baseCot.costoUnitario * factorLinea * 100) / 100;
    const precioUnitario = Math.round(baseCot.precioUnitario * factorLinea * 100) / 100;
    const areaVid = despiece.vidrios.reduce((s, v) => s + v.areaTotalM2, 0);
    const eficiencia = evaluarEficienciaTermicaAcustica({
      tipologia: dto.tipologia,
      anchoMm: dto.anchoMm,
      altoMm: dto.altoMm,
      tipoVidrio,
      composicionVidrio: dto.composicionVidrio,
      lineaSistema: dto.lineaSistema,
      lowE: dto.lowE,
      persianaCajon: dto.persianaCajon,
      osciloBatiente: dto.osciloBatiente,
      alturaEdificioM: dto.alturaEdificioM,
    });

    return {
      precioUnitario,
      costoUnitario,
      subtotal: Math.round(precioUnitario * despiece.cantidad * 100) / 100,
      pesoAluminioKg: despiece.resumenPeso.pesoAluminioPorUnidadKg,
      pesoHojaEstimadoKg: despiece.resumenPeso.pesoHojaEstimadoKg,
      areaVidrioM2: Math.round(areaVid * 100) / 100,
      factorLinea,
      validaciones: despiece.validaciones,
      eficiencia,
    };
  }

  private async calcularCompuestoInterno(
    companyId: string,
    dto: {
      disposicion?: DisposicionCompuesta;
      codigoAcople?: CodigoAcopleCompuesto;
      modulos: ModuloCompuestoInput[];
      cantidad?: number;
      tipoVidrio?: 'SIMPLE' | 'DVH' | 'TABLILLA';
      espesorVidrioMm?: number;
      composicionVidrio?: string;
      colorAluminio?: string;
      lineaSistema?: string;
      alturaEdificioM?: number;
      conPremarco?: boolean;
      conTapapremarco?: boolean;
      lowE?: boolean;
    },
  ) {
    const modulosNorm = (dto.modulos ?? []).slice(0, 3);
    if (modulosNorm.length < 2) {
      throw new BadRequestException('Un frente compuesto requiere al menos 2 módulos.');
    }
    const disposicion: DisposicionCompuesta = dto.disposicion === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL';
    const codigoAcople: CodigoAcopleCompuesto = ['6213', '6261', '6262', '6265'].includes(String(dto.codigoAcople))
      ? (dto.codigoAcople as CodigoAcopleCompuesto)
      : disposicion === 'VERTICAL'
        ? '6213'
        : '6261';
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const tipoVidrioBase = dto.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH';
    const factorLinea = this.factorLinea(dto.lineaSistema);
    const color = dto.colorAluminio || 'Blanco Pintado';
    const cantidad = Math.max(1, Number(dto.cantidad || 1));

    const geom = calcularGeometriaCompuesta(disposicion, codigoAcople, modulosNorm);
    const despieces: DespieceAberturaResult[] = [];
    const eficienciasMod: Array<{ eficiencia: ReturnType<typeof evaluarEficienciaTermicaAcustica>; areaM2: number }> = [];
    let costoModulosSum = 0;
    let precioModulosSum = 0;

    for (const m of modulosNorm) {
      const tipM = String(m.tipologia || 'VCDVH').toUpperCase() as TipologiaModena;
      const vidM = tipM === 'POR2' || tipM === 'POR1' ? 'TABLILLA' : tipoVidrioBase;
      const des = calcularDespieceModena({
        tipologia: tipM,
        anchoMm: Number(m.anchoMm || 1000),
        altoMm: Number(m.altoMm || 1000),
        cantidad: 1,
        lineaSistema: dto.lineaSistema,
        tipoVidrio: vidM,
        espesorVidrioMm: dto.espesorVidrioMm ?? (vidM === 'DVH' ? 8 : 4),
        composicionVidrio: dto.composicionVidrio,
        colorAluminio: color,
        conPremarco: Boolean(dto.conPremarco),
        conTapapremarco: Boolean(dto.conTapapremarco),
        conMosquitero: false,
        conTravesano: Boolean(m.conTravesano),
        osciloBatiente: Boolean(m.osciloBatiente),
      });
      const cotM = await this.cotizarAbertura(companyId, des, vidM, cfg, dto.composicionVidrio);
      costoModulosSum += cotM.costoUnitario * factorLinea;
      precioModulosSum += cotM.precioUnitario * factorLinea;
      despieces.push(des);

      const areaM = Math.max(0.1, (Number(m.anchoMm || 1000) * Number(m.altoMm || 1000)) / 1_000_000);
      eficienciasMod.push({
        areaM2: areaM,
        eficiencia: evaluarEficienciaTermicaAcustica({
          tipologia: tipM,
          anchoMm: Number(m.anchoMm || 1000),
          altoMm: Number(m.altoMm || 1000),
          tipoVidrio: vidM,
          composicionVidrio: dto.composicionVidrio,
          lineaSistema: dto.lineaSistema,
          lowE: dto.lowE,
          osciloBatiente: m.osciloBatiente,
          alturaEdificioM: dto.alturaEdificioM,
        }),
      });
    }

    const fallbackMults: Record<string, number> = {
      'Blanco Pintado': 1,
      'Natural Anodizado': 0.95,
      'Negro Anodizado': 1.18,
      'Negro Texturado Micro': 1.22,
      'Gris Grafito': 1.15,
      'Champagne Anodizado': 1.12,
      'Bronce Colonial': 1.15,
      'Folio Madera': 1.35,
      'Folio Madera Roble': 1.35,
    };
    const multColor = cfg.multiplicadoresColor?.[color] ?? fallbackMults[color] ?? 1;
    const costoAluAcople =
      geom.pesoTotalAcoplesKg * Number(cfg.precioKgAluminioBase) * Number(multColor);
    const costoAcopleMo = costoAluAcople * (1 + Number(cfg.porcentajeManoObra) / 100) * factorLinea;
    const precioAcople = costoAcopleMo * (1 + Number(cfg.porcentajeMargen) / 100);

    const costoUnitario = Math.round((costoModulosSum + costoAcopleMo) * 100) / 100;
    const precioUnitario = Math.round((precioModulosSum + precioAcople) * 100) / 100;
    const despieceFusionado = fusionarDespieceCompuesto(
      {
        tipologia: String(modulosNorm[0].tipologia || 'VCDVH').toUpperCase() as TipologiaModena,
        anchoTotalMm: geom.anchoTotalMm,
        altoTotalMm: geom.altoTotalMm,
        cantidad,
        colorAluminio: color,
        codigoAcople,
        cantAcoples: geom.cantAcoples,
        longitudUnionMm: geom.longitudUnionMm,
      },
      despieces,
    );
    const areaVidrioM2 = Math.round(
      despieceFusionado.vidrios.reduce((s, v) => s + v.areaTotalM2, 0) * 100,
    ) / 100;
    const eficiencia = combinarEficienciaModulos(eficienciasMod);

    return {
      geom,
      disposicion,
      codigoAcople,
      modulos: modulosNorm,
      costoUnitario,
      precioUnitario,
      subtotal: Math.round(precioUnitario * cantidad * 100) / 100,
      factorLinea,
      pesoAluminioKg: despieceFusionado.resumenPeso.pesoAluminioPorUnidadKg,
      pesoHojaEstimadoKg: despieceFusionado.resumenPeso.pesoHojaEstimadoKg,
      areaVidrioM2,
      validaciones: despieceFusionado.validaciones,
      eficiencia,
      despiece: despieceFusionado,
    };
  }

  async cotizarCompuestoParaPortal(
    companyId: string,
    dto: {
      disposicion?: DisposicionCompuesta;
      codigoAcople?: CodigoAcopleCompuesto;
      modulos: ModuloCompuestoInput[];
      cantidad?: number;
      tipoVidrio?: 'SIMPLE' | 'DVH' | 'TABLILLA';
      espesorVidrioMm?: number;
      composicionVidrio?: string;
      colorAluminio?: string;
      lineaSistema?: string;
      alturaEdificioM?: number;
      conPremarco?: boolean;
      conTapapremarco?: boolean;
      lowE?: boolean;
    },
  ) {
    const res = await this.calcularCompuestoInterno(companyId, dto);
    return {
      anchoTotalMm: res.geom.anchoTotalMm,
      altoTotalMm: res.geom.altoTotalMm,
      codigoAcople: res.codigoAcople,
      descripcionAcople: res.geom.descripcionAcople,
      cantidadAcoples: res.geom.cantAcoples,
      pesoAcopleKg: res.geom.pesoTotalAcoplesKg,
      precioUnitario: res.precioUnitario,
      costoUnitario: res.costoUnitario,
      subtotal: res.subtotal,
      pesoAluminioKg: res.pesoAluminioKg,
      pesoHojaEstimadoKg: res.pesoHojaEstimadoKg,
      areaVidrioM2: res.areaVidrioM2,
      factorLinea: res.factorLinea,
      validaciones: res.validaciones,
      eficiencia: res.eficiencia,
    };
  }

  async armarObraVirtualParaPdf(
    companyId: string,
    dto: {
      nombreObra?: string;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      packId?: PackComercialId;
      requiereRetiroUsada?: boolean;
      aberturas: any[];
    },
  ): Promise<Obra> {
    const obraVirtual = new Obra();
    obraVirtual.id = 'borrador-portal';
    obraVirtual.companyId = companyId;
    obraVirtual.codigo = `PRESUP-WEB`;
    obraVirtual.nombreObra = dto.nombreObra?.trim() || 'Proyecto de Cerramientos 3D';
    obraVirtual.clienteNombre = dto.clienteNombre?.trim() || 'Cliente Portal Web';
    obraVirtual.direccionObra = dto.direccionObra?.trim() || 'A confirmar en obra';
    obraVirtual.estado = 'PRESUPUESTO';
    obraVirtual.senaRecibida = 0;

    const aberturas: AberturaObra[] = [];
    let precioSum = 0;
    let costoSum = 0;
    let pesoSum = 0;
    let areaSum = 0;
    let unidadesTotal = 0;

    for (let idx = 0; idx < (dto.aberturas ?? []).length; idx++) {
      const a = dto.aberturas[idx];
      const cant = Math.max(1, Number(a.cantidad || 1));
      unidadesTotal += cant;
      const ab = new AberturaObra();
      ab.etiqueta = a.etiqueta || `AB-${String(idx + 1).padStart(2, '0')}`;
      ab.ubicacionObra = a.ubicacionObra || 'General';
      ab.cantidad = cant;
      ab.colorAluminio = a.colorAluminio || 'Blanco Pintado';
      ab.tipoVidrio = a.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH';
      ab.composicionVidrio = a.composicionVidrio || (ab.tipoVidrio === 'DVH' ? 'DVH 4+9+4' : 'Float 4mm');
      ab.conPremarco = Boolean(a.conPremarco);
      ab.conTapapremarco = Boolean(a.conTapapremarco);
      ab.conMosquitero = Boolean(a.conMosquitero);
      ab.conTravesano = Boolean(a.conTravesano);
      ab.osciloBatiente = Boolean(a.osciloBatiente);

      if (a.esCompuesto && Array.isArray(a.modulosCompuestos) && a.modulosCompuestos.length >= 2) {
        const compRes = await this.calcularCompuestoInterno(companyId, {
          disposicion: a.disposicionCompuesta,
          codigoAcople: a.codigoAcople,
          modulos: a.modulosCompuestos,
          cantidad: cant,
          tipoVidrio: ab.tipoVidrio,
          espesorVidrioMm: a.espesorVidrioMm,
          composicionVidrio: ab.composicionVidrio,
          colorAluminio: ab.colorAluminio,
          lineaSistema: a.lineaSistema,
          conPremarco: ab.conPremarco,
          conTapapremarco: ab.conTapapremarco,
          lowE: Boolean(a.lowE),
        });
        ab.tipologia = compRes.despiece.tipologia;
        ab.anchoMm = compRes.geom.anchoTotalMm;
        ab.altoMm = compRes.geom.altoTotalMm;
        ab.precioUnitario = compRes.precioUnitario;
        ab.costoUnitario = compRes.costoUnitario;
        ab.despieceJson = {
          ...compRes.despiece,
          personalizacion: {
            lineaSistema: a.lineaSistema || 'MODENA',
            lowE: Boolean(a.lowE),
            esCompuesto: true,
            disposicionCompuesta: compRes.disposicion,
            codigoAcople: compRes.codigoAcople,
            modulosCompuestos: compRes.modulos,
            eficiencia: compRes.eficiencia,
          },
        } as any;
        pesoSum += compRes.pesoAluminioKg * cant;
        areaSum += compRes.areaVidrioM2 * cant;
      } else {
        const payload = {
          tipologia: String(a.tipologia || 'VCDVH').toUpperCase() as TipologiaModena,
          anchoMm: Number(a.anchoMm || 1500),
          altoMm: Number(a.altoMm || 1100),
          cantidad: 1,
          tipoVidrio: ab.tipoVidrio,
          espesorVidrioMm: Number(a.espesorVidrioMm || (ab.tipoVidrio === 'SIMPLE' ? 4 : 8)),
          composicionVidrio: ab.composicionVidrio,
          colorAluminio: ab.colorAluminio,
          lineaSistema: a.lineaSistema || 'MODENA',
          conPremarco: ab.conPremarco,
          conTapapremarco: ab.conTapapremarco,
          conMosquitero: ab.conMosquitero,
          conTravesano: ab.conTravesano,
          osciloBatiente: ab.osciloBatiente,
          lowE: Boolean(a.lowE),
          manoApertura: a.manoApertura || 'BILATERAL',
          manijaTipo: a.manijaTipo || 'ESTANDAR',
          umbralTransitable: Boolean(a.umbralTransitable),
          persianaCajon: Boolean(a.persianaCajon),
        };
        const despiece = calcularDespieceModena(payload);
        const cot = await this.cotizarItemParaPortal(companyId, payload);
        ab.tipologia = payload.tipologia;
        ab.anchoMm = payload.anchoMm;
        ab.altoMm = payload.altoMm;
        ab.precioUnitario = cot.precioUnitario;
        ab.costoUnitario = cot.costoUnitario;
        ab.despieceJson = {
          ...despiece,
          personalizacion: {
            lineaSistema: payload.lineaSistema,
            lowE: payload.lowE,
            manoApertura: payload.manoApertura,
            manijaTipo: payload.manijaTipo,
            umbralTransitable: payload.umbralTransitable,
            persianaCajon: payload.persianaCajon,
            eficiencia: cot.eficiencia,
          },
        } as any;
        pesoSum += cot.pesoAluminioKg * cant;
        areaSum += cot.areaVidrioM2 * cant;
      }

      precioSum += Number(ab.precioUnitario) * cant;
      costoSum += Number(ab.costoUnitario) * cant;
      aberturas.push(ab);
    }

    const beneficios = calcularBeneficiosVolumenObra({
      unidades: unidadesTotal,
      subtotalAberturasArs: precioSum,
      packId: dto.packId || 'LLAVE_EN_MANO',
      requiereRetiroUsada: Boolean(dto.requiereRetiroUsada),
    });

    obraVirtual.aberturas = aberturas;
    obraVirtual.precioTotal = Math.round(precioSum * 100) / 100;
    obraVirtual.subtotalCosto = Math.round(costoSum * 100) / 100;
    obraVirtual.pesoTotalAluminioKg = Math.round(pesoSum * 100) / 100;
    obraVirtual.superficieTotalVidrioM2 = Math.round(areaSum * 100) / 100;
    obraVirtual.datosSolicitudJson = {
      esBorradorWeb: true,
      beneficiosComerciales: beneficios,
    };

    return obraVirtual;
  }

  async armarObraVirtualExpress(
    companyId: string,
    dto: {
      nombreObra?: string;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      datosSolicitudJson?: Record<string, any>;
      aberturas: any[];
    },
  ): Promise<Obra> {
    const obraVirtual = new Obra();
    obraVirtual.id = 'preview-express';
    obraVirtual.companyId = companyId;
    obraVirtual.codigo = 'BORRADOR';
    obraVirtual.nombreObra = dto.nombreObra?.trim() || 'Presupuesto Rápido Módena';
    obraVirtual.clienteNombre = dto.clienteNombre?.trim() || 'Cliente (Borrador sin asignar)';
    obraVirtual.direccionObra = dto.direccionObra?.trim() || 'A confirmar';
    obraVirtual.observaciones = dto.observaciones?.trim() || null;
    obraVirtual.estado = 'PRESUPUESTO';
    obraVirtual.senaRecibida = 0;

    const aberturas: AberturaObra[] = [];
    let precioSum = 0;
    let costoSum = 0;
    let pesoSum = 0;
    let areaSum = 0;

    for (let idx = 0; idx < (dto.aberturas ?? []).length; idx++) {
      const a = dto.aberturas[idx];
      const cant = Math.max(1, Number(a.cantidad || 1));
      const tip = String(a.tipologia || 'VCDVH').toUpperCase() as TipologiaModena;
      const tipoVidrio: 'SIMPLE' | 'DVH' = a.tipoVidrio === 'SIMPLE' ? 'SIMPLE' : 'DVH';
      const payload = {
        tipologia: tip,
        anchoMm: Number(a.anchoMm || 1500),
        altoMm: Number(a.altoMm || 1100),
        cantidad: 1,
        tipoVidrio,
        espesorVidrioMm: Number(a.espesorVidrioMm || (tipoVidrio === 'SIMPLE' ? 4 : 8)),
        composicionVidrio: a.composicionVidrio || (tipoVidrio === 'DVH' ? 'DVH 4+9+4' : 'Float 4mm'),
        colorAluminio: a.colorAluminio || 'Blanco Pintado',
        lineaSistema: a.lineaSistema || 'MODENA',
        conPremarco: Boolean(a.conPremarco),
        conTapapremarco: Boolean(a.conTapapremarco),
        conMosquitero: Boolean(a.conMosquitero),
        conTravesano: Boolean(a.conTravesano),
        osciloBatiente: Boolean(a.osciloBatiente),
        lowE: Boolean(a.lowE),
      };
      const despiece = calcularDespieceModena(payload);
      const cot = await this.cotizarItemParaPortal(companyId, payload);

      const ab = new AberturaObra();
      ab.etiqueta = a.etiqueta || `V-${String(idx + 1).padStart(2, '0')}`;
      ab.ubicacionObra = a.ubicacionObra || 'General';
      ab.tipologia = tip;
      ab.anchoMm = payload.anchoMm;
      ab.altoMm = payload.altoMm;
      ab.cantidad = cant;
      ab.colorAluminio = payload.colorAluminio;
      ab.tipoVidrio = tipoVidrio;
      ab.composicionVidrio = payload.composicionVidrio;
      ab.conPremarco = payload.conPremarco;
      ab.conTapapremarco = payload.conTapapremarco;
      ab.conMosquitero = payload.conMosquitero;
      ab.conTravesano = payload.conTravesano;
      ab.osciloBatiente = payload.osciloBatiente;
      ab.precioUnitario = cot.precioUnitario;
      ab.costoUnitario = cot.costoUnitario;
      ab.despieceJson = {
        ...despiece,
        personalizacion: {
          lineaSistema: payload.lineaSistema,
          lowE: payload.lowE,
          eficiencia: cot.eficiencia,
        },
      } as any;

      precioSum += Number(ab.precioUnitario) * cant;
      costoSum += Number(ab.costoUnitario) * cant;
      pesoSum += cot.pesoAluminioKg * cant;
      areaSum += cot.areaVidrioM2 * cant;
      aberturas.push(ab);
    }

    const ds = dto.datosSolicitudJson && typeof dto.datosSolicitudJson === 'object' ? { ...dto.datosSolicitudJson } : {};
    const calc = calcularTotalComercialObra(precioSum, ds.condicionesPresupuesto);
    ds.condicionesPresupuesto = {
      ...(ds.condicionesPresupuesto || {}),
      subtotalAberturasArs: calc.subtotalAberturas,
    };

    obraVirtual.aberturas = aberturas;
    obraVirtual.precioTotal = calc.totalFinal;
    obraVirtual.subtotalCosto = Math.round(costoSum * 100) / 100;
    obraVirtual.pesoTotalAluminioKg = Math.round(pesoSum * 100) / 100;
    obraVirtual.superficieTotalVidrioM2 = Math.round(areaSum * 100) / 100;
    obraVirtual.datosSolicitudJson = ds;

    return obraVirtual;
  }

  async previewWhatsappExpress(
    companyId: string,
    dto: {
      nombreObra?: string;
      clienteNombre?: string;
      telefono?: string;
      condicionesPresupuesto?: any;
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
      precioTotal?: number;
    },
  ) {
    const empresa = await this.companiesService.obtenerPorId(companyId);
    const aberturas = dto.aberturas || [];
    const subtotal = aberturas.reduce(
      (s, a) => s + Number(a.precioUnitario || 0) * Math.max(1, Number(a.cantidad || 1)),
      0,
    );
    const calc = calcularTotalComercialObra(subtotal, dto.condicionesPresupuesto);
    const total = Number(dto.precioTotal || calc.totalFinal);
    const mensajeWhatsapp = armarMensajeWhatsappPresupuesto({
      codigo: 'BORRADOR',
      nombreObra: dto.nombreObra || 'Presupuesto Módena',
      clienteNombre: dto.clienteNombre,
      aberturas,
      precioTotal: total,
      validezDias: dto.condicionesPresupuesto?.validezDias || 15,
      plazoEntregaDias: dto.condicionesPresupuesto?.plazoEntregaDias || 20,
      condicionPago: dto.condicionesPresupuesto?.condicionPago,
      linkPortal: process.env.PORTAL_URL || 'http://localhost:3301',
      nombreEmpresa: empresa?.name || 'Carpintería de Aluminio Módena',
    });
    return {
      mensajeWhatsapp,
      ...armarWhatsappUrlPresupuesto(dto.telefono, mensajeWhatsapp),
    };
  }

  private async recalcularTotalesObra(companyId: string, obraId: string) {
    const obra = await this.obraRepo.findOne({ where: { id: obraId, companyId }, relations: ['aberturas'] });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    let subtotalCosto = 0;
    let subtotalAberturas = 0;
    let pesoTotalAluminioKg = 0;
    let superficieTotalVidrioM2 = 0;

    for (const ab of obra.aberturas ?? []) {
      const qty = Math.max(1, ab.cantidad);
      subtotalCosto += Number(ab.costoUnitario) * qty;
      subtotalAberturas += Number(ab.precioUnitario) * qty;
      pesoTotalAluminioKg += (ab.despieceJson?.resumenPeso?.pesoAluminioPorUnidadKg ?? 0) * qty;
      superficieTotalVidrioM2 +=
        (ab.despieceJson?.vidrios ?? []).reduce((s, v) => s + v.areaTotalM2, 0) * qty;
    }

    const cond = (obra.datosSolicitudJson as any)?.condicionesPresupuesto;
    if (cond && typeof cond === 'object') {
      const calc = calcularTotalComercialObra(subtotalAberturas, cond);
      obra.datosSolicitudJson = {
        ...(obra.datosSolicitudJson || {}),
        condicionesPresupuesto: {
          ...cond,
          subtotalAberturasArs: calc.subtotalAberturas,
        },
      };
      obra.precioTotal = calc.totalFinal;
    } else {
      obra.precioTotal = Math.round(subtotalAberturas * 100) / 100;
    }

    obra.subtotalCosto = Math.round(subtotalCosto * 100) / 100;
    obra.pesoTotalAluminioKg = Math.round(pesoTotalAluminioKg * 100) / 100;
    obra.superficieTotalVidrioM2 = Math.round(superficieTotalVidrioM2 * 100) / 100;
    return this.obraRepo.save(obra);
  }

  listarObras(companyId: string) {
    return this.obraRepo.find({
      where: { companyId },
      relations: ['aberturas'],
      order: { createdAt: 'DESC' },
    });
  }

  async obtenerObra(companyId: string, id: string) {
    const obra = await this.obraRepo.findOne({ where: { id, companyId }, relations: ['aberturas'] });
    if (!obra) throw new NotFoundException('Obra no encontrada');
    return obra;
  }

  async crearObra(
    companyId: string,
    dto: {
      nombreObra: string;
      customerId?: string;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      fotosObraJson?: Array<{ url: string; nombre?: string; detalle?: string }>;
      datosSolicitudJson?: Record<string, any>;
      aberturas?: Array<
        CalculoAberturaInput & {
          etiqueta?: string;
          ubicacionObra?: string;
          composicionVidrio?: string;
          lineaSistema?: string;
          alturaEdificioM?: number;
          lowE?: boolean;
          manoApertura?: string;
          manijaTipo?: string;
          umbralTransitable?: boolean;
          persianaCajon?: boolean;
          esCompuesto?: boolean;
          disposicionCompuesta?: DisposicionCompuesta;
          codigoAcople?: CodigoAcopleCompuesto;
          modulosCompuestos?: ModuloCompuestoInput[];
        }
      >;
    },
  ) {
    const count = await this.obraRepo.count({ where: { companyId } });
    const codigo = `OBR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
    const tokenPublico = randomBytes(16).toString('hex');
    let datosMerge = dto.datosSolicitudJson ? { ...dto.datosSolicitudJson } : undefined;
    let clienteNombre = dto.clienteNombre ?? null;
    let direccionObra = dto.direccionObra ?? null;
    if (dto.customerId) {
      const cli = await this.customerRepo.findOne({ where: { id: dto.customerId, companyId } });
      if (cli) {
        if (!clienteNombre) clienteNombre = [cli.nombre, cli.apellido].filter(Boolean).join(' ').trim();
        if (!direccionObra && cli.direccion_principal) direccionObra = cli.direccion_principal;
        datosMerge = {
          ...(datosMerge || {}),
          telefono: datosMerge?.telefono || cli.telefono || undefined,
          email: datosMerge?.email || cli.email || undefined,
          documento: datosMerge?.documento || cli.documento || undefined,
          condicionIva: datosMerge?.condicionIva || cli.condicion_iva || undefined,
        };
      }
    }

    const obra = this.obraRepo.create({
      companyId,
      codigo,
      nombreObra: dto.nombreObra,
      customerId: dto.customerId ?? null,
      clienteNombre,
      direccionObra,
      observaciones: dto.observaciones ?? null,
      fotosObraJson: Array.isArray(dto.fotosObraJson) && dto.fotosObraJson.length ? dto.fotosObraJson : null,
      datosSolicitudJson: datosMerge ?? null,
      tokenPublico,
      estado: 'PRESUPUESTO',
    });
    const guardada = await this.obraRepo.save(obra);

    if (dto.aberturas?.length) {
      for (let i = 0; i < dto.aberturas.length; i++) {
        const ab = dto.aberturas[i];
        await this.agregarAbertura(companyId, guardada.id, {
          ...ab,
          etiqueta: ab.etiqueta ?? `A-${String(i + 1).padStart(2, '0')}`,
        });
      }
    } else if (datosMerge?.condicionesPresupuesto) {
      await this.recalcularTotalesObra(companyId, guardada.id);
    }

    return this.obtenerObra(companyId, guardada.id);
  }

  async agregarAbertura(
    companyId: string,
    obraId: string,
    dto: CalculoAberturaInput & {
      etiqueta?: string;
      ubicacionObra?: string;
      composicionVidrio?: string;
      lineaSistema?: string;
      alturaEdificioM?: number;
      lowE?: boolean;
      manoApertura?: string;
      manijaTipo?: string;
      umbralTransitable?: boolean;
      persianaCajon?: boolean;
      esCompuesto?: boolean;
      disposicionCompuesta?: DisposicionCompuesta;
      codigoAcople?: CodigoAcopleCompuesto;
      modulosCompuestos?: ModuloCompuestoInput[];
    },
  ) {
    const obra = await this.obtenerObra(companyId, obraId);
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const tipoVidrio = dto.tipoVidrio ?? (dto.tipologia.endsWith('DVH') ? 'DVH' : 'SIMPLE');

    let tipologiaFinal: TipologiaModena = dto.tipologia;
    let anchoFinal = dto.anchoMm;
    let altoFinal = dto.altoMm;
    let despieceFinal: DespieceAberturaResult;
    let costoUnitario: number;
    let precioUnitario: number;
    let metaCompuesto: Record<string, any> = {};
    let eficiencia: ReturnType<typeof evaluarEficienciaTermicaAcustica>;

    if (dto.esCompuesto && Array.isArray(dto.modulosCompuestos) && dto.modulosCompuestos.length >= 2) {
      const compRes = await this.calcularCompuestoInterno(companyId, {
        disposicion: dto.disposicionCompuesta,
        codigoAcople: dto.codigoAcople,
        modulos: dto.modulosCompuestos,
        cantidad: dto.cantidad ?? 1,
        tipoVidrio,
        espesorVidrioMm: dto.espesorVidrioMm,
        composicionVidrio: dto.composicionVidrio,
        colorAluminio: dto.colorAluminio,
        lineaSistema: dto.lineaSistema,
        alturaEdificioM: dto.alturaEdificioM,
        conPremarco: dto.conPremarco,
        conTapapremarco: dto.conTapapremarco,
        lowE: dto.lowE,
      });
      tipologiaFinal = compRes.despiece.tipologia;
      anchoFinal = compRes.geom.anchoTotalMm;
      altoFinal = compRes.geom.altoTotalMm;
      despieceFinal = compRes.despiece;
      costoUnitario = compRes.costoUnitario;
      precioUnitario = compRes.precioUnitario;
      eficiencia = compRes.eficiencia;
      metaCompuesto = {
        esCompuesto: true,
        disposicionCompuesta: compRes.disposicion,
        codigoAcople: compRes.codigoAcople,
        modulosCompuestos: compRes.modulos,
      };
    } else {
      const despiece = calcularDespieceModena(dto);
      const baseCot = await this.cotizarAbertura(companyId, despiece, tipoVidrio, cfg, dto.composicionVidrio);
      const lineaNorm = normalizarLineaSistema(dto.lineaSistema);
      const factorLinea = this.factorLinea(lineaNorm);
      despieceFinal = despiece;
      costoUnitario = Math.round(baseCot.costoUnitario * factorLinea * 100) / 100;
      precioUnitario = Math.round(baseCot.precioUnitario * factorLinea * 100) / 100;
      eficiencia = evaluarEficienciaTermicaAcustica({
        tipologia: dto.tipologia,
        anchoMm: dto.anchoMm,
        altoMm: dto.altoMm,
        tipoVidrio,
        composicionVidrio: dto.composicionVidrio,
        lineaSistema: lineaNorm,
        lowE: dto.lowE,
        persianaCajon: dto.persianaCajon,
        osciloBatiente: dto.osciloBatiente,
        alturaEdificioM: dto.alturaEdificioM,
      });
    }

    const lineaGuardada = normalizarLineaSistema(dto.lineaSistema);
    const despieceConMeta: any = {
      ...despieceFinal,
      personalizacion: {
        lineaSistema: lineaGuardada,
        extrusora: CATALOGO_LINEAS_EXTRUSORAS[lineaGuardada].extrusora,
        alturaEdificioM: dto.alturaEdificioM ?? 6,
        lowE: Boolean(dto.lowE),
        manoApertura: dto.manoApertura || 'BILATERAL',
        manijaTipo: dto.manijaTipo || 'ESTANDAR',
        umbralTransitable: Boolean(dto.umbralTransitable),
        persianaCajon: Boolean(dto.persianaCajon),
        eficiencia,
        ...metaCompuesto,
      },
    };

    const etiqueta = dto.etiqueta ?? `A-${String((obra.aberturas?.length ?? 0) + 1).padStart(2, '0')}`;
    const abertura = this.aberturaRepo.create({
      companyId,
      obraId: obra.id,
      etiqueta,
      ubicacionObra: dto.ubicacionObra ?? null,
      tipologia: tipologiaFinal,
      anchoMm: anchoFinal,
      altoMm: altoFinal,
      cantidad: dto.cantidad ?? 1,
      tipoVidrio,
      espesorVidrioMm: dto.espesorVidrioMm ?? (tipoVidrio === 'DVH' ? 8 : 4),
      composicionVidrio: dto.composicionVidrio ?? (tipoVidrio === 'DVH' ? 'DVH 4+9+4' : 'Float 4mm'),
      colorAluminio: dto.colorAluminio ?? 'Blanco Pintado',
      conPremarco: Boolean(dto.conPremarco),
      conTapapremarco: Boolean(dto.conTapapremarco),
      conMosquitero: Boolean(dto.conMosquitero),
      conTravesano: Boolean(dto.conTravesano),
      osciloBatiente: Boolean(dto.osciloBatiente),
      presionVientoKgM2: dto.presionVientoKgM2 ?? 80,
      despieceJson: despieceConMeta,
      costoUnitario,
      precioUnitario,
    });
    await this.aberturaRepo.save(abertura);
    return this.recalcularTotalesObra(companyId, obra.id);
  }

  async actualizarAbertura(
    companyId: string,
    aberturaId: string,
    dto: CalculoAberturaInput & {
      etiqueta?: string;
      ubicacionObra?: string;
      composicionVidrio?: string;
      lineaSistema?: string;
      alturaEdificioM?: number;
      lowE?: boolean;
      manoApertura?: string;
      manijaTipo?: string;
      umbralTransitable?: boolean;
      persianaCajon?: boolean;
    },
  ) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada');
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);

    const linea = normalizarLineaSistema(dto.lineaSistema || (ab.despieceJson as any)?.personalizacion?.lineaSistema);
    const payloadCalc = {
      tipologia: dto.tipologia || ab.tipologia,
      anchoMm: Number(dto.anchoMm ?? ab.anchoMm),
      altoMm: Number(dto.altoMm ?? ab.altoMm),
      cantidad: Number(dto.cantidad ?? ab.cantidad ?? 1),
      lineaSistema: linea,
      tipoVidrio: dto.tipoVidrio ?? ab.tipoVidrio ?? 'DVH',
      espesorVidrioMm: Number(dto.espesorVidrioMm ?? ab.espesorVidrioMm ?? 8),
      colorAluminio: dto.colorAluminio ?? ab.colorAluminio ?? 'Blanco Pintado',
      conPremarco: dto.conPremarco !== undefined ? Boolean(dto.conPremarco) : Boolean(ab.conPremarco),
      conTapapremarco: dto.conTapapremarco !== undefined ? Boolean(dto.conTapapremarco) : Boolean(ab.conTapapremarco),
      conMosquitero: dto.conMosquitero !== undefined ? Boolean(dto.conMosquitero) : Boolean(ab.conMosquitero),
      conTravesano: dto.conTravesano !== undefined ? Boolean(dto.conTravesano) : Boolean(ab.conTravesano),
      osciloBatiente: dto.osciloBatiente !== undefined ? Boolean(dto.osciloBatiente) : Boolean(ab.osciloBatiente),
      presionVientoKgM2: Number(dto.presionVientoKgM2 ?? ab.presionVientoKgM2 ?? 80),
    };

    const despiece = calcularDespieceModena(payloadCalc);
    const baseCot = await this.cotizarAbertura(companyId, despiece, payloadCalc.tipoVidrio, cfg, dto.composicionVidrio ?? ab.composicionVidrio);
    const factorLinea = this.factorLinea(linea);

    ab.etiqueta = dto.etiqueta ?? ab.etiqueta;
    ab.ubicacionObra = dto.ubicacionObra !== undefined ? dto.ubicacionObra : ab.ubicacionObra;
    ab.tipologia = payloadCalc.tipologia;
    ab.anchoMm = payloadCalc.anchoMm;
    ab.altoMm = payloadCalc.altoMm;
    ab.cantidad = payloadCalc.cantidad;
    ab.tipoVidrio = payloadCalc.tipoVidrio;
    ab.espesorVidrioMm = payloadCalc.espesorVidrioMm;
    ab.composicionVidrio = dto.composicionVidrio ?? ab.composicionVidrio;
    ab.colorAluminio = payloadCalc.colorAluminio;
    ab.conPremarco = payloadCalc.conPremarco;
    ab.conTapapremarco = payloadCalc.conTapapremarco;
    ab.conMosquitero = payloadCalc.conMosquitero;
    ab.conTravesano = payloadCalc.conTravesano;
    ab.osciloBatiente = payloadCalc.osciloBatiente;
    ab.presionVientoKgM2 = payloadCalc.presionVientoKgM2;
    ab.costoUnitario = Math.round(baseCot.costoUnitario * factorLinea * 100) / 100;
    ab.precioUnitario = Math.round(baseCot.precioUnitario * factorLinea * 100) / 100;
    ab.despieceJson = {
      ...despiece,
      mes: (ab.despieceJson as any)?.mes,
      calidad: (ab.despieceJson as any)?.calidad,
      personalizacion: {
        lineaSistema: linea,
        extrusora: CATALOGO_LINEAS_EXTRUSORAS[linea].extrusora,
        alturaEdificioM: dto.alturaEdificioM ?? 6,
        lowE: Boolean(dto.lowE),
        manoApertura: dto.manoApertura || 'BILATERAL',
        manijaTipo: dto.manijaTipo || 'ESTANDAR',
        umbralTransitable: Boolean(dto.umbralTransitable),
        persianaCajon: Boolean(dto.persianaCajon),
      },
    } as any;

    await this.aberturaRepo.save(ab);
    return this.recalcularTotalesObra(companyId, ab.obraId);
  }

  async duplicarAbertura(companyId: string, aberturaId: string) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada');
    const obra = await this.obtenerObra(companyId, ab.obraId);
    const idx = (obra.aberturas?.length ?? 0) + 1;
    const copia = this.aberturaRepo.create({
      companyId,
      obraId: ab.obraId,
      etiqueta: `${ab.etiqueta}-C${idx}`,
      ubicacionObra: ab.ubicacionObra,
      tipologia: ab.tipologia,
      anchoMm: ab.anchoMm,
      altoMm: ab.altoMm,
      cantidad: ab.cantidad,
      tipoVidrio: ab.tipoVidrio,
      espesorVidrioMm: ab.espesorVidrioMm,
      composicionVidrio: ab.composicionVidrio,
      colorAluminio: ab.colorAluminio,
      conPremarco: ab.conPremarco,
      conTapapremarco: ab.conTapapremarco,
      conMosquitero: ab.conMosquitero,
      conTravesano: ab.conTravesano,
      osciloBatiente: ab.osciloBatiente,
      presionVientoKgM2: ab.presionVientoKgM2,
      despieceJson: ab.despieceJson,
      costoUnitario: ab.costoUnitario,
      precioUnitario: ab.precioUnitario,
      estadoFabricacion: 'PENDIENTE',
    });
    await this.aberturaRepo.save(copia);
    return this.recalcularTotalesObra(companyId, ab.obraId);
  }

  async eliminarAbertura(companyId: string, aberturaId: string) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada');
    const obraId = ab.obraId;
    await this.aberturaRepo.remove(ab);
    return this.recalcularTotalesObra(companyId, obraId);
  }

  async actualizarDatosObra(
    companyId: string,
    obraId: string,
    dto: {
      nombreObra?: string;
      customerId?: string | null;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      datosSolicitudJson?: Record<string, any>;
    },
  ) {
    const obra = await this.obtenerObra(companyId, obraId);
    if (dto.nombreObra !== undefined) obra.nombreObra = dto.nombreObra;
    if (dto.customerId !== undefined) obra.customerId = dto.customerId;
    if (dto.clienteNombre !== undefined) obra.clienteNombre = dto.clienteNombre;
    if (dto.direccionObra !== undefined) obra.direccionObra = dto.direccionObra;
    if (dto.observaciones !== undefined) obra.observaciones = dto.observaciones;
    if (dto.datosSolicitudJson && typeof dto.datosSolicitudJson === 'object') {
      const prev = (obra.datosSolicitudJson || {}) as Record<string, any>;
      obra.datosSolicitudJson = {
        ...prev,
        ...dto.datosSolicitudJson,
        ...(dto.datosSolicitudJson.condicionesPresupuesto
          ? {
              condicionesPresupuesto: {
                ...(prev.condicionesPresupuesto || {}),
                ...dto.datosSolicitudJson.condicionesPresupuesto,
              },
            }
          : {}),
      };
    }
    await this.obraRepo.save(obra);
    if (dto.datosSolicitudJson?.condicionesPresupuesto) {
      await this.recalcularTotalesObra(companyId, obra.id);
    }
    return this.obtenerObra(companyId, obraId);
  }

  async actualizarPresupuestoExpress(
    companyId: string,
    obraId: string,
    dto: {
      nombreObra?: string;
      customerId?: string | null;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      datosSolicitudJson?: Record<string, any>;
      aberturas?: Array<
        CalculoAberturaInput & {
          etiqueta?: string;
          ubicacionObra?: string;
          composicionVidrio?: string;
          lineaSistema?: string;
          alturaEdificioM?: number;
          lowE?: boolean;
          manoApertura?: string;
          manijaTipo?: string;
          umbralTransitable?: boolean;
          persianaCajon?: boolean;
          esCompuesto?: boolean;
          disposicionCompuesta?: DisposicionCompuesta;
          codigoAcople?: CodigoAcopleCompuesto;
          modulosCompuestos?: ModuloCompuestoInput[];
        }
      >;
    },
  ) {
    const obra = await this.obtenerObra(companyId, obraId);
    if (obra.estado !== 'PRESUPUESTO' && Array.isArray(dto.aberturas)) {
      throw new BadRequestException(
        `La obra ${obra.codigo} está en estado ${obra.estado}. Clonalá a un nuevo presupuesto para modificar ítems masivamente.`,
      );
    }

    await this.actualizarDatosObra(companyId, obraId, {
      nombreObra: dto.nombreObra,
      customerId: dto.customerId,
      clienteNombre: dto.clienteNombre,
      direccionObra: dto.direccionObra,
      observaciones: dto.observaciones,
      datosSolicitudJson: dto.datosSolicitudJson,
    });

    if (Array.isArray(dto.aberturas)) {
      await this.aberturaRepo.delete({ obraId, companyId });
      for (let i = 0; i < dto.aberturas.length; i++) {
        const ab = dto.aberturas[i];
        await this.agregarAbertura(companyId, obraId, {
          ...ab,
          etiqueta: ab.etiqueta || `A-${String(i + 1).padStart(2, '0')}`,
        });
      }
      await this.recalcularTotalesObra(companyId, obraId);
    }

    return this.obtenerObra(companyId, obraId);
  }

  async clonarObra(
    companyId: string,
    obraId: string,
    overrides?: {
      nombreObra?: string;
      customerId?: string;
      clienteNombre?: string;
      direccionObra?: string;
      colorAluminio?: string;
    },
  ) {
    const origen = await this.obtenerObra(companyId, obraId);
    const prevDs = (origen.datosSolicitudJson || {}) as Record<string, any>;
    const cleanDs = { ...prevDs };
    delete cleanDs.esBorradorWeb;
    delete cleanDs.aprobadoOnlineEn;
    delete cleanDs.beneficiosComerciales;

    const aberturas = (origen.aberturas || []).map((ab) => {
      const pers: any = (ab.despieceJson as any)?.personalizacion || {};
      return {
        etiqueta: ab.etiqueta,
        ubicacionObra: ab.ubicacionObra || 'General',
        tipologia: ab.tipologia,
        anchoMm: ab.anchoMm,
        altoMm: ab.altoMm,
        cantidad: ab.cantidad,
        colorAluminio: overrides?.colorAluminio || ab.colorAluminio,
        tipoVidrio: ab.tipoVidrio,
        espesorVidrioMm: ab.espesorVidrioMm,
        composicionVidrio: ab.composicionVidrio,
        presionVientoKgM2: ab.presionVientoKgM2,
        conPremarco: ab.conPremarco,
        conTapapremarco: ab.conTapapremarco,
        conMosquitero: ab.conMosquitero,
        conTravesano: ab.conTravesano,
        osciloBatiente: ab.osciloBatiente,
        lineaSistema: pers.lineaSistema,
        alturaEdificioM: pers.alturaEdificioM,
        lowE: Boolean(pers.lowE),
        manoApertura: pers.manoApertura,
        manijaTipo: pers.manijaTipo,
        umbralTransitable: Boolean(pers.umbralTransitable),
        persianaCajon: Boolean(pers.persianaCajon),
        esCompuesto: Boolean(pers.esCompuesto),
        disposicionCompuesta: pers.disposicionCompuesta,
        codigoAcople: pers.codigoAcople,
        modulosCompuestos: Array.isArray(pers.modulosCompuestos) ? pers.modulosCompuestos : undefined,
      };
    });

    return this.crearObra(companyId, {
      nombreObra: overrides?.nombreObra || `${origen.nombreObra} (Copia)`,
      customerId: overrides?.customerId ?? origen.customerId ?? undefined,
      clienteNombre: overrides?.clienteNombre ?? origen.clienteNombre ?? undefined,
      direccionObra: overrides?.direccionObra ?? origen.direccionObra ?? undefined,
      observaciones: origen.observaciones ?? undefined,
      datosSolicitudJson: Object.keys(cleanDs).length ? cleanDs : undefined,
      aberturas,
    });
  }

  async recalcularPreciosObra(companyId: string, obraId: string) {
    const obra = await this.obtenerObra(companyId, obraId);
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    for (const ab of obra.aberturas ?? []) {
      const prevMeta: any = ab.despieceJson || {};
      const linea = normalizarLineaSistema(prevMeta?.personalizacion?.lineaSistema || prevMeta?.lineaSistema);
      const factor = this.factorLinea(linea);
      const despiece = calcularDespieceModena({
        tipologia: ab.tipologia,
        anchoMm: ab.anchoMm,
        altoMm: ab.altoMm,
        cantidad: ab.cantidad,
        lineaSistema: linea,
        tipoVidrio: ab.tipoVidrio,
        espesorVidrioMm: ab.espesorVidrioMm,
        composicionVidrio: ab.composicionVidrio,
        colorAluminio: ab.colorAluminio,
        conPremarco: ab.conPremarco,
        conTapapremarco: ab.conTapapremarco,
        conMosquitero: ab.conMosquitero,
        conTravesano: ab.conTravesano,
        osciloBatiente: ab.osciloBatiente,
        presionVientoKgM2: ab.presionVientoKgM2,
      });
      const baseCot = await this.cotizarAbertura(companyId, despiece, ab.tipoVidrio, cfg, ab.composicionVidrio);
      ab.despieceJson = {
        ...despiece,
        ...(prevMeta?.mes ? { mes: prevMeta.mes } : {}),
        ...(prevMeta?.calidad ? { calidad: prevMeta.calidad } : {}),
        personalizacion: {
          ...(prevMeta?.personalizacion || {}),
          lineaSistema: linea,
          extrusora: CATALOGO_LINEAS_EXTRUSORAS[linea].extrusora,
        },
      } as any;
      ab.costoUnitario = Math.round(baseCot.costoUnitario * factor * 100) / 100;
      ab.precioUnitario = Math.round(baseCot.precioUnitario * factor * 100) / 100;
      await this.aberturaRepo.save(ab);
    }
    return this.recalcularTotalesObra(companyId, obra.id);
  }

  async conversionMasivaObra(
    companyId: string,
    obraId: string,
    dto: {
      lineaSistema?: string;
      colorAluminio?: string;
      tipoVidrio?: 'SIMPLE' | 'DVH';
      composicionVidrio?: string;
      conPremarco?: boolean;
    },
  ) {
    const obra = await this.obtenerObra(companyId, obraId);
    const nuevaLinea = dto.lineaSistema ? normalizarLineaSistema(dto.lineaSistema) : null;
    for (const ab of obra.aberturas ?? []) {
      const prevMeta: any = ab.despieceJson ? { ...ab.despieceJson } : {};
      if (nuevaLinea) {
        const spec = CATALOGO_LINEAS_EXTRUSORAS[nuevaLinea];
        prevMeta.personalizacion = {
          ...(prevMeta.personalizacion || {}),
          lineaSistema: nuevaLinea,
          extrusora: spec.extrusora,
        };
        if (!spec.admiteDvh && ab.tipoVidrio === 'DVH') {
          ab.tipoVidrio = 'SIMPLE';
          ab.espesorVidrioMm = 4;
          ab.composicionVidrio = 'Float 4mm';
        }
        if (!spec.admiteOscilo && ab.osciloBatiente) {
          ab.osciloBatiente = false;
        }
        ab.despieceJson = prevMeta;
      }
      if (dto.colorAluminio) ab.colorAluminio = dto.colorAluminio;
      if (dto.tipoVidrio) {
        const lineaAct = nuevaLinea || normalizarLineaSistema(prevMeta?.personalizacion?.lineaSistema);
        const bloqued = ab.tipologia === 'POR2' || !CATALOGO_LINEAS_EXTRUSORAS[lineaAct].admiteDvh;
        ab.tipoVidrio = bloqued ? 'SIMPLE' : dto.tipoVidrio;
        ab.espesorVidrioMm = ab.tipoVidrio === 'DVH' ? 8 : 4;
        ab.composicionVidrio =
          dto.composicionVidrio || (ab.tipoVidrio === 'DVH' ? 'DVH 4+9+4' : 'Float 4mm');
      }
      if (dto.conPremarco !== undefined) ab.conPremarco = Boolean(dto.conPremarco);
      await this.aberturaRepo.save(ab);
    }
    return this.recalcularPreciosObra(companyId, obra.id);
  }

  private recolectarCortesObra(obra: Obra): CorteRequeridoInput[] {
    const cortes: CorteRequeridoInput[] = [];
    for (const ab of obra.aberturas ?? []) {
      const qtyAb = Math.max(1, ab.cantidad);
      const linea = (ab.despieceJson as any)?.personalizacion?.lineaSistema || (ab.despieceJson as any)?.lineaSistema;
      for (const p of ab.despieceJson?.perfiles ?? []) {
        const info = buscarPerfilCatalogo(p.codigo, linea);
        cortes.push({
          etiquetaAbertura: `${ab.etiqueta} (${ab.tipologia})`,
          codigoPerfil: p.codigo,
          descripcionPerfil: p.descripcion,
          colorAluminio: ab.colorAluminio,
          largoBarraMm: info?.largoBarraMm ?? (ab.despieceJson as any)?.largoBarraMm,
          posicion: p.posicion,
          medidaMm: p.medidaMm,
          corte: p.corte,
          cantidad: p.cantidad * qtyAb,
        });
      }
    }
    return cortes;
  }

  private consolidarPedidoVidrio(obra: Obra) {
    const items: Array<{
      etiqueta: string;
      ubicacion: string;
      composicion: string;
      anchoMm: number;
      altoMm: number;
      cantidad: number;
      areaTotalM2: number;
    }> = [];
    for (const ab of obra.aberturas ?? []) {
      const qtyAb = Math.max(1, ab.cantidad);
      for (const v of ab.despieceJson?.vidrios ?? []) {
        items.push({
          etiqueta: ab.etiqueta,
          ubicacion: ab.ubicacionObra ?? '-',
          composicion: v.composicion,
          anchoMm: v.anchoMm,
          altoMm: v.altoMm,
          cantidad: v.cantidad * qtyAb,
          areaTotalM2: Math.round(v.areaTotalM2 * qtyAb * 100) / 100,
        });
      }
    }
    return items;
  }

  async optimizarObra(companyId: string, obraId: string, opciones: OpcionesOptimizacion = {}) {
    const obra = await this.obtenerObra(companyId, obraId);
    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const cortes = this.recolectarCortesObra(obra);
    if (!cortes.length) throw new BadRequestException('La obra no tiene aberturas para optimizar.');

    const opt = await this.optimizadorService.simularConRetazosPanol(
      companyId,
      cortes,
      {
        largoBarraMm: cfg.largoBarraDefaultMm,
        kerfMm: cfg.kerfDiscoMm,
        precioKgAluminioBase: Number(cfg.precioKgAluminioBase || 11500),
        compararEstrategias: true,
        ...opciones,
      },
      true,
    );
    obra.resumenOptimizacionJson = opt as any;
    await this.obraRepo.save(obra);
    return opt;
  }

  /**
   * Automatización central:
   * 1) Optimiza barras contra retazos reales del pañol.
   * 2) Consume retazos utilizados y descuenta barras nuevas del pañol.
   * 3) Registra en el pañol los nuevos retazos útiles generados (>= 400 mm).
   * 4) Genera Pedido a Vidriería y Orden de Corte.
   * 5) Emite evento WebSocket a ERP/Taller.
   */
  async aprobarObra(companyId: string, obraId: string, senaRecibida = 0) {
    const obra = await this.obtenerObra(companyId, obraId);
    if (!obra.aberturas?.length) throw new BadRequestException('No se puede aprobar una obra sin aberturas.');

    const cfg = await this.obtenerOCrearConfigPrecios(companyId);
    const cortes = this.recolectarCortesObra(obra);
    const opt = await this.optimizadorService.simularConRetazosPanol(
      companyId,
      cortes,
      {
        largoBarraMm: cfg.largoBarraDefaultMm,
        kerfMm: cfg.kerfDiscoMm,
        precioKgAluminioBase: Number(cfg.precioKgAluminioBase || 11500),
        compararEstrategias: true,
      },
      true,
    );

    if (obra.estado === 'PRESUPUESTO') {
      // Consumir retazos reutilizados
      await this.panolService.marcarRetazosConsumidos(companyId, opt.retazosConsumidosIds, obra.id);

      // Descontar barras nuevas del pañol por perfil/color
      for (const g of opt.grupos) {
        if (g.barrasNuevas > 0) {
          await this.panolService.ajustarBarra(companyId, {
            codigoPerfil: g.codigoPerfil,
            colorAluminio: g.colorAluminio,
            deltaBarras: -g.barrasNuevas,
          });
        }
      }

      // Guardar retazos útiles nuevos
      for (const ret of opt.retazosNuevosParaGuardar) {
        await this.panolService.registrarRetazo(companyId, {
          codigoPerfil: ret.codigoPerfil,
          colorAluminio: ret.colorAluminio,
          largoMm: ret.largoMm,
          obraOrigenId: obra.id,
        });
      }
    }

    obra.estado = 'APROBADA';
    obra.aprobadaEl = new Date();
    obra.senaRecibida = Math.max(Number(obra.senaRecibida), Number(senaRecibida));
    obra.resumenOptimizacionJson = opt as any;
    obra.pedidoVidrioJson = this.consolidarPedidoVidrio(obra);
    obra.ordenCorteGenerada = true;
    obra.pedidoVidrioGenerado = true;

    const guardada = await this.obraRepo.save(obra);
    try {
      this.eventsGateway.emitToCompany(companyId, 'obra:aprobada', {
        type: 'obra:aprobada',
        message: `Obra ${guardada.codigo} aprobada y enviada a corte`,
        data: {
          obraId: guardada.id,
          codigo: guardada.codigo,
          nombreObra: guardada.nombreObra,
        },
      });
    } catch {}
    return guardada;
  }

  async cambiarEstadoAbertura(companyId: string, aberturaId: string, estado: EstadoFabricacionAbertura) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada');
    ab.estadoFabricacion = estado;
    await this.aberturaRepo.save(ab);
    await this.sincronizarEstadoObra(companyId, ab.obraId);
    return ab;
  }

  async registrarPagoObra(companyId: string, obraId: string, monto: number) {
    const obra = await this.obtenerObra(companyId, obraId);
    obra.senaRecibida = Math.round((Number(obra.senaRecibida || 0) + Number(monto || 0)) * 100) / 100;
    return this.obraRepo.save(obra);
  }

  async obtenerDatosEnvio(companyId: string, obraId: string) {
    const obra = await this.obtenerObra(companyId, obraId);
    const empresa = await this.companiesService.obtenerPorId(companyId);
    const ds = (obra.datosSolicitudJson || {}) as any;
    let telRaw = ds.telefono || ds.whatsapp || '';
    let emailRaw = ds.email || '';

    if (obra.customerId && (!telRaw || !emailRaw)) {
      const cli = await this.customerRepo.findOne({ where: { id: obra.customerId, companyId } });
      if (cli) {
        if (!telRaw && cli.telefono) telRaw = cli.telefono;
        if (!emailRaw && cli.email) emailRaw = cli.email;
      }
    }

    const portalBase = process.env.PORTAL_URL || 'http://localhost:3301';
    const linkPortal = `${portalBase}/o/${obra.tokenPublico}`;
    const cond = ds.condicionesPresupuesto || {};
    const mensajeWhatsapp = armarMensajeWhatsappPresupuesto({
      codigo: obra.codigo,
      nombreObra: obra.nombreObra,
      clienteNombre: obra.clienteNombre,
      aberturas: obra.aberturas || [],
      precioTotal: Number(obra.precioTotal || 0),
      validezDias: cond.validezDias || 15,
      plazoEntregaDias: cond.plazoEntregaDias || 20,
      condicionPago: cond.condicionPago,
      linkPortal,
      nombreEmpresa: empresa?.name || 'Carpintería de Aluminio Módena',
    });
    const wpp = armarWhatsappUrlPresupuesto(telRaw, mensajeWhatsapp);

    return {
      obraId: obra.id,
      codigo: obra.codigo,
      telefonoRaw: telRaw || null,
      emailDestino: emailRaw || null,
      linkPortal,
      mensajeWhatsapp,
      ...wpp,
    };
  }

  async enviarCorreoPresupuesto(
    companyId: string,
    obraId: string,
    emailDestino: string,
    opts?: { adjuntarPedidoVidrios?: boolean; adjuntarOrdenCorte?: boolean },
  ) {
    const obra = await this.obtenerObra(companyId, obraId);
    const empresa = await this.companiesService.obtenerPorId(companyId);
    const membrete =
      [empresa?.name, empresa?.direccion, empresa?.telefono, empresa?.cuit ? `CUIT ${empresa.cuit}` : '']
        .filter(Boolean)
        .join(' · ') || 'Carpintería de Aluminio Módena';

    // Guardamos el correo en el presupuesto si aún no figuraba
    const dsPrev = (obra.datosSolicitudJson || {}) as Record<string, any>;
    if (!dsPrev.email && emailDestino?.trim()) {
      obra.datosSolicitudJson = { ...dsPrev, email: emailDestino.trim() };
      await this.obraRepo.save(obra);
    }

    const attachments: Array<{ filename: string; content: Buffer }> = [];
    const pdfPresupuesto = await this.pdfService.generar(obra, 'presupuesto', membrete);
    attachments.push({
      filename: `Presupuesto-${obra.codigo}.pdf`,
      content: pdfPresupuesto,
    });

    if (opts?.adjuntarPedidoVidrios) {
      const pdfVidrios = await this.pdfService.generar(obra, 'pedido-vidrios', membrete);
      attachments.push({
        filename: `PedidoVidrios-${obra.codigo}.pdf`,
        content: pdfVidrios,
      });
    }

    if (opts?.adjuntarOrdenCorte) {
      let obraOpt = obra;
      if (!obraOpt.resumenOptimizacionJson && obraOpt.aberturas?.length) {
        await this.optimizarObra(companyId, obraId);
        obraOpt = await this.obtenerObra(companyId, obraId);
      }
      const pdfCorte = await this.pdfService.generar(obraOpt, 'orden-corte', membrete);
      attachments.push({
        filename: `OrdenCorte-${obra.codigo}.pdf`,
        content: pdfCorte,
      });
    }

    const envioMeta = await this.obtenerDatosEnvio(companyId, obraId);
    const abRows = (obra.aberturas || [])
      .map(
        (ab) => `
          <tr>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;font-weight:bold;">${ab.etiqueta}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;">${ab.tipologia} ${ab.ubicacionObra ? '· ' + ab.ubicacionObra : ''}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;">${ab.anchoMm}×${ab.altoMm} mm</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;">${ab.colorAluminio} · ${ab.composicionVidrio}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;text-align:center;">${ab.cantidad}</td>
            <td style="padding:6px 8px;border-bottom:1px solid #e6dfd2;text-align:right;font-weight:bold;">$ ${(Number(ab.precioUnitario || 0) * Math.max(1, ab.cantidad || 1)).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
          </tr>
        `,
      )
      .join('');

    const mailRes = await this.mailerService.enviar({
      to: emailDestino.trim(),
      subject: `Presupuesto ${obra.codigo} — ${obra.nombreObra} (${empresa?.name || 'Carpintería Módena'})`,
      html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:660px;margin:auto;background:#fcfbf8;border:1px solid #ddd5c7;border-radius:10px;overflow:hidden;color:#22201d;">
          <div style="background:#2d4a3e;color:#fff;padding:18px 24px;">
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#d6e3dc;">${empresa?.name || 'Carpintería de Aluminio Módena'}</div>
            <h2 style="margin:4px 0 0;font-size:20px;">Presupuesto ${obra.codigo} · ${obra.nombreObra}</h2>
          </div>
          <div style="padding:20px 24px;">
            <p style="margin-top:0;">Hola <strong>${obra.clienteNombre || 'Cliente'}</strong>,</p>
            <p style="color:#4a463f;">Adjuntamos en PDF el presupuesto comercial completo junto con el <strong>Anexo de Croquis Técnicos con Cotas y Vanos Recomendados</strong>.</p>
            <table style="width:100%;border-collapse:collapse;font-size:12px;margin:14px 0;background:#fff;border:1px solid #ddd5c7;">
              <thead>
                <tr style="background:#f4efe6;color:#22201d;text-align:left;">
                  <th style="padding:7px 8px;">Pos.</th>
                  <th style="padding:7px 8px;">Tipología</th>
                  <th style="padding:7px 8px;">Medidas</th>
                  <th style="padding:7px 8px;">Terminación</th>
                  <th style="padding:7px 8px;text-align:center;">Cant.</th>
                  <th style="padding:7px 8px;text-align:right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>${abRows}</tbody>
            </table>
            <div style="background:#f4efe6;border:1px solid #ddd5c7;border-radius:8px;padding:14px 16px;margin:16px 0;">
              <div style="font-size:16px;font-weight:700;color:#2d4a3e;">Total Presupuesto: $ ${Number(obra.precioTotal).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
              <div style="font-size:12px;color:#4a463f;margin-top:4px;">Aluminio estimado: ${obra.pesoTotalAluminioKg} kg · Superficie vidrio/DVH: ${obra.superficieTotalVidrioM2} m²</div>
            </div>
            <p style="margin:22px 0;">
              <a href="${envioMeta.linkPortal}" style="display:inline-block;background:#2d4a3e;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:700;">
                Ver Croquis Online, Descargar PDF y Aprobar Presupuesto
              </a>
            </p>
            <p style="font-size:11.5px;color:#767066;margin-bottom:0;">Archivos adjuntos: ${attachments.map((a) => a.filename).join(', ')}</p>
          </div>
        </div>
      `,
      attachments,
    });

    return {
      ...mailRes,
      to: emailDestino.trim(),
      adjuntos: attachments.map((a) => a.filename),
      linkPortal: envioMeta.linkPortal,
      whatsappUrl: envioMeta.whatsappUrl,
      whatsappE164: envioMeta.whatsappE164,
    };
  }

  async monitorPlanta(companyId: string) {
    const obras = await this.listarObras(companyId);
    const activas = obras.filter((o) => o.estado !== 'CANCELADA' && o.estado !== 'COLOCADA');
    const todasAberturas = activas.flatMap((o) =>
      (o.aberturas ?? []).map((a) => ({
        id: a.id,
        obraId: o.id,
        codigoObra: o.codigo,
        nombreObra: o.nombreObra,
        clienteNombre: o.clienteNombre,
        etiqueta: a.etiqueta,
        tipologia: a.tipologia,
        medidas: `${a.anchoMm}x${a.altoMm} mm`,
        cantidad: a.cantidad,
        colorAluminio: a.colorAluminio,
        estadoFabricacion: a.estadoFabricacion,
      })),
    );
    return {
      kpis: {
        obrasActivas: activas.length,
        enCorte: todasAberturas.filter((a) => a.estadoFabricacion === 'EN_CORTE' || a.estadoFabricacion === 'PENDIENTE').length,
        enArmado: todasAberturas.filter((a) => a.estadoFabricacion === 'MECANIZADO' || a.estadoFabricacion === 'ARMADO' || a.estadoFabricacion === 'ACRISTALADO').length,
        listasParaObra: todasAberturas.filter((a) => a.estadoFabricacion === 'LISTO').length,
      },
      aberturas: todasAberturas,
    };
  }

  async analiticaComercial(companyId: string) {
    const obras = await this.listarObras(companyId);
    const aprobadas = obras.filter((o) => o.estado !== 'PRESUPUESTO' && o.estado !== 'CANCELADA');
    const facturadoTotal = aprobadas.reduce((s, o) => s + Number(o.precioTotal || 0), 0);
    const costoTotal = aprobadas.reduce((s, o) => s + Number(o.subtotalCosto || 0), 0);
    const cobradoTotal = aprobadas.reduce((s, o) => s + Number(o.senaRecibida || 0), 0);
    const margenBruto = facturadoTotal - costoTotal;
    const presupuestoTotal = obras
      .filter((o) => o.estado === 'PRESUPUESTO')
      .reduce((s, o) => s + Number(o.precioTotal || 0), 0);

    const porEstadoMap = new Map<string, number>();
    const porTipologiaMap = new Map<string, { unidades: number; venta: number }>();

    for (const o of obras) {
      porEstadoMap.set(o.estado, (porEstadoMap.get(o.estado) || 0) + 1);
      for (const ab of o.aberturas || []) {
        const cant = Math.max(1, ab.cantidad || 1);
        const prev = porTipologiaMap.get(ab.tipologia) || { unidades: 0, venta: 0 };
        prev.unidades += cant;
        prev.venta += Number(ab.precioUnitario || 0) * cant;
        porTipologiaMap.set(ab.tipologia, prev);
      }
    }

    return {
      totalObras: obras.length,
      obrasAprobadas: aprobadas.length,
      tasaAprobacionPct: obras.length ? Math.round((aprobadas.length / obras.length) * 1000) / 10 : 0,
      facturadoTotal: Math.round(facturadoTotal * 100) / 100,
      presupuestoPendienteTotal: Math.round(presupuestoTotal * 100) / 100,
      costoTotal: Math.round(costoTotal * 100) / 100,
      margenBruto: Math.round(margenBruto * 100) / 100,
      margenRealPct: facturadoTotal > 0 ? Math.round((margenBruto / facturadoTotal) * 1000) / 10 : 0,
      cobradoTotal: Math.round(cobradoTotal * 100) / 100,
      saldoPorCobrar: Math.round((facturadoTotal - cobradoTotal) * 100) / 100,
      porEstado: Array.from(porEstadoMap.entries()).map(([estado, cantidad]) => ({ estado, cantidad })),
      porTipologia: Array.from(porTipologiaMap.entries())
        .map(([tipologia, v]) => ({ tipologia, ...v }))
        .sort((a, b) => b.venta - a.venta)
        .slice(0, 8),
      topObras: obras.slice(0, 8).map((o) => ({
        codigo: o.codigo,
        nombreObra: o.nombreObra,
        estado: o.estado,
        precioTotal: Number(o.precioTotal || 0),
        costo: Number(o.subtotalCosto || 0),
        margen: Math.max(0, Number(o.precioTotal || 0) - Number(o.subtotalCosto || 0)),
      })),
    };
  }

  // ─── LogiKal MES (Estaciones sin Papel), QR y Control de Calidad Pre-Despacho ───
  async obtenerEstacionesMes(companyId: string) {
    const obras = await this.listarObras(companyId);
    const activas = obras.filter((o) => o.estado !== 'CANCELADA' && o.estado !== 'COLOCADA');
    const items = activas.flatMap((o) =>
      (o.aberturas || []).map((ab) => {
        const meta: any = ab.despieceJson || {};
        return {
          id: ab.id,
          obraId: o.id,
          obraCodigo: o.codigo,
          nombreObra: o.nombreObra,
          clienteNombre: o.clienteNombre,
          etiqueta: ab.etiqueta,
          ubicacionObra: ab.ubicacionObra || 'General',
          tipologia: ab.tipologia,
          anchoMm: ab.anchoMm,
          altoMm: ab.altoMm,
          cantidad: ab.cantidad,
          colorAluminio: ab.colorAluminio,
          composicionVidrio: ab.composicionVidrio,
          estadoFabricacion: ab.estadoFabricacion,
          perfiles: meta.perfiles || [],
          accesorios: meta.accesorios || [],
          vidrios: meta.vidrios || [],
          mes: meta.mes || { iniciadoEn: null, operario: null, historial: [] },
          calidad: meta.calidad || {
            aprobado: false,
            caballete: '',
            observaciones: '',
            checklist: {
              escuadras45: false,
              selladoNeutro: false,
              burletesEpdm: false,
              herrajesCompletos: false,
            },
          },
          qrCode: `ABR:${ab.id}`,
        };
      }),
    );

    return {
      estaciones: {
        CORTE: items.filter((i) => i.estadoFabricacion === 'PENDIENTE' || i.estadoFabricacion === 'EN_CORTE'),
        MECANIZADO: items.filter((i) => i.estadoFabricacion === 'MECANIZADO'),
        ARMADO: items.filter((i) => i.estadoFabricacion === 'ARMADO'),
        ACRISTALADO: items.filter((i) => i.estadoFabricacion === 'ACRISTALADO'),
        CALIDAD_EMBALAJE: items.filter((i) => i.estadoFabricacion === 'LISTO'),
      },
      totalActivas: items.length,
    };
  }

  private siguienteEstadoMes(actual: EstadoFabricacionAbertura): EstadoFabricacionAbertura {
    const orden: EstadoFabricacionAbertura[] = [
      'PENDIENTE',
      'EN_CORTE',
      'MECANIZADO',
      'ARMADO',
      'ACRISTALADO',
      'LISTO',
      'COLOCADO',
    ];
    const idx = orden.indexOf(actual);
    if (idx < 0 || idx >= orden.length - 1) return actual;
    return orden[idx + 1];
  }

  async registrarEventoMes(
    companyId: string,
    aberturaId: string,
    body: { accion: 'INICIAR' | 'COMPLETAR'; operario?: string; estacion?: string },
  ) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada.');

    const meta: any = { ...(ab.despieceJson || {}) };
    const prevMes = meta.mes || { iniciadoEn: null, operario: null, historial: [] };
    const ahora = new Date().toISOString();

    if (body.accion === 'INICIAR') {
      meta.mes = {
        ...prevMes,
        iniciadoEn: ahora,
        operario: body.operario || prevMes.operario || 'Operario Planta',
        historial: [
          ...(prevMes.historial || []),
          { fecha: ahora, accion: 'INICIAR', estacion: body.estacion || ab.estadoFabricacion, operario: body.operario || 'Operario Planta' },
        ],
      };
      if (ab.estadoFabricacion === 'PENDIENTE') {
        ab.estadoFabricacion = 'EN_CORTE';
      }
    } else {
      const nuevoEstado = this.siguienteEstadoMes(ab.estadoFabricacion);
      meta.mes = {
        ...prevMes,
        iniciadoEn: null,
        operario: body.operario || prevMes.operario || 'Operario Planta',
        ultimaFinalizacion: ahora,
        historial: [
          ...(prevMes.historial || []),
          { fecha: ahora, accion: 'COMPLETAR', de: ab.estadoFabricacion, a: nuevoEstado, operario: body.operario || 'Operario Planta' },
        ],
      };
      ab.estadoFabricacion = nuevoEstado;
    }

    ab.despieceJson = meta;
    await this.aberturaRepo.save(ab);
    await this.sincronizarEstadoObra(companyId, ab.obraId);
    return { ok: true, id: ab.id, estadoFabricacion: ab.estadoFabricacion, mes: meta.mes };
  }

  async guardarCalidadYCaballete(
    companyId: string,
    aberturaId: string,
    body: {
      aprobado?: boolean;
      caballete?: string;
      observaciones?: string;
      checklist?: Record<string, boolean>;
    },
  ) {
    const ab = await this.aberturaRepo.findOne({ where: { id: aberturaId, companyId } });
    if (!ab) throw new NotFoundException('Abertura no encontrada.');

    const meta: any = { ...(ab.despieceJson || {}) };
    meta.calidad = {
      aprobado: !!body.aprobado,
      caballete: (body.caballete || '').trim(),
      observaciones: (body.observaciones || '').trim(),
      checklist: body.checklist || {},
      fechaRevision: new Date().toISOString(),
    };
    ab.despieceJson = meta;
    if (body.aprobado && ab.estadoFabricacion !== 'COLOCADO') {
      ab.estadoFabricacion = 'LISTO';
    }
    await this.aberturaRepo.save(ab);
    await this.sincronizarEstadoObra(companyId, ab.obraId);
    return { ok: true, id: ab.id, estadoFabricacion: ab.estadoFabricacion, calidad: meta.calidad };
  }

  async escanearQrAbertura(companyId: string, rawQr: string, operario?: string) {
    const cleanId = (rawQr || '').replace(/^ABR:/i, '').trim();
    return this.registrarEventoMes(companyId, cleanId, {
      accion: 'COMPLETAR',
      operario: operario || 'Lector QR Planta',
    });
  }

  // ─── PrefSuite MRP Consolidado (PrefGest + PrefWarehouse) ───
  async calcularMrpMultiObra(companyId: string, obraIds: string[]) {
    const obras = obraIds?.length
      ? await this.obraRepo.find({ where: { companyId, id: In(obraIds) }, relations: ['aberturas'] })
      : await this.obraRepo.find({ where: { companyId }, relations: ['aberturas'] });

    const barrasStock = await this.panolService.listarBarras(companyId);
    const stockMap = new Map<string, number>();
    for (const b of barrasStock) {
      const key = `${b.codigoPerfil}__${b.colorAluminio}`;
      stockMap.set(key, (stockMap.get(key) || 0) + Number(b.barrasDisponibles || 0));
    }

    const reqAluminio = new Map<string, { codigoPerfil: string; descripcion: string; colorAluminio: string; largoBarraMm: number; mmTotales: number; kgTotales: number }>();
    const reqAccesorios = new Map<string, { codigo: string; descripcion: string; cantidad: number }>();
    const reqVidrios = new Map<string, { composicion: string; panos: number; areaM2: number }>();

    for (const obra of obras) {
      for (const ab of obra.aberturas || []) {
        const qtyAb = Math.max(1, ab.cantidad || 1);
        const desp: any = ab.despieceJson || {};

        const linea = desp?.personalizacion?.lineaSistema || desp?.lineaSistema;
        for (const p of desp.perfiles || []) {
          const info = buscarPerfilCatalogo(p.codigo, linea);
          const key = `${p.codigo}__${ab.colorAluminio}`;
          const prev = reqAluminio.get(key) || {
            codigoPerfil: p.codigo,
            descripcion: p.descripcion || p.posicion,
            colorAluminio: ab.colorAluminio,
            largoBarraMm: info?.largoBarraMm ?? 6000,
            mmTotales: 0,
            kgTotales: 0,
          };
          prev.mmTotales += Number(p.medidaMm || 0) * Number(p.cantidad || 1) * qtyAb;
          prev.kgTotales += Number(p.pesoTotalKg || 0) * qtyAb;
          reqAluminio.set(key, prev);
        }

        for (const a of desp.accesorios || []) {
          const prev = reqAccesorios.get(a.codigo) || {
            codigo: a.codigo,
            descripcion: a.descripcion || a.codigo,
            cantidad: 0,
          };
          prev.cantidad += Number(a.cantidad || 1) * qtyAb;
          reqAccesorios.set(a.codigo, prev);
        }

        for (const v of desp.vidrios || []) {
          const comp = ab.composicionVidrio || v.composicion || 'Float 4mm';
          const prev = reqVidrios.get(comp) || { composicion: comp, panos: 0, areaM2: 0 };
          prev.panos += Number(v.cantidad || 1) * qtyAb;
          prev.areaM2 += Number(v.areaTotalM2 || 0) * qtyAb;
          reqVidrios.set(comp, prev);
        }
      }
    }

    const aluminio = Array.from(reqAluminio.values()).map((r) => {
      const largoB = r.largoBarraMm || 6000;
      const barrasRequeridas = Math.ceil((r.mmTotales * 1.08) / largoB);
      const stockActual = stockMap.get(`${r.codigoPerfil}__${r.colorAluminio}`) || 0;
      const barrasAComprar = Math.max(0, barrasRequeridas - stockActual);
      return {
        ...r,
        kgTotales: Math.round(r.kgTotales * 100) / 100,
        barrasRequeridas,
        stockActual,
        barrasAComprar,
      };
    });

    return {
      obrasAnalizadas: obras.map((o) => ({ id: o.id, codigo: o.codigo, nombreObra: o.nombreObra })),
      aluminio: aluminio.sort((a, b) => b.barrasAComprar - a.barrasAComprar),
      accesorios: Array.from(reqAccesorios.values()).sort((a, b) => b.cantidad - a.cantidad),
      vidrios: Array.from(reqVidrios.values()).map((v) => ({
        ...v,
        areaM2: Math.round(v.areaM2 * 100) / 100,
      })),
      totalBarrasAComprar: aluminio.reduce((s, x) => s + x.barrasAComprar, 0),
    };
  }

  // ─── PrefSuite PrefCIM: Tiempos Estimados vs Reales por Tipología ───
  async obtenerMetricasTiemposMes(companyId: string) {
    const obras = await this.listarObras(companyId);
    const filas: any[] = [];
    for (const o of obras) {
      for (const ab of o.aberturas || []) {
        const meta: any = ab.despieceJson || {};
        const historial: any[] = meta.mes?.historial || [];
        const estimadoMin =
          ab.tipologia.startsWith('P') ? 95 : ab.tipologia.includes('3H') ? 85 : 65;
        let realMin = 0;
        const inicios = historial.filter((h) => h.accion === 'INICIAR');
        const fines = historial.filter((h) => h.accion === 'COMPLETAR');
        if (inicios.length && fines.length) {
          const t0 = new Date(inicios[0].fecha).getTime();
          const t1 = new Date(fines[fines.length - 1].fecha).getTime();
          realMin = Math.max(1, Math.round((t1 - t0) / 60000));
        }
        filas.push({
          obraCodigo: o.codigo,
          etiqueta: ab.etiqueta,
          tipologia: ab.tipologia,
          estado: ab.estadoFabricacion,
          estimadoMin,
          realMin,
          desvioMin: realMin > 0 ? realMin - estimadoMin : 0,
          operario: meta.mes?.operario || '-',
        });
      }
    }
    return {
      totalAberturas: filas.length,
      conRegistroReal: filas.filter((f) => f.realMin > 0).length,
      filas,
    };
  }

  // ─── FeneVision Scheduling & Capacity + Color Batch Sequencing ───
  async obtenerPlanificacionCapacidad(companyId: string, horasDia = 8, operarios = 3) {
    const obras = await this.listarObras(companyId);
    const activas = obras.filter((o) => !['CANCELADA', 'COLOCADA'].includes(o.estado));
    const capacidadDiariaHoras = Math.max(4, horasDia * operarios);

    const cargaEstaciones: Record<string, { nombre: string; unidades: number; minutos: number; horas: number }> = {
      CORTE: { nombre: '1. Tronzadora / Corte', unidades: 0, minutos: 0, horas: 0 },
      MECANIZADO: { nombre: '2. Punzonado / Mecanizado', unidades: 0, minutos: 0, horas: 0 },
      ARMADO: { nombre: '3. Armado en Banco', unidades: 0, minutos: 0, horas: 0 },
      ACRISTALADO: { nombre: '4. Acristalado DVH', unidades: 0, minutos: 0, horas: 0 },
      DESPACHO: { nombre: '5. Calidad y Caballetes', unidades: 0, minutos: 0, horas: 0 },
    };

    const porColor = new Map<string, { color: string; unidades: number; kgAlu: number; horasEst: number; obras: Set<string>; detalle: any[] }>();

    for (const o of activas) {
      for (const ab of o.aberturas || []) {
        const cant = Math.max(1, ab.cantidad || 1);
        const est = ab.estadoFabricacion;
        const esGrande = (ab.anchoMm * ab.altoMm) / 1_000_000 > 2.2;
        const factor = esGrande ? 1.35 : 1.0;

        if (est === 'PENDIENTE' || est === 'EN_CORTE') {
          cargaEstaciones.CORTE.unidades += cant;
          cargaEstaciones.CORTE.minutos += Math.round(18 * cant * factor);
        }
        if (est === 'PENDIENTE' || est === 'EN_CORTE' || est === 'MECANIZADO') {
          cargaEstaciones.MECANIZADO.unidades += cant;
          cargaEstaciones.MECANIZADO.minutos += Math.round(15 * cant * factor);
        }
        if (!['LISTO', 'COLOCADO'].includes(est)) {
          cargaEstaciones.ARMADO.unidades += cant;
          cargaEstaciones.ARMADO.minutos += Math.round(35 * cant * factor);
        }
        if (!['ACRISTALADO', 'LISTO', 'COLOCADO'].includes(est) && ab.tipologia !== 'POR2') {
          cargaEstaciones.ACRISTALADO.unidades += cant;
          cargaEstaciones.ACRISTALADO.minutos += Math.round((ab.tipoVidrio === 'DVH' ? 22 : 14) * cant * factor);
        }
        if (est === 'LISTO' || est === 'ACRISTALADO') {
          cargaEstaciones.DESPACHO.unidades += cant;
          cargaEstaciones.DESPACHO.minutos += Math.round(12 * cant);
        }

        const colorKey = ab.colorAluminio || 'Blanco Pintado';
        const prev = porColor.get(colorKey) || {
          color: colorKey,
          unidades: 0,
          kgAlu: 0,
          horasEst: 0,
          obras: new Set<string>(),
          detalle: [] as any[],
        };
        const kgAb = Number((ab.despieceJson as any)?.resumenPeso?.pesoAluminioPorUnidadKg || 10) * cant;
        prev.unidades += cant;
        prev.kgAlu = Math.round((prev.kgAlu + kgAb) * 10) / 10;
        prev.horasEst = Math.round((prev.horasEst + (1.25 * cant * factor)) * 10) / 10;
        prev.obras.add(o.codigo);
        prev.detalle.push({
          obraCodigo: o.codigo,
          nombreObra: o.nombreObra,
          etiqueta: ab.etiqueta,
          tipologia: ab.tipologia,
          medidas: `${ab.anchoMm}x${ab.altoMm} mm`,
          cantidad: cant,
          estado: ab.estadoFabricacion,
        });
        porColor.set(colorKey, prev);
      }
    }

    const estaciones = Object.entries(cargaEstaciones).map(([id, e]) => {
      const horas = Math.round((e.minutos / 60) * 10) / 10;
      const ocupacionPct = Math.min(200, Math.round((horas / (capacidadDiariaHoras * 0.4)) * 100));
      return {
        id,
        ...e,
        horas,
        ocupacionPct,
        cuelloBotella: ocupacionPct >= 85,
      };
    });

    const totalHorasPendientes = estaciones.reduce((s, e) => s + e.horas, 0);
    const diasBacklog = Math.round((totalHorasPendientes / capacidadDiariaHoras) * 10) / 10;

    return {
      capacidadDiariaHoras,
      totalHorasPendientes: Math.round(totalHorasPendientes * 10) / 10,
      diasBacklog,
      estaciones,
      campanasColor: Array.from(porColor.values())
        .map((c) => ({ ...c, obras: Array.from(c.obras) }))
        .sort((a, b) => b.unidades - a.unidades),
    };
  }

  // ─── FeneVision OPTI-LOAD: Gestión de Caballetes y Secuencia de Carga ───
  async obtenerCaballetesDespacho(companyId: string) {
    const obras = await this.listarObras(companyId);
    const activas = obras.filter((o) => !['CANCELADA', 'COLOCADA'].includes(o.estado));
    const caballetesMap = new Map<string, { nombre: string; aberturas: any[]; pesoTotalKg: number; unidades: number }>();

    for (const o of activas) {
      for (const ab of o.aberturas || []) {
        if (!['ACRISTALADO', 'LISTO', 'ARMADO'].includes(ab.estadoFabricacion)) continue;
        const meta: any = ab.despieceJson || {};
        const nombreRack = (meta.calidad?.caballete || '').trim() || 'Sin caballete asignado';
        const prev = caballetesMap.get(nombreRack) || { nombre: nombreRack, aberturas: [] as any[], pesoTotalKg: 0, unidades: 0 };
        const pesoUnidad = Number(meta.resumenPeso?.pesoHojaEstimadoKg || 18) + Number(meta.resumenPeso?.pesoAluminioPorUnidadKg || 12);
        const cant = Math.max(1, ab.cantidad || 1);
        prev.unidades += cant;
        prev.pesoTotalKg = Math.round((prev.pesoTotalKg + pesoUnidad * cant) * 10) / 10;
        prev.aberturas.push({
          id: ab.id,
          obraCodigo: o.codigo,
          nombreObra: o.nombreObra,
          direccionObra: o.direccionObra || '-',
          etiqueta: ab.etiqueta,
          tipologia: ab.tipologia,
          medidas: `${ab.anchoMm}×${ab.altoMm} mm`,
          cantidad: cant,
          estado: ab.estadoFabricacion,
          calidadOk: Boolean(meta.calidad?.aprobado),
        });
        caballetesMap.set(nombreRack, prev);
      }
    }

    return Array.from(caballetesMap.values()).map((r) => ({
      ...r,
      sobrepeso: r.pesoTotalKg > 450,
    }));
  }
}
