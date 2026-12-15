import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as QRCode from 'qrcode';
import { StockPerfil } from './entities/stock-perfil.entity';
import { RetazoAluminio } from './entities/retazo-aluminio.entity';
import { buscarPerfilCatalogo } from '../modena/catalogos-extrusoras';

@Injectable()
export class PanolService {
  constructor(
    @InjectRepository(StockPerfil)
    private readonly stockRepo: Repository<StockPerfil>,
    @InjectRepository(RetazoAluminio)
    private readonly retazoRepo: Repository<RetazoAluminio>,
  ) {}

  private async obtenerTarifasEmpresa(companyId: string): Promise<{
    precioKgBase: number;
    cotizacionUsd: number;
    multiplicadoresColor: Record<string, number>;
  }> {
    try {
      const rows = await this.stockRepo.manager.query(
        `SELECT "precioKgAluminioBase", "cotizacionUsd", "multiplicadoresColor"
         FROM "config_precios_carpinteria"
         WHERE "companyId" = $1 LIMIT 1`,
        [companyId],
      );
      if (rows?.[0]) {
        return {
          precioKgBase: Number(rows[0].precioKgAluminioBase || 11500),
          cotizacionUsd: Math.max(1, Number(rows[0].cotizacionUsd || 1200)),
          multiplicadoresColor: rows[0].multiplicadoresColor || {},
        };
      }
    } catch {}
    return { precioKgBase: 11500, cotizacionUsd: 1200, multiplicadoresColor: {} };
  }

  private multColor(color: string, mapa: Record<string, number>): number {
    if (mapa?.[color] !== undefined) return Number(mapa[color]);
    const low = (color || '').toLowerCase();
    if (low.includes('folio') || low.includes('roble')) return 1.35;
    if (low.includes('texturado')) return 1.22;
    if (low.includes('negro')) return 1.18;
    if (low.includes('grafito') || low.includes('bronce')) return 1.15;
    if (low.includes('champagne')) return 1.12;
    if (low.includes('natural')) return 0.95;
    return 1.0;
  }

  listarBarras(companyId: string) {
    return this.stockRepo.find({ where: { companyId }, order: { codigoPerfil: 'ASC', colorAluminio: 'ASC' } });
  }

  listarRetazos(companyId: string, soloDisponibles = true) {
    if (!soloDisponibles) {
      return this.retazoRepo.find({ where: { companyId }, order: { estado: 'ASC', codigoPerfil: 'ASC', largoMm: 'DESC' } });
    }
    return this.retazoRepo.find({
      where: { companyId, disponible: true },
      order: { codigoPerfil: 'ASC', largoMm: 'DESC' },
    });
  }

