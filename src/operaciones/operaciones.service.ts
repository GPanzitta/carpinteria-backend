import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgendaObra } from './entities/agenda-obra.entity';
import { CompraMaterial } from './entities/compra-material.entity';
import { GastoCarpinteria } from './entities/gasto-carpinteria.entity';
import { HerramientaCarpinteria } from './entities/herramienta-carpinteria.entity';
import { ObrasService } from '../obras/obras.service';
import { PanolService } from '../panol/panol.service';
import { PERFILES_MAP } from '../modena/modena.catalogo';
import type { ResultadoOptimizacionObra } from '../optimizador/optimizador-corte.util';

@Injectable()
export class OperacionesService {
  constructor(
    @InjectRepository(AgendaObra)
    private readonly agendaRepo: Repository<AgendaObra>,
    @InjectRepository(CompraMaterial)
    private readonly compraRepo: Repository<CompraMaterial>,
    @InjectRepository(GastoCarpinteria)
    private readonly gastoRepo: Repository<GastoCarpinteria>,
    @InjectRepository(HerramientaCarpinteria)
    private readonly herRepo: Repository<HerramientaCarpinteria>,
    private readonly obrasService: ObrasService,
    private readonly panolService: PanolService,
  ) {}

  // --- Agenda de Medición y Colocación + Ruta Google Maps ---
  listarAgenda(companyId: string) {
    return this.agendaRepo.find({ where: { companyId }, order: { fecha: 'ASC', franjaHoraria: 'ASC' } });
  }

  crearAgenda(companyId: string, dto: Partial<AgendaObra>) {
    return this.agendaRepo.save(this.agendaRepo.create({ ...dto, companyId }));
  }

  async actualizarEstadoAgenda(companyId: string, id: string, estado: AgendaObra['estado']) {
    const item = await this.agendaRepo.findOne({ where: { id, companyId } });
    if (!item) throw new NotFoundException('Turno de agenda no encontrado');
    item.estado = estado;
    return this.agendaRepo.save(item);
  }

  async generarRutaGoogleMaps(companyId: string, fecha: string, origen = 'Av. Lafuente 67, CABA') {
    const turnos = await this.agendaRepo.find({ where: { companyId, fecha } });
    const pendientes = turnos.filter((t) => t.estado !== 'COMPLETADA');
    const paradas = pendientes.map((t) => `${t.direccion} (${t.clienteNombre})`).filter(Boolean);
    const destinos = pendientes.map((t) => encodeURIComponent(t.direccion)).join('/');
    const url = pendientes.length
      ? `https://www.google.com/maps/dir/${encodeURIComponent(origen)}/${destinos}`
      : `https://www.google.com/maps/search/${encodeURIComponent(origen)}`;
    return { fecha, origen, cantidadParadas: paradas.length, paradas, urlGoogleMaps: url };
  }

  // --- Compras Inteligentes por Faltantes + Recepción al Pañol ---
  listarCompras(companyId: string) {
    return this.compraRepo.find({ where: { companyId }, order: { createdAt: 'DESC' } });
  }

  async generarOcPorFaltantes(companyId: string, obraId: string, proveedorNombre = 'Distribuidora Aluar Oficial') {
    const obra = await this.obrasService.obtenerObra(companyId, obraId);
    const opt = (obra.resumenOptimizacionJson as ResultadoOptimizacionObra | null) ?? (await this.obrasService.optimizarObra(companyId, obraId));
    const stock = await this.panolService.listarBarras(companyId);
    const cfg = await this.obrasService.obtenerOCrearConfigPrecios(companyId);

    const items: CompraMaterial['itemsJson'] = [];
    let totalEstimado = 0;

    for (const g of opt.grupos ?? []) {
      const enStock = stock.find((s) => s.codigoPerfil === g.codigoPerfil && s.colorAluminio === g.colorAluminio);
      const disp = enStock ? enStock.barrasDisponibles : 0;
      const faltantes = Math.max(0, g.barrasNuevas - disp);
      if (faltantes > 0) {
        items.push({
          codigoPerfil: g.codigoPerfil,
          descripcion: g.descripcionPerfil,
          colorAluminio: g.colorAluminio,
          barrasSolicitadas: faltantes,
        });
        const perfilInfo = PERFILES_MAP.get(g.codigoPerfil);
        const kgBarra = ((perfilInfo?.pesoKgMetro ?? 0.8) * 6);
        totalEstimado += kgBarra * Number(cfg.precioKgAluminioBase) * faltantes;
      }
    }

    if (!items.length) {
      return { ok: true, sinFaltantes: true, mensaje: 'Tenés stock suficiente en pañol para toda la obra.' };
    }

    const count = await this.compraRepo.count({ where: { companyId } });
    const oc = this.compraRepo.create({
      companyId,
      codigoOc: `OC-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`,
      proveedorNombre,
      obraId: obra.id,
      estado: 'PENDIENTE',
      itemsJson: items,
      totalEstimado: Math.round(totalEstimado * 100) / 100,
    });
    return this.compraRepo.save(oc);
  }

