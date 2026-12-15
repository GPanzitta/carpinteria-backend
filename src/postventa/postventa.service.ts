import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GarantiaObra } from './entities/garantia-obra.entity';
import { AberturaCatalogo } from './entities/abertura-catalogo.entity';
import { Obra } from '../obras/entities/obra.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PerfilAluminio } from '../modena/entities/perfil-aluminio.entity';
import { AccesorioAluminio } from '../modena/entities/accesorio-aluminio.entity';
import { RetazoAluminio } from '../panol/entities/retazo-aluminio.entity';
import { CatalogoQueryFiltros, filtrarYOrdenarCatalogoPublico } from './catalogo-filtro.util';

const CATALOGO_DEFAULTS: Array<Partial<AberturaCatalogo>> = [
  {
    nombre: 'Ventana Corrediza Módena 1500x1100 c/ Float 4mm',
    tipologia: 'VC',
    anchoMm: 1500,
    altoMm: 1100,
    colorAluminio: 'Blanco Pintado',
    composicionVidrio: 'Float 4mm',
    lineaSistema: 'MODENA',
    ambiente: 'Dormitorio',
    descripcionCorta: '2 hojas deslizantes con rodamientos blindados y cierre central.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 3,
    cuotasSinInteres: 6,
    precioVenta: 285000,
    stockListo: 6,
  },
  {
    nombre: 'Ventana Corrediza Módena DVH 1800x1200 + Mosquitero',
    tipologia: 'VCDVH',
    anchoMm: 1800,
    altoMm: 1200,
    colorAluminio: 'Negro Anodizado',
    composicionVidrio: 'DVH 4+9+4',
    lineaSistema: 'MODENA',
    ambiente: 'Living / Comedor',
    descripcionCorta: 'Doble vidriado hermético térmico-acústico con hoja mosquitero incluida.',
    conPremarco: true,
    conMosquitero: true,
    plazoEntregaDias: 4,
    cuotasSinInteres: 6,
    precioVenta: 520000,
    stockListo: 4,
  },
  {
    nombre: 'Puerta Balcón Corrediza DVH 2000x2050 Módena',
    tipologia: 'PCDVH',
    anchoMm: 2000,
    altoMm: 2050,
    colorAluminio: 'Blanco Pintado',
    composicionVidrio: 'DVH 4+9+4',
    lineaSistema: 'MODENA',
    ambiente: 'Galería / Quincho',
    descripcionCorta: 'Salida a galería o balcón con refuerzo vertical y rodamiento doble aguja.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 5,
    cuotasSinInteres: 6,
    precioVenta: 790000,
    stockListo: 3,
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
    descripcionCorta: 'Apertura superior con tijera limitadora y vidrio traslúcido privacidad.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 2,
    cuotasSinInteres: 6,
    precioVenta: 135000,
    stockListo: 8,
  },
  {
    nombre: 'Puerta de Rebatir Módena 1 Hoja 900x2050 Laminado',
    tipologia: 'PRR',
    anchoMm: 900,
    altoMm: 2050,
    colorAluminio: 'Negro Texturado Micro',
    composicionVidrio: 'Laminado Seguridad 3+3',
    lineaSistema: 'MODENA',
    ambiente: 'Frente / Acceso',
    descripcionCorta: 'Zócalo alto reforzado, bisagras regulables 3 cuerpos y cerradura multipunto.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 10,
    cuotasSinInteres: 6,
    precioVenta: 640000,
    stockListo: 2,
  },
  {
    nombre: 'Paño Fijo Módena 1200x1200 DVH',
    tipologia: 'PFR',
    anchoMm: 1200,
    altoMm: 1200,
    colorAluminio: 'Negro Anodizado',
    composicionVidrio: 'DVH 4+9+4',
    lineaSistema: 'MODENA',
    ambiente: 'Living / Comedor',
    descripcionCorta: 'Luminosidad continua con sellado perimetral EPDM y doble vidrio hermético.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 3,
    cuotasSinInteres: 6,
    precioVenta: 345000,
    stockListo: 5,
  },
  {
    nombre: 'Ventana Corrediza A30 New DVH 1800x1400 Champagne',
    tipologia: 'VCDVH',
    anchoMm: 1800,
    altoMm: 1400,
    colorAluminio: 'Champagne Anodizado',
    composicionVidrio: 'DVH 4+12+4',
    lineaSistema: 'A30_NEW',
    ambiente: 'Living / Comedor',
    descripcionCorta: 'Perfilería de 64 mm de alta prestación para zonas ventosas y cámara 12 mm.',
    conPremarco: true,
    conMosquitero: true,
    plazoEntregaDias: 12,
    cuotasSinInteres: 12,
    precioVenta: 685000,
    stockListo: 2,
  },
  {
    nombre: 'Puerta Balcón A30 New 2600x2150 Control Solar Roble',
    tipologia: 'PCDVH',
    anchoMm: 2600,
    altoMm: 2150,
    colorAluminio: 'Folio Madera Roble',
    composicionVidrio: 'DVH Control Solar',
    lineaSistema: 'A30_NEW',
    ambiente: 'Galería / Quincho',
    descripcionCorta: 'Grandes luces hasta 2.60 m en folio madera roble y vidriado Low-E solar.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 15,
    cuotasSinInteres: 12,
    precioVenta: 1340000,
    stockListo: 0,
  },
  {
    nombre: 'Ventana Corrediza 3 Hojas Módena 2400x1200 Grafito',
    tipologia: 'VC3H',
    anchoMm: 2400,
    altoMm: 1200,
    colorAluminio: 'Gris Grafito',
    composicionVidrio: 'DVH 4+9+4',
    lineaSistema: 'MODENA',
    ambiente: 'Living / Comedor',
    descripcionCorta: 'Tres rieles independientes que liberan dos tercios del vano completo.',
    conPremarco: true,
    conMosquitero: true,
    plazoEntregaDias: 10,
    cuotasSinInteres: 6,
    precioVenta: 760000,
    stockListo: 2,
  },
  {
    nombre: 'Ventana Oscilobatiente Módena RPT 800x1200 DVH',
    tipologia: 'VAR',
    anchoMm: 800,
    altoMm: 1200,
    colorAluminio: 'Natural Anodizado',
    composicionVidrio: 'DVH 4+12+4',
    lineaSistema: 'MODENA_RPT',
    ambiente: 'Dormitorio',
    descripcionCorta: 'Ruptura de puente térmico con doble contacto EPDM y apertura doble modo.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 14,
    cuotasSinInteres: 12,
    precioVenta: 495000,
    stockListo: 0,
  },
  {
    nombre: 'Ventana Corrediza Herrero 1200x1100 Float 4mm',
    tipologia: 'VC',
    anchoMm: 1200,
    altoMm: 1100,
    colorAluminio: 'Blanco Pintado',
    composicionVidrio: 'Float 4mm',
    lineaSistema: 'HERRERO',
    ambiente: 'Cocina',
    descripcionCorta: 'Línea económica estándar 38 mm lista para retiro inmediato en obra.',
    conPremarco: false,
    conMosquitero: true,
    plazoEntregaDias: 2,
    cuotasSinInteres: 3,
    precioVenta: 198000,
    stockListo: 9,
  },
  {
    nombre: 'Ventiluz / Proyectante Cocina 900x600 Bronce',
    tipologia: 'VPR',
    anchoMm: 900,
    altoMm: 600,
    colorAluminio: 'Bronce Colonial',
    composicionVidrio: 'Float 5mm',
    lineaSistema: 'MODENA',
    ambiente: 'Cocina',
    descripcionCorta: 'Proyectante hacia el exterior sobre brazos de acero inoxidable sobre mesadas.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 6,
    cuotasSinInteres: 6,
    precioVenta: 225000,
    stockListo: 3,
  },
  {
    nombre: 'Paño Fijo Doble Altura A30 New 1200x2100 Laminado',
    tipologia: 'PFR',
    anchoMm: 1200,
    altoMm: 2100,
    colorAluminio: 'Negro Texturado Micro',
    composicionVidrio: 'DVH Laminado 3+3/9/4',
    lineaSistema: 'A30_NEW',
    ambiente: 'Frente / Acceso',
    descripcionCorta: 'Paño vertical de seguridad para frentes vidriados y cajas de escalera.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 12,
    cuotasSinInteres: 12,
    precioVenta: 575000,
    stockListo: 0,
  },
  {
    nombre: 'Postigón de Abrir 2 Hojas Tablilla Módena 1400x1100',
    tipologia: 'POR2',
    anchoMm: 1400,
    altoMm: 1100,
    colorAluminio: 'Negro Anodizado',
    composicionVidrio: 'Tablilla Aluminio Ciega',
    lineaSistema: 'MODENA',
    ambiente: 'Dormitorio',
    descripcionCorta: 'Oscurecimiento total, privacidad y protección exterior de tablillas reforzadas.',
    conPremarco: true,
    conMosquitero: false,
    plazoEntregaDias: 10,
    cuotasSinInteres: 6,
    precioVenta: 510000,
    stockListo: 1,
  },
];