  async obtenerValorizacionPanol(companyId: string) {
    const [barras, retazos, tarifas] = await Promise.all([
      this.stockRepo.find({ where: { companyId } }),
      this.retazoRepo.find({ where: { companyId } }),
      this.obtenerTarifasEmpresa(companyId),
    ]);

    let totalBarrasNuevas = 0;
    let stockCritico = 0;
    let metrosTotalesBarras = 0;
    let kgTotalesAluminioBarras = 0;
    let capitalBarrasArs = 0;

    let retazosDisponiblesCount = 0;
    let retazosReservadosCount = 0;
    let metrosRetazosDisponibles = 0;
    let kgTotalesRetazosUtiles = 0;
    let valorRecuperableRetazosArs = 0;

    const porExtrusora = new Map<
      string,
      { extrusora: string; barras: number; retazos: number; kgTotales: number; valorArs: number }
    >();

    for (const b of barras) {
      const qty = Math.max(0, Number(b.barrasDisponibles || 0));
      const minB = Math.max(0, Number(b.stockMinimoBarras ?? 2));
      if (qty <= minB) stockCritico++;

      const info = buscarPerfilCatalogo(b.codigoPerfil, b.lineaSistema || undefined);
      const largoM = Number(b.largoBarraMm || info?.largoBarraMm || 6000) / 1000;
      const kgM = Number(info?.pesoKgMetro ?? 0.85);
      const mult = this.multColor(b.colorAluminio, tarifas.multiplicadoresColor);
      const metros = qty * largoM;
      const kg = metros * kgM;
      const valor = kg * tarifas.precioKgBase * mult;

      totalBarrasNuevas += qty;
      metrosTotalesBarras += metros;
      kgTotalesAluminioBarras += kg;
      capitalBarrasArs += valor;

      const ext = info?.extrusora || 'ALUAR';
      const prev = porExtrusora.get(ext) || { extrusora: ext, barras: 0, retazos: 0, kgTotales: 0, valorArs: 0 };
      prev.barras += qty;
      prev.kgTotales += kg;
      prev.valorArs += valor;
      porExtrusora.set(ext, prev);
    }

    for (const r of retazos) {
      if (r.estado === 'RESERVADO') retazosReservadosCount++;
      if (!r.disponible && r.estado !== 'RESERVADO') continue;
      if (r.disponible) retazosDisponiblesCount++;

      const info = buscarPerfilCatalogo(r.codigoPerfil, r.lineaSistema || undefined);
      const largoM = Number(r.largoMm || 0) / 1000;
      const kgM = Number(info?.pesoKgMetro ?? 0.85);
      const mult = this.multColor(r.colorAluminio, tarifas.multiplicadoresColor);
      const kg = largoM * kgM;
      const valor = kg * tarifas.precioKgBase * mult;

      if (r.disponible) {
        metrosRetazosDisponibles += largoM;
        kgTotalesRetazosUtiles += kg;
        valorRecuperableRetazosArs += valor;
      }

      const ext = info?.extrusora || 'ALUAR';
      const prev = porExtrusora.get(ext) || { extrusora: ext, barras: 0, retazos: 0, kgTotales: 0, valorArs: 0 };
      prev.retazos += 1;
      prev.kgTotales += kg;
      prev.valorArs += valor;
      porExtrusora.set(ext, prev);
    }

    const r2 = (n: number) => Math.round(n * 100) / 100;
    const capitalTotalArs = r2(capitalBarrasArs + valorRecuperableRetazosArs);

    return {
      totalBarrasNuevas,
      stockCritico,
      retazosDisponibles: retazosDisponiblesCount,
      retazosReservados: retazosReservadosCount,
      metrosTotalesBarras: r2(metrosTotalesBarras),
      metrosRetazosDisponibles: r2(metrosRetazosDisponibles),
      kgTotalesAluminioBarras: r2(kgTotalesAluminioBarras),
      kgTotalesRetazosUtiles: r2(kgTotalesRetazosUtiles),
      capitalBarrasArs: Math.round(capitalBarrasArs),
      valorRecuperableRetazosArs: Math.round(valorRecuperableRetazosArs),
      capitalTotalArs: Math.round(capitalTotalArs),
      capitalTotalUsd: r2(capitalTotalArs / tarifas.cotizacionUsd),
      cotizacionUsd: tarifas.cotizacionUsd,
      detallePorExtrusora: Array.from(porExtrusora.values()).map((x) => ({
        ...x,
        kgTotales: r2(x.kgTotales),
        valorArs: Math.round(x.valorArs),
      })),
    };
  }

