import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PerfilAluminio } from './entities/perfil-aluminio.entity';
import { AccesorioAluminio } from './entities/accesorio-aluminio.entity';
import { VidrioCarpinteria } from './entities/vidrio-carpinteria.entity';
import { CalculoAberturaInput, calcularDespieceModena } from './motor-modena.util';
import { calcularIngenieriaLogikal, type IngenieriaLogikalInput } from './ingenieria-logikal.util';
import { ACCESORIOS_MODENA_OFICIAL, PERFILES_MAP, PERFILES_MODENA_OFICIAL } from './modena.catalogo';

const VIDRIOS_DEFAULTS: Array<Partial<VidrioCarpinteria>> = [
  { codigo: 'FLOAT-4', descripcion: 'Float Incoloro 4 mm', tipo: 'SIMPLE', espesorMm: 4, precioM2: 42000, transmitanciaU: 5.8, aislacionDb: 28 },
  { codigo: 'FLOAT-5', descripcion: 'Float Incoloro 5 mm', tipo: 'SIMPLE', espesorMm: 5, precioM2: 51000, transmitanciaU: 5.7, aislacionDb: 29 },
  { codigo: 'FLOAT-6', descripcion: 'Float Incoloro 6 mm', tipo: 'SIMPLE', espesorMm: 6, precioM2: 61000, transmitanciaU: 5.6, aislacionDb: 30 },
  { codigo: 'LAM-3+3', descripcion: 'Laminado Seguridad 3+3 mm', tipo: 'SIMPLE', espesorMm: 6, precioM2: 78000, transmitanciaU: 5.5, aislacionDb: 34 },
  { codigo: 'DVH-4+9+4', descripcion: 'DVH Hermético 4 + Cámara 9 + 4 mm', tipo: 'DVH', espesorMm: 8, precioM2: 98000, transmitanciaU: 2.9, aislacionDb: 36 },
  { codigo: 'DVH-5+9+5', descripcion: 'DVH Reforzado 5 + Cámara 9 + 5 mm', tipo: 'DVH', espesorMm: 10, precioM2: 118000, transmitanciaU: 2.8, aislacionDb: 38 },
  { codigo: 'DVH-SOLAR', descripcion: 'DVH Control Solar + Low-E', tipo: 'DVH', espesorMm: 10, precioM2: 145000, transmitanciaU: 1.9, aislacionDb: 39 },
];

@Injectable()
export class ModenaService {
  constructor(
    @InjectRepository(PerfilAluminio)
    private readonly perfilRepo: Repository<PerfilAluminio>,
    @InjectRepository(AccesorioAluminio)
    private readonly accRepo: Repository<AccesorioAluminio>,
    @InjectRepository(VidrioCarpinteria)
    private readonly vidrioRepo: Repository<VidrioCarpinteria>,
  ) {}

  private async asegurarPerfilesEmpresa(companyId: string) {
    const count = await this.perfilRepo.count({ where: { companyId } });
    if (count === 0) {
      await this.perfilRepo.save(
        PERFILES_MODENA_OFICIAL.map((p) =>
          this.perfilRepo.create({
            companyId,
            codigo: p.codigo,
            descripcion: p.descripcion,
            pesoKgMetro: p.pesoKgMetro,
            largoBarraMm: p.largoBarraMm,
            categoria: p.categoria,
            linea: 'MODENA',
            activo: true,
          }),
        ),
      );
    }
  }

  private async asegurarAccesoriosEmpresa(companyId: string) {
    const count = await this.accRepo.count({ where: { companyId } });
    if (count === 0) {
      await this.accRepo.save(
        ACCESORIOS_MODENA_OFICIAL.map((a) =>
          this.accRepo.create({
            companyId,
            codigo: a.codigo,
            descripcion: a.descripcion,
            tipo: a.tipo,
            unidad: a.unidad,
            precioUnitario: a.precioReferenciaArs,
            activo: true,
          }),
        ),
      );
    }
  }

  async listarPerfiles(companyId: string) {
    await this.asegurarPerfilesEmpresa(companyId);
    return this.perfilRepo.find({ where: { companyId, activo: true }, order: { codigo: 'ASC' } });
  }

  async actualizarPerfil(companyId: string, codigo: string, dto: { precioKgOverride?: number | null; largoBarraMm?: number }) {
    await this.asegurarPerfilesEmpresa(companyId);
    const item = await this.perfilRepo.findOne({ where: { companyId, codigo } });
    if (!item) throw new NotFoundException(`Perfil ${codigo} no encontrado`);
    if (dto.precioKgOverride !== undefined) item.precioKgOverride = dto.precioKgOverride;
    if (dto.largoBarraMm !== undefined) item.largoBarraMm = dto.largoBarraMm;
    return this.perfilRepo.save(item);
  }