  async recibirOcEnPanol(companyId: string, ocId: string) {
    const oc = await this.compraRepo.findOne({ where: { id: ocId, companyId } });
    if (!oc) throw new NotFoundException('Orden de Compra no encontrada');
    if (oc.estado === 'RECIBIDA') throw new BadRequestException('Esta OC ya fue recibida en el pañol.');

    for (const it of oc.itemsJson ?? []) {
      await this.panolService.ajustarBarra(companyId, {
        codigoPerfil: it.codigoPerfil,
        colorAluminio: it.colorAluminio,
        deltaBarras: it.barrasSolicitadas,
      });
    }
    oc.estado = 'RECIBIDA';
    oc.recibidaEl = new Date();
    return this.compraRepo.save(oc);
  }

  async pagarOc(companyId: string, ocId: string) {
    const oc = await this.compraRepo.findOne({ where: { id: ocId, companyId } });
    if (!oc) throw new NotFoundException('Orden de Compra no encontrada');
    oc.pagada = true;
    return this.compraRepo.save(oc);
  }

  // --- Gastos de Carpintería ---
  listarGastos(companyId: string) {
    return this.gastoRepo.find({ where: { companyId }, order: { createdAt: 'DESC' } });
  }

  crearGasto(companyId: string, dto: Partial<GastoCarpinteria>) {
    return this.gastoRepo.save(
      this.gastoRepo.create({
        ...dto,
        companyId,
        fecha: dto.fecha ?? new Date().toISOString().slice(0, 10),
      }),
    );
  }

  // --- Herramientas de Taller y Obra ---
  async listarHerramientas(companyId: string) {
    let rows = await this.herRepo.find({ where: { companyId }, order: { codigo: 'ASC' } });
    if (rows.length === 0) {
      rows = await this.herRepo.save([
        this.herRepo.create({ companyId, codigo: 'HER-01', nombre: 'Tronzadora Doble Cabezal 45°/90°', tipo: 'Corte Aluminio', estado: 'OPERATIVA', responsable: 'Sector Corte' }),
        this.herRepo.create({ companyId, codigo: 'HER-02', nombre: 'Punzonadora Neumática Módena', tipo: 'Mecanizado', estado: 'OPERATIVA', responsable: 'Banco 1' }),
        this.herRepo.create({ companyId, codigo: 'HER-03', nombre: 'Fresadora Copiadora de Cerraduras', tipo: 'Mecanizado', estado: 'OPERATIVA', responsable: 'Banco 2' }),
        this.herRepo.create({ companyId, codigo: 'HER-04', nombre: 'Kit Rotomartillo + Ventosas Colocación', tipo: 'Obra', estado: 'EN_OBRA', responsable: 'Equipo Instalación 1' }),
      ]);
    }
    return rows;
  }

  crearHerramienta(companyId: string, dto: Partial<HerramientaCarpinteria>) {
    return this.herRepo.save(this.herRepo.create({ ...dto, companyId }));
  }

  async cambiarEstadoHerramienta(companyId: string, id: string, estado: HerramientaCarpinteria['estado']) {
    const h = await this.herRepo.findOne({ where: { id, companyId } });
    if (!h) throw new NotFoundException('Herramienta no encontrada');
    h.estado = estado;
    return this.herRepo.save(h);
  }
}