  async ajustarBarra(
    companyId: string,
    dto: {
      codigoPerfil: string;
      colorAluminio: string;
      deltaBarras: number;
      ubicacionRack?: string;
      largoBarraMm?: number;
      largoAlternativoMm?: number | null;
      stockMinimoBarras?: number;
      lineaSistema?: string;
    },
  ) {
    let item = await this.stockRepo.findOne({
      where: { companyId, codigoPerfil: dto.codigoPerfil, colorAluminio: dto.colorAluminio },
    });
    const info = buscarPerfilCatalogo(dto.codigoPerfil, dto.lineaSistema);
    if (!item) {
      item = this.stockRepo.create({
        companyId,
        codigoPerfil: dto.codigoPerfil,
        colorAluminio: dto.colorAluminio,
        barrasDisponibles: 0,
        largoBarraMm: dto.largoBarraMm ?? info?.largoBarraMm ?? 6000,
        largoAlternativoMm: dto.largoAlternativoMm ?? null,
        stockMinimoBarras: dto.stockMinimoBarras ?? 2,
        lineaSistema: dto.lineaSistema ?? info?.linea ?? null,
        ubicacionRack: dto.ubicacionRack ?? 'Rack General',
      });
    }
    item.barrasDisponibles = Math.max(0, item.barrasDisponibles + Number(dto.deltaBarras || 0));
    if (dto.ubicacionRack) item.ubicacionRack = dto.ubicacionRack;
    if (dto.largoBarraMm) item.largoBarraMm = Number(dto.largoBarraMm);
    if (dto.largoAlternativoMm !== undefined) item.largoAlternativoMm = dto.largoAlternativoMm;
    if (dto.stockMinimoBarras !== undefined) item.stockMinimoBarras = Math.max(0, Number(dto.stockMinimoBarras));
    if (dto.lineaSistema) item.lineaSistema = dto.lineaSistema;
    return this.stockRepo.save(item);
  }

  async actualizarStockConfig(
    companyId: string,
    id: string,
    dto: { ubicacionRack?: string; stockMinimoBarras?: number; largoBarraMm?: number; largoAlternativoMm?: number | null },
  ) {
    const item = await this.stockRepo.findOne({ where: { id, companyId } });
    if (!item) throw new NotFoundException('Registro de stock no encontrado');
    if (dto.ubicacionRack !== undefined) item.ubicacionRack = dto.ubicacionRack;
    if (dto.stockMinimoBarras !== undefined) item.stockMinimoBarras = Math.max(0, Number(dto.stockMinimoBarras));
    if (dto.largoBarraMm !== undefined && dto.largoBarraMm >= 1000) item.largoBarraMm = Math.round(dto.largoBarraMm);
    if (dto.largoAlternativoMm !== undefined) item.largoAlternativoMm = dto.largoAlternativoMm;
    return this.stockRepo.save(item);
  }

  async registrarRetazo(
    companyId: string,
    dto: {
      codigoPerfil: string;
      colorAluminio: string;
      largoMm: number;
      ubicacionRack?: string;
      obraOrigenId?: string;
      lineaSistema?: string;
      observaciones?: string;
    },
  ) {
    const info = buscarPerfilCatalogo(dto.codigoPerfil, dto.lineaSistema);
    const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
    const codigoRetazo = `RET-${dto.codigoPerfil}-${Math.round(dto.largoMm)}-${sufijo}`;
    const retazo = this.retazoRepo.create({
      companyId,
      codigoRetazo,
      codigoPerfil: dto.codigoPerfil,
      colorAluminio: dto.colorAluminio,
      largoMm: Math.round(dto.largoMm),
      ubicacionRack: dto.ubicacionRack ?? 'Cajón Retazos',
      obraOrigenId: dto.obraOrigenId ?? null,
      lineaSistema: dto.lineaSistema ?? info?.linea ?? null,
      observaciones: dto.observaciones ?? null,
      estado: 'DISPONIBLE',
      disponible: true,
    });
    return this.retazoRepo.save(retazo);
  }

  async registrarRetazosMasivos(
    companyId: string,
    items: Array<{
      codigoPerfil: string;
      colorAluminio: string;
      largoMm: number;
      ubicacionRack?: string;
      obraOrigenId?: string;
      lineaSistema?: string;
    }>,
  ) {
    const creados: RetazoAluminio[] = [];
    for (const it of items || []) {
      if (!it.codigoPerfil || Number(it.largoMm || 0) < 250) continue;
      creados.push(await this.registrarRetazo(companyId, it));
    }
    return { registrados: creados.length, items: creados };
  }