  async listarAccesorios(companyId: string) {
    await this.asegurarAccesoriosEmpresa(companyId);
    return this.accRepo.find({ where: { companyId, activo: true }, order: { codigo: 'ASC' } });
  }

  async actualizarAccesorio(companyId: string, codigo: string, dto: { precioUnitario: number }) {
    await this.asegurarAccesoriosEmpresa(companyId);
    const item = await this.accRepo.findOne({ where: { companyId, codigo } });
    if (!item) throw new NotFoundException(`Accesorio ${codigo} no encontrado`);
    item.precioUnitario = Number(dto.precioUnitario);
    return this.accRepo.save(item);
  }

  async ajusteMasivoAccesorios(companyId: string, porcentaje: number, tipo?: string) {
    await this.asegurarAccesoriosEmpresa(companyId);
    const items = await this.accRepo.find({
      where: tipo && tipo !== 'TODOS' ? { companyId, tipo, activo: true } : { companyId, activo: true },
    });
    const factor = 1 + Number(porcentaje) / 100;
    for (const it of items) {
      it.precioUnitario = Math.round(Number(it.precioUnitario) * factor * 100) / 100;
    }
    await this.accRepo.save(items);
    return { actualizados: items.length, porcentaje };
  }

  async listarVidrios(companyId: string) {
    let rows = await this.vidrioRepo.find({ where: { companyId, activo: true }, order: { codigo: 'ASC' } });
    if (rows.length === 0) {
      rows = await this.vidrioRepo.save(
        VIDRIOS_DEFAULTS.map((v) => this.vidrioRepo.create({ ...v, companyId, activo: true })),
      );
    }
    return rows;
  }

  async actualizarVidrio(companyId: string, codigo: string, dto: { precioM2: number }) {
    const item = await this.vidrioRepo.findOne({ where: { companyId, codigo } });
    if (!item) throw new NotFoundException(`Vidrio ${codigo} no encontrado`);
    item.precioM2 = Number(dto.precioM2);
    return this.vidrioRepo.save(item);
  }

  calcularAbertura(input: CalculoAberturaInput) {
    return calcularDespieceModena(input);
  }

  /**
   * Calcula uniones modulares Módena (Modena.pdf págs. 73-76):
   * 6213 (acople plano), 6261 (columna reforzada), 6262 (90°), 6265 (135°).
   */
  calcularAcopleCompuesto(dto: {
    modulos: CalculoAberturaInput[];
    codigoAcople: '6213' | '6261' | '6262' | '6265';
    altoUnionMm: number;
  }) {
    const despieces = (dto.modulos || []).map((m) => calcularDespieceModena(m));
    const cantAcoples = Math.max(1, despieces.length - 1);
    const perfilAcople = PERFILES_MAP.get(dto.codigoAcople);
    const pesoAcopleKg = Math.round(((dto.altoUnionMm / 1000) * (perfilAcople?.pesoKgMetro ?? 0.5) * cantAcoples) * 100) / 100;
    return {
      codigoAcople: dto.codigoAcople,
      descripcionAcople: perfilAcople?.descripcion ?? `Acople ${dto.codigoAcople}`,
      cantidadPerfilesAcople: cantAcoples,
      medidaMm: Math.round(dto.altoUnionMm),
      corte: '90-90',
      pesoAcopleKg,
      modulos: despieces,
      pesoTotalAluminioKg: Math.round((despieces.reduce((s, d) => s + d.resumenPeso.pesoAluminioPorUnidadKg, 0) + pesoAcopleKg) * 100) / 100,
    };
  }

  compararSimpleVsDvh(dto: { areaM2: number; precioM2Simple?: number; precioM2Dvh?: number }) {
    const area = Math.max(0.1, Number(dto.areaM2 || 1));
    const pSimple = Number(dto.precioM2Simple || 42000);
    const pDvh = Number(dto.precioM2Dvh || 98000);
    const difInversion = Math.round((pDvh - pSimple) * area * 100) / 100;
    return {
      areaM2: area,
      simple: { transmitanciaU: 5.8, aislacionDb: 28, costoVidrio: Math.round(pSimple * area) },
      dvh: { transmitanciaU: 2.9, aislacionDb: 36, costoVidrio: Math.round(pDvh * area) },
      ahorroTermicoPct: 50,
      mejoraAcusticaDb: 8,
      diferenciaInversionArs: difInversion,
      argumentoComercial: `Con DVH reducís ~50% la pérdida térmica (U: 5.8 → 2.9 W/m²K) y ganás +8 dB de aislación acústica por una diferencia de $ ${difInversion.toLocaleString('es-AR')}.`,
    };
  }

  calcularIngenieria(dto: IngenieriaLogikalInput) {
    return calcularIngenieriaLogikal(dto);
  }
}