@Injectable()
export class PostventaService {
  constructor(
    @InjectRepository(GarantiaObra)
    private readonly garRepo: Repository<GarantiaObra>,
    @InjectRepository(AberturaCatalogo)
    private readonly catRepo: Repository<AberturaCatalogo>,
    @InjectRepository(Obra)
    private readonly obraRepo: Repository<Obra>,
    @InjectRepository(Customer)
    private readonly custRepo: Repository<Customer>,
    @InjectRepository(PerfilAluminio)
    private readonly perfilRepo: Repository<PerfilAluminio>,
    @InjectRepository(AccesorioAluminio)
    private readonly accRepo: Repository<AccesorioAluminio>,
    @InjectRepository(RetazoAluminio)
    private readonly retazoRepo: Repository<RetazoAluminio>,
  ) {}

  listarGarantias(companyId: string) {
    return this.garRepo.find({ where: { companyId }, order: { createdAt: 'DESC' } });
  }

  async crearGarantia(companyId: string, dto: Partial<GarantiaObra>) {
    const count = await this.garRepo.count({ where: { companyId } });
    const g = this.garRepo.create({
      ...dto,
      companyId,
      codigoReclamo: `GAR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`,
      estado: 'ABIERTA',
    });
    return this.garRepo.save(g);
  }