  async buscarPorCodigo(companyId: string, codigoRetazo: string) {
    const item = await this.retazoRepo.findOne({ where: { companyId, codigoRetazo } });
    if (!item) throw new NotFoundException(`Retazo ${codigoRetazo} no encontrado`);
    const info = buscarPerfilCatalogo(item.codigoPerfil, item.lineaSistema || undefined);
    return {
      ...item,
      descripcionPerfil: info?.descripcion || `Perfil ${item.codigoPerfil}`,
      pesoKgEstimado: Math.round((item.largoMm / 1000) * (info?.pesoKgMetro ?? 0.8) * 100) / 100,
    };
  }

  async buscarMatchParaCorte(
    companyId: string,
    dto: { codigoPerfil?: string; colorAluminio?: string; medidaRequeridaMm: number; kerfMm?: number },
  ) {
    const medida = Math.max(50, Math.round(Number(dto.medidaRequeridaMm || 0)));
    const kerf = Math.max(0, Math.round(Number(dto.kerfMm ?? 4)));
    const todos = await this.retazoRepo.find({ where: { companyId, disponible: true } });

    const matches = todos
      .filter((r) => {
        if (dto.codigoPerfil && r.codigoPerfil.toLowerCase() !== dto.codigoPerfil.trim().toLowerCase()) return false;
        if (
          dto.colorAluminio &&
          dto.colorAluminio !== 'TODOS' &&
          r.colorAluminio.toLowerCase() !== dto.colorAluminio.trim().toLowerCase()
        ) {
          return false;
        }
        return r.largoMm >= medida;
      })
      .map((r) => {
        const sobranteMm = r.largoMm - medida;
        const sobranteNetoConCorteMm = Math.max(0, r.largoMm - medida - (sobranteMm > 0 ? kerf : 0));
        return {
          ...r,
          sobranteMm,
          sobranteNetoConCorteMm,
          aprovechamientoPct: Math.round((medida / Math.max(1, r.largoMm)) * 1000) / 10,
          clasificacion:
            sobranteMm === 0
              ? 'CALCE EXACTO'
              : sobranteMm <= 250
                ? 'ÓPTIMO (cero retazo)'
                : 'APROVECHABLE (deja retazo)',
        };
      })
      .sort((a, b) => a.sobranteMm - b.sobranteMm);

    return {
      medidaRequeridaMm: medida,
      totalCoincidencias: matches.length,
      mejorMatch: matches[0] ?? null,
      coincidencias: matches.slice(0, 25),
    };
  }

  async cambiarEstadoRetazo(
    companyId: string,
    id: string,
    estado: 'DISPONIBLE' | 'RESERVADO' | 'CONSUMIDO',
    obraId?: string | null,
  ) {
    const r = await this.retazoRepo.findOne({ where: { id, companyId } });
    if (!r) throw new NotFoundException('Retazo no encontrado');
    r.estado = estado;
    r.disponible = estado === 'DISPONIBLE';
    if (estado === 'RESERVADO') r.obraReservadaId = obraId ?? null;
    if (estado === 'CONSUMIDO') r.obraConsumidaId = obraId ?? null;
    if (estado === 'DISPONIBLE') r.obraReservadaId = null;
    return this.retazoRepo.save(r);
  }

  async reservarRetazosParaObra(companyId: string, retazoIds: string[], obraId: string) {
    if (!retazoIds?.length) return { reservados: 0 };
    const rows = await this.retazoRepo.find({ where: { companyId, disponible: true } });
    const target = rows.filter((r) => retazoIds.includes(r.id));
    for (const r of target) {
      r.estado = 'RESERVADO';
      r.disponible = false;
      r.obraReservadaId = obraId;
    }
    await this.retazoRepo.save(target);
    return { reservados: target.length };
  }

