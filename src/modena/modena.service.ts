import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PerfilAluminio } from './entities/perfil-aluminio.entity';
import { AccesorioAluminio } from './entities/accesorio-aluminio.entity';
import { VidrioCarpinteria } from './entities/vidrio-carpinteria.entity';
import { CalculoAberturaInput, calcularDespieceModena } from './motor-modena.util';
import { calcularIngenieriaLogikal, type IngenieriaLogikalInput } from './ingenieria-logikal.util';
import { ACCESORIOS_MODENA_OFICIAL, PERFILES_MODENA_OFICIAL } from './modena.catalogo';
import {
  buscarPerfilCatalogo,
  CATALOGO_LINEAS_EXTRUSORAS,
  EXTRUSORAS_CATALOGO,
  MAPA_SISTEMAS_PERFILES,
  PERFILES_EXTRUSORAS_EXTRA,
  obtenerRolesSistema,
} from './catalogos-extrusoras';
import { generarDxfAbertura, type DxfAberturaInput } from './dxf-export.util';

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
    const existentes = await this.perfilRepo.find({
      where: { companyId },
      select: ['id', 'codigo', 'linea'],
    });
    const keysExistentes = new Set(existentes.map((r) => `${r.linea || 'MODENA'}::${r.codigo}`));

    const catalogoCompleto = [
      ...PERFILES_MODENA_OFICIAL.map((p) => ({
        codigo: p.codigo,
        descripcion: p.descripcion,
        pesoKgMetro: p.pesoKgMetro,
        largoBarraMm: p.largoBarraMm,
        categoria: p.categoria,
        linea: 'MODENA',
        extrusora: 'ALUAR',
      })),
      ...PERFILES_EXTRUSORAS_EXTRA,
    ];

    const faltantes = catalogoCompleto.filter((p) => !keysExistentes.has(`${p.linea}::${p.codigo}`));
    if (faltantes.length > 0) {
      await this.perfilRepo.save(
        faltantes.map((p) =>
          this.perfilRepo.create({
            companyId,
            extrusora: p.extrusora,
            codigo: p.codigo,
            descripcion: p.descripcion,
            pesoKgMetro: p.pesoKgMetro,
            largoBarraMm: p.largoBarraMm,
            categoria: p.categoria,
            linea: p.linea,
            activo: true,
          }),
        ),
        { chunk: 100 },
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

  async listarPerfiles(companyId: string, filtros?: { linea?: string; extrusora?: string }) {
    await this.asegurarPerfilesEmpresa(companyId);
    const where: any = { companyId, activo: true };
    if (filtros?.linea && filtros.linea !== 'TODAS') where.linea = filtros.linea.toUpperCase();
    if (filtros?.extrusora && filtros.extrusora !== 'TODAS') where.extrusora = filtros.extrusora.toUpperCase();
    return this.perfilRepo.find({ where, order: { extrusora: 'ASC', linea: 'ASC', codigo: 'ASC' } });
  }

  obtenerCatalogosExtrusoras() {
    return {
      extrusoras: EXTRUSORAS_CATALOGO,
      lineas: Object.values(CATALOGO_LINEAS_EXTRUSORAS),
      rolesPorLinea: MAPA_SISTEMAS_PERFILES,
    };
  }

  async actualizarPerfil(
    companyId: string,
    codigo: string,
    dto: { precioKgOverride?: number | null; largoBarraMm?: number; linea?: string },
  ) {
    await this.asegurarPerfilesEmpresa(companyId);
    const where: any = dto.linea ? { companyId, codigo, linea: dto.linea } : { companyId, codigo };
    const item = await this.perfilRepo.findOne({ where });
    if (!item) throw new NotFoundException(`Perfil ${codigo} no encontrado`);
    if (dto.precioKgOverride !== undefined) item.precioKgOverride = dto.precioKgOverride;
    if (dto.largoBarraMm !== undefined) item.largoBarraMm = dto.largoBarraMm;
    return this.perfilRepo.save(item);
  }

  private parseCsvFilas(csvTexto: string) {
    const lines = String(csvTexto || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return [];
    const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
    const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase());
    const hasHeader = headers.some((h) => h.includes('cod') || h.includes('precio') || h.includes('barra') || h.includes('desc'));
    const startIdx = hasHeader ? 1 : 0;
    const out: any[] = [];
    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (!cols[0]) continue;
      if (hasHeader) {
        const row: any = {};
        headers.forEach((h, idx) => {
          const val = cols[idx];
          if (h.includes('cod')) row.codigo = val;
          else if (h.includes('desc')) row.descripcion = val;
          else if (h.includes('extrus')) row.extrusora = val;
          else if (h.includes('lin')) row.linea = val;
          else if (h.includes('peso') || h.includes('kg/m') || h.includes('kgm')) row.pesoKgMetro = Number(String(val || '').replace(',', '.'));
          else if (h.includes('largo') || h.includes('barra_mm')) row.largoBarraMm = Number(val || 6000);
          else if (h.includes('metro') || h.includes('$/m')) row.precioMetro = Number(String(val || '').replace(',', '.'));
          else if (h.includes('barra')) row.precioBarra = Number(String(val || '').replace(',', '.'));
          else if (h.includes('precio') || h.includes('kg') || h.includes('valor')) row.precioKg = Number(String(val || '').replace(',', '.'));
        });
        if (row.codigo) out.push(row);
      } else {
        out.push({
          codigo: cols[0],
          descripcion: cols[1] || undefined,
          precioKg: Number(String(cols[2] || '').replace(',', '.')),
          linea: cols[3] || undefined,
        });
      }
    }
    return out;
  }

  async importarPerfilesMasivo(
    companyId: string,
    dto: {
      dryRun?: boolean;
      monedaOrigen?: 'ARS' | 'USD';
      cotizacionUsd?: number;
      filas?: Array<{
        codigo: string;
        descripcion?: string;
        extrusora?: string;
        linea?: string;
        pesoKgMetro?: number;
        largoBarraMm?: number;
        precioKg?: number;
        precioBarra?: number;
        precioMetro?: number;
      }>;
      csvTexto?: string;
    },
  ) {
    await this.asegurarPerfilesEmpresa(companyId);
    const filasIn = dto.filas?.length ? dto.filas : dto.csvTexto ? this.parseCsvFilas(dto.csvTexto) : [];
    const tc = dto.monedaOrigen === 'USD' ? Math.max(1, Number(dto.cotizacionUsd || 1200)) : 1;
    const existentes = await this.perfilRepo.find({ where: { companyId } });
    const byKey = new Map<string, PerfilAluminio>();
    const byCode = new Map<string, PerfilAluminio>();
    for (const e of existentes) {
      byKey.set(`${(e.linea || 'MODENA').toUpperCase()}::${e.codigo.toUpperCase()}`, e);
      if (!byCode.has(e.codigo.toUpperCase())) byCode.set(e.codigo.toUpperCase(), e);
    }

    const detalle: any[] = [];
    const aGuardar: PerfilAluminio[] = [];
    let coincidencias = 0;
    let nuevos = 0;
    let sinPrecio = 0;

    for (const raw of filasIn) {
      const cod = String(raw.codigo || '').trim();
      if (!cod) continue;
      const linUp = raw.linea ? String(raw.linea).trim().toUpperCase() : '';
      const existente = (linUp ? byKey.get(`${linUp}::${cod.toUpperCase()}`) : undefined) || byCode.get(cod.toUpperCase());
      const kgM = Number(raw.pesoKgMetro || existente?.pesoKgMetro || 0.85);
      const largoMm = Number(raw.largoBarraMm || existente?.largoBarraMm || 6000);

      let nuevoPrecioKg: number | null = null;
      if (raw.precioKg !== undefined && Number(raw.precioKg) > 0) {
        nuevoPrecioKg = Number(raw.precioKg) * tc;
      } else if (raw.precioBarra !== undefined && Number(raw.precioBarra) > 0 && kgM > 0) {
        nuevoPrecioKg = (Number(raw.precioBarra) * tc) / (kgM * (largoMm / 1000));
      } else if (raw.precioMetro !== undefined && Number(raw.precioMetro) > 0 && kgM > 0) {
        nuevoPrecioKg = (Number(raw.precioMetro) * tc) / kgM;
      }
      if (nuevoPrecioKg === null || !Number.isFinite(nuevoPrecioKg)) {
        sinPrecio++;
        detalle.push({ codigo: cod, linea: linUp || existente?.linea || '-', accion: 'OMITIDO_SIN_PRECIO' });
        continue;
      }
      nuevoPrecioKg = Math.round(nuevoPrecioKg * 100) / 100;

      if (existente) {
        coincidencias++;
        const ant = existente.precioKgOverride !== null ? Number(existente.precioKgOverride) : null;
        const variacionPct = ant && ant > 0 ? Math.round(((nuevoPrecioKg - ant) / ant) * 1000) / 10 : null;
        detalle.push({
          codigo: existente.codigo,
          descripcion: raw.descripcion || existente.descripcion,
          extrusora: existente.extrusora,
          linea: existente.linea,
          precioAnterior: ant,
          precioNuevo: nuevoPrecioKg,
          variacionPct,
          accion: 'ACTUALIZAR',
        });
        if (!dto.dryRun) {
          existente.precioKgOverride = nuevoPrecioKg;
          if (raw.descripcion) existente.descripcion = raw.descripcion;
          if (raw.largoBarraMm && raw.largoBarraMm >= 1000) existente.largoBarraMm = Math.round(raw.largoBarraMm);
          aGuardar.push(existente);
        }
      } else {
        nuevos++;
        const lineaNueva = linUp || 'CUSTOM';
        const extNueva = (raw.extrusora || 'CUSTOM').toUpperCase();
        detalle.push({
          codigo: cod,
          descripcion: raw.descripcion || `Perfil ${cod}`,
          extrusora: extNueva,
          linea: lineaNueva,
          precioAnterior: null,
          precioNuevo: nuevoPrecioKg,
          variacionPct: null,
          accion: 'CREAR',
        });
        if (!dto.dryRun) {
          const creado = this.perfilRepo.create({
            companyId,
            codigo: cod,
            descripcion: raw.descripcion || `Perfil ${cod}`,
            extrusora: extNueva,
            linea: lineaNueva,
            categoria: 'MARCO',
            pesoKgMetro: kgM,
            largoBarraMm: largoMm,
            precioKgOverride: nuevoPrecioKg,
            activo: true,
          });
          aGuardar.push(creado);
        }
      }
    }

    if (!dto.dryRun && aGuardar.length > 0) {
      await this.perfilRepo.save(aGuardar, { chunk: 100 });
    }

    return {
      aplicada: !dto.dryRun,
      totalLeidas: filasIn.length,
      coincidencias,
      nuevos,
      sinPrecio,
      guardados: !dto.dryRun ? aGuardar.length : 0,
      detalle,
    };
  }

  generarDxfSingle(dto: DxfAberturaInput): string {
    return generarDxfAbertura(dto);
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
   * Calcula uniones modulares adaptadas a la extrusora y línea elegida.
   */
  calcularAcopleCompuesto(dto: {
    modulos: CalculoAberturaInput[];
    codigoAcople: '6213' | '6261' | '6262' | '6265' | string;
    altoUnionMm: number;
    lineaSistema?: string;
  }) {
    const linea = dto.lineaSistema || dto.modulos?.[0]?.lineaSistema || 'MODENA';
    const roles = obtenerRolesSistema(linea);
    const codMap: Record<string, string> = {
      '6213': roles.acoplePlano,
      '6261': roles.acopleColumna,
      '6262': roles.acople90,
      '6265': roles.acople135,
    };
    const codigoReal = codMap[dto.codigoAcople] ?? dto.codigoAcople;
    const despieces = (dto.modulos || []).map((m) => calcularDespieceModena({ ...m, lineaSistema: m.lineaSistema || linea }));
    const cantAcoples = Math.max(1, despieces.length - 1);
    const perfilAcople = buscarPerfilCatalogo(codigoReal, linea);
    const pesoAcopleKg = Math.round(((dto.altoUnionMm / 1000) * (perfilAcople?.pesoKgMetro ?? 0.5) * cantAcoples) * 100) / 100;
    return {
      lineaSistema: linea,
      codigoAcople: codigoReal,
      descripcionAcople: perfilAcople?.descripcion ?? `Acople ${codigoReal}`,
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