  async actualizarGarantia(companyId: string, id: string, dto: Partial<GarantiaObra>) {
    const g = await this.garRepo.findOne({ where: { id, companyId } });
    if (!g) throw new NotFoundException('Garantía / reclamo no encontrado');
    Object.assign(g, dto);
    return this.garRepo.save(g);
  }

  async listarCatalogoPublico(companyId?: string, filtros: CatalogoQueryFiltros = {}) {
    let rows = companyId
      ? await this.catRepo.find({ where: { companyId, activo: true }, order: { nombre: 'ASC' } })
      : await this.catRepo.find({ where: { activo: true }, order: { nombre: 'ASC' } });

    const cIdSeed = companyId || rows[0]?.companyId;
    if (rows.length === 0 && cIdSeed) {
      rows = await this.catRepo.save(
        CATALOGO_DEFAULTS.map((c) => this.catRepo.create({ ...c, companyId: cIdSeed, activo: true })),
      );
    } else if (rows.length > 0 && rows.length < CATALOGO_DEFAULTS.length && cIdSeed) {
      // Completa modelos faltantes de nuevas líneas (A30 New, RPT, Herrero, Postigón) de forma idempotente
      const nombresExistentes = new Set(rows.map((r) => `${r.tipologia}|${r.anchoMm}x${r.altoMm}|${r.colorAluminio}`.toLowerCase()));
      const faltantes = CATALOGO_DEFAULTS.filter(
        (c) => !nombresExistentes.has(`${c.tipologia}|${c.anchoMm}x${c.altoMm}|${c.colorAluminio}`.toLowerCase()),
      );
      if (faltantes.length > 0) {
        const creados = await this.catRepo.save(
          faltantes.map((c) => this.catRepo.create({ ...c, companyId: cIdSeed, activo: true })),
        );
        rows = [...rows, ...creados];
      }
    } else if (rows.length === 0) {
      return filtrarYOrdenarCatalogoPublico(CATALOGO_DEFAULTS as AberturaCatalogo[], filtros);
    }
    return filtrarYOrdenarCatalogoPublico(rows, filtros);
  }

  async crearItemCatalogo(companyId: string, dto: Partial<AberturaCatalogo>) {
    return this.catRepo.save(this.catRepo.create({ ...dto, companyId, activo: true }));
  }

  /** Búsqueda Global ERP (Obras, Clientes, Perfiles, Accesorios y Retazos) */
  async busquedaGlobal(companyId: string, qRaw: string) {
    const q = (qRaw || '').trim().toLowerCase();
    if (!q) return { obras: [], clientes: [], perfiles: [], accesorios: [], retazos: [] };

    const [obras, clientes, perfiles, accesorios, retazos] = await Promise.all([
      this.obraRepo.find({ where: { companyId } }),
      this.custRepo.find(),
      this.perfilRepo.find({ where: { companyId } }),
      this.accRepo.find({ where: { companyId } }),
      this.retazoRepo.find({ where: { companyId, disponible: true } }),
    ]);

    return {
      obras: obras.filter((o) => o.codigo.toLowerCase().includes(q) || o.nombreObra.toLowerCase().includes(q) || (o.clienteNombre || '').toLowerCase().includes(q)).slice(0, 8),
      clientes: clientes.filter((c) => c.nombre.toLowerCase().includes(q) || (c.telefono || '').includes(q)).slice(0, 8),
      perfiles: perfiles.filter((p) => p.codigo.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q)).slice(0, 8),
      accesorios: accesorios.filter((a) => a.codigo.toLowerCase().includes(q) || a.descripcion.toLowerCase().includes(q)).slice(0, 8),
      retazos: retazos.filter((r) => r.codigoRetazo.toLowerCase().includes(q) || r.codigoPerfil.toLowerCase().includes(q)).slice(0, 8),
    };
  }
}