  async liberarRetazosObra(companyId: string, obraId: string) {
    const rows = await this.retazoRepo.find({ where: { companyId, obraReservadaId: obraId, estado: 'RESERVADO' } });
    for (const r of rows) {
      r.estado = 'DISPONIBLE';
      r.disponible = true;
      r.obraReservadaId = null;
    }
    await this.retazoRepo.save(rows);
    return { liberados: rows.length };
  }

  async marcarRetazosConsumidos(companyId: string, ids: string[], obraConsumidaId?: string) {
    if (!ids.length) return;
    await this.retazoRepo
      .createQueryBuilder()
      .update(RetazoAluminio)
      .set({
        disponible: false,
        estado: 'CONSUMIDO',
        obraConsumidaId: obraConsumidaId ?? null,
      })
      .where('companyId = :companyId AND id IN (:...ids)', { companyId, ids })
      .execute();
  }

  async generarHtmlEtiquetasRetazos(companyId: string, codigoPerfil?: string) {
    const retazos = await this.retazoRepo.find({
      where: codigoPerfil ? { companyId, codigoPerfil, disponible: true } : { companyId, disponible: true },
      order: { codigoPerfil: 'ASC', largoMm: 'DESC' },
      take: 60,
    });
    const cards: string[] = [];
    for (const r of retazos) {
      const qrDataUrl = await QRCode.toDataURL(`RET:${r.codigoRetazo}`, { width: 92, margin: 1 });
      const info = buscarPerfilCatalogo(r.codigoPerfil, r.lineaSistema || undefined);
      const pct = Math.min(100, Math.round((r.largoMm / (info?.largoBarraMm || 6000)) * 100));
      cards.push(`
        <div class="label">
          <div class="top">
            <span class="badge">${r.codigoRetazo}</span>
            <span class="rack">${r.ubicacionRack || 'Rack Retazos'}</span>
          </div>
          <div class="body">
            <div>
              <div class="code">${r.codigoPerfil} · ${r.largoMm} mm</div>
              <div class="desc">${info?.descripcion || 'Perfil Aluminio'}</div>
              <div class="meta">${r.colorAluminio} · ${pct}% de barra (${info?.extrusora || 'ALUAR'})</div>
            </div>
            <img src="${qrDataUrl}" alt="QR ${r.codigoRetazo}" />
          </div>
        </div>
      `);
    }
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Etiquetas QR de Retazos — Pañol</title>
<style>
  body { font-family: Arial, sans-serif; margin: 14px; color: #1e293b; }
  .toolbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
  .grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; }
  .label { border:1.5px solid #06305c; border-radius:6px; padding:8px; page-break-inside:avoid; }
  .top { display:flex; justify-content:space-between; font-size:10px; border-bottom:1px solid #cbd5e1; padding-bottom:4px; margin-bottom:6px; }
  .badge { font-family:monospace; font-weight:700; color:#06305c; }
  .rack { background:#ecfdf5; color:#047857; padding:1px 5px; border-radius:4px; font-weight:700; }
  .body { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .code { font-size:14px; font-weight:800; color:#0f172a; font-family:monospace; }
  .desc { font-size:10px; color:#334155; margin:2px 0; }
  .meta { font-size:9.5px; color:#64748b; }
  img { width:72px; height:72px; flex-shrink:0; }
  @media print { .toolbar { display:none; } }
</style>
</head>
<body>
  <div class="toolbar">
    <strong>Banco de Retazos (${retazos.length} etiquetas QR)</strong>
    <button onclick="window.print()" style="padding:6px 14px;background:#06305c;color:#fff;border:0;border-radius:5px;cursor:pointer;">Imprimir / Guardar PDF</button>
  </div>
  <div class="grid">${cards.join('') || '<p>No hay retazos disponibles para etiquetar.</p>'}</div>
</body>
</html>`;
  }
}
