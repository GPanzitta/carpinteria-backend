import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Company } from '../companies/entities/company.entity';
import { Customer } from '../customers/entities/customer.entity';
import { User } from '../auth/entities/user.entity';
import { Obra } from '../obras/entities/obra.entity';
import { ObrasService } from '../obras/obras.service';
import { AgendaObra } from '../operaciones/entities/agenda-obra.entity';
import { EventsService } from '../events/events.service';
import {
  bloquearNumeracion,
  ordenarPorCorrelativo,
  siguienteCorrelativo,
} from '../common/numeracion.util';
import { SolicitudServicioCarpinteria } from './entities/solicitud-servicio.entity';
import {
  AceptarSolicitudServicioDto,
  AgendarDesdePedidoDto,
  CrearObraDesdePedidoDto,
  CrearSolicitudServicioPublicaDto,
  ListarSolicitudesQueryDto,
  RechazarSolicitudServicioDto,
} from './dto/solicitud-servicio.dto';
import {
  clienteDesdeSolicitud,
  CoincidenciaClienteView,
  motivosCoincidenciaCliente,
  normalizarDocumento,
  normalizarEmail,
  normalizarTextoComparacion,
  prefijoPedidoWeb,
  ROTULOS_TIPO_TRABAJO,
  sanitizarFotosPublicas,
  ultimosDigitosTelefono,
} from './solicitud-servicio.util';

export interface BandejaPedidosWebResponse {
  items: SolicitudServicioCarpinteria[];
  total: number;
  pagina: number;
  porPagina: number;
  nuevos: number;
}

@Injectable()
export class SolicitudesServicioService {
  constructor(
    @InjectRepository(SolicitudServicioCarpinteria)
    private readonly repo: Repository<SolicitudServicioCarpinteria>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    @InjectRepository(AgendaObra)
    private readonly agendaRepo: Repository<AgendaObra>,
    private readonly dataSource: DataSource,
    private readonly obrasService: ObrasService,
    private readonly events: EventsService,
  ) {}

  /**
   * Alta pública desde `/pedir-servicio`. NO genera `Obra` ni presupuesto
   * automático: guarda el pedido en `solicitudes_servicio_carpinteria` con
   * correlativo `PW-YYYY-NNNN` y avisa en vivo al ERP.
   */
  async crearPublica(dto: CrearSolicitudServicioPublicaDto) {
    const telefono = dto.telefono?.trim() || null;
    const email = dto.email?.trim() || null;
    if (!telefono && !email) {
      throw new BadRequestException(
        'Dejanos un teléfono/WhatsApp o correo electrónico para poder responderte.',
      );
    }

    const empresa = dto.companyId
      ? await this.companyRepo.findOne({ where: { id: dto.companyId } })
      : (await this.companyRepo.find({ take: 1 }))[0] ?? null;

    if (!empresa) {
      throw new NotFoundException('No hay empresa configurada para recibir pedidos web.');
    }

    const fotos = sanitizarFotosPublicas([...(dto.fotos ?? []), ...(dto.fotosObra ?? [])]);
    const tipoTrabajo = (dto.tipoTrabajo || 'REPARACION').trim().toUpperCase();
    const titulo =
      dto.titulo?.trim() ||
      ROTULOS_TIPO_TRABAJO[tipoTrabajo] ||
      'Solicitud de servicio técnico';

    const prefijo = prefijoPedidoWeb();
    const guardada = await this.dataSource.transaction(async (em) => {
      await bloquearNumeracion(em, `pw:${empresa.id}:${prefijo}`);
      const ultima = await ordenarPorCorrelativo(
        em
          .getRepository(SolicitudServicioCarpinteria)
          .createQueryBuilder('s')
          .where('s.companyId = :companyId', { companyId: empresa.id })
          .andWhere('s.numero LIKE :prefijo', { prefijo: `${prefijo}%` }),
        's.numero',
      ).getOne();

      const numero = siguienteCorrelativo(prefijo, ultima?.numero);
      const entidad = em.getRepository(SolicitudServicioCarpinteria).create({
        companyId: empresa.id,
        numero,
        estado: 'nuevo',
        clienteNombre: dto.clienteNombre.trim(),
        telefono,
        email,
        documento: dto.documento?.trim() || null,
        condicionIva: dto.condicionIva?.trim() || null,
        direccion: dto.direccion?.trim() || null,
        localidad: dto.localidad?.trim() || null,
        referenciaAcceso: dto.referenciaAcceso?.trim() || null,
        tipoTrabajo,
        titulo,
        descripcion: dto.descripcion.trim(),
        tipologia: dto.tipologia?.trim() || null,
        lineaSistema: dto.lineaSistema?.trim() || null,
        colorAluminio: dto.colorAluminio?.trim() || null,
        tipoVidrio: dto.tipoVidrio?.trim() || null,
        anchoMm: dto.anchoMm ? Math.round(dto.anchoMm) : null,
        altoMm: dto.altoMm ? Math.round(dto.altoMm) : null,
        cantidad: Math.max(1, Math.round(dto.cantidad || 1)),
        urgencia: (dto.urgencia || 'NORMAL').trim().toUpperCase(),
        franjaHoraria: dto.franjaHoraria?.trim() || null,
        diasDisponibles: dto.diasDisponibles?.trim() || null,
        fotosJson: fotos.length ? fotos : null,
      });
      return em.getRepository(SolicitudServicioCarpinteria).save(entidad);
    });

    this.events.emit(
      empresa.id,
      'pedidoWeb',
      `Nuevo Pedido Web ${guardada.numero} de ${guardada.clienteNombre}`,
      {
        id: guardada.id,
        numero: guardada.numero,
        accion: 'nuevo',
        clienteNombre: guardada.clienteNombre,
        tipoTrabajo: guardada.tipoTrabajo,
      },
    );

    return {
      ok: true,
      id: guardada.id,
      numero: guardada.numero,
      estado: guardada.estado,
      tipoTrabajo: guardada.tipoTrabajo,
      titulo: guardada.titulo,
      clienteNombre: guardada.clienteNombre,
      localidad: guardada.localidad,
      fotosCount: fotos.length,
      empresaNombre: empresa.razon_social || empresa.name,
      telefonoEmpresa: empresa.telefono || null,
    };
  }

  /**
   * Lista la bandeja de Pedidos Web:
   * - `estado = 'nuevo'` (default): del que espera hace más tiempo al más nuevo.
   * - `estado = 'historial'`: aceptados y rechazados, últimos atendidos primero, paginado.
   */
  async listar(companyId: string, query: ListarSolicitudesQueryDto): Promise<BandejaPedidosWebResponse> {
    const historial = query.estado === 'historial';
    const nuevosProm = this.repo.count({ where: { companyId, estado: 'nuevo' } });

    const qb = this.repo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.customer', 'customer')
      .leftJoinAndSelect('s.obra', 'obra')
      .leftJoinAndSelect('s.agenda', 'agenda')
      .where('s.companyId = :companyId', { companyId });

    if (!historial) {
      const [items, nuevos] = await Promise.all([
        qb
          .andWhere(`s.estado = 'nuevo'`)
          .orderBy('s.createdAt', 'ASC')
          .addOrderBy('s.id', 'ASC')
          .getMany(),
        nuevosProm,
      ]);
      return {
        items,
        total: items.length,
        pagina: 1,
        porPagina: items.length || 25,
        nuevos,
      };
    }

    const pagina = Math.max(1, query.pagina ?? 1);
    const porPagina = Math.min(100, Math.max(1, query.porPagina ?? 25));
    const [[items, total], nuevos] = await Promise.all([
      qb
        .andWhere(`s.estado IN ('aceptado', 'rechazado')`)
        .orderBy('s.atendidoEn', 'DESC', 'NULLS LAST')
        .addOrderBy('s.createdAt', 'DESC')
        .skip((pagina - 1) * porPagina)
        .take(porPagina)
        .getManyAndCount(),
      nuevosProm,
    ]);

    return { items, total, pagina, porPagina, nuevos };
  }

  async detalle(companyId: string, id: string) {
    const solicitud = await this.cargar(companyId, id);
    const coincidencias = await this.buscarCoincidencias(solicitud);
    return { ...solicitud, coincidencias };
  }

  async buscarCoincidencias(s: SolicitudServicioCarpinteria): Promise<CoincidenciaClienteView[]> {
    const tel = ultimosDigitosTelefono(s.telefono);
    const doc = normalizarDocumento(s.documento);
    const mail = normalizarEmail(s.email);
    const nom = normalizarTextoComparacion(s.clienteNombre);
    if (!tel && !doc && !mail && nom.length < 5) return [];

    const ultimos8 = (col: string) => `right(regexp_replace(coalesce(${col}, ''), '\\D', '', 'g'), 8)`;
    const candidatos = await this.customerRepo
      .createQueryBuilder('c')
      .where('c.companyId = :companyId', { companyId: s.companyId })
      .andWhere(
        new Brackets((w) => {
          if (tel) {
            w.orWhere(`${ultimos8('c.telefono')} = :tel`, { tel });
            w.orWhere(`${ultimos8('c.telefono_alternativo')} = :tel`, { tel });
          }
          if (doc) {
            w.orWhere(`regexp_replace(coalesce(c.documento, ''), '\\D', '', 'g') = :doc`, { doc });
          }
          if (mail) {
            w.orWhere('lower(trim(c.email)) = :mail', { mail });
          }
          if (nom.length >= 5) {
            w.orWhere(
              `lower(trim(concat(coalesce(c.nombre, ''), ' ', coalesce(c.apellido, '')))) = :nom`,
              { nom },
            );
          }
        }),
      )
      .orderBy('c.created_at', 'DESC')
      .take(10)
      .getMany();

    return candidatos
      .map((c) => ({
        id: c.id,
        nombre: c.nombre,
        apellido: c.apellido ?? null,
        telefono: c.telefono ?? null,
        telefono_alternativo: c.telefono_alternativo ?? null,
        email: c.email ?? null,
        documento: c.documento ?? null,
        direccion_principal: c.direccion_principal ?? null,
        ciudad: c.ciudad ?? null,
        motivos: motivosCoincidenciaCliente(s, c),
      }))
      .filter((c) => c.motivos.length > 0);
  }

  /**
   * Acepta un Pedido Web en `'nuevo'`: vincula o crea el `Customer`, y
   * opcionalmente agenda una visita (`AgendaObra`) y/o crea una `Obra`
   * borrador en estado `PRESUPUESTO` sin inventar importes automáticos.
   */
  async aceptar(
    companyId: string,
    id: string,
    dto: AceptarSolicitudServicioDto,
    user: User,
  ) {
    if (dto.agendarVisita && !dto.agendaFecha?.trim()) {
      throw new BadRequestException('Indicá la fecha para agendar la visita.');
    }

    const existente = dto.customerId
      ? await this.customerRepo.findOne({ where: { id: dto.customerId, companyId } })
      : null;
    if (dto.customerId && !existente) {
      throw new NotFoundException('El cliente elegido ya no existe.');
    }

    const { solicitudActualizada, customer, agenda } = await this.dataSource.transaction(async (em) => {
      const sRepo = em.getRepository(SolicitudServicioCarpinteria);
      const s = await sRepo
        .createQueryBuilder('s')
        .where('s.id = :id AND s.companyId = :companyId', { id, companyId })
        .setLock('pessimistic_write')
        .getOne();

      if (!s) throw new NotFoundException('Pedido web no encontrado.');
      if (s.estado !== 'nuevo') {
        throw new ConflictException(
          s.estado === 'aceptado' ? 'Este pedido ya fue aceptado.' : 'Este pedido ya fue rechazado.',
        );
      }

      const cliRepo = em.getRepository(Customer);
      const customerResuelto =
        existente ?? (await cliRepo.save(cliRepo.create(clienteDesdeSolicitud(s, companyId))));

      const direccionFinal = dto.direccion?.trim() || s.direccion || null;
      const localidadFinal = dto.localidad?.trim() || s.localidad || null;

      let agendaCreada: AgendaObra | null = null;
      if (dto.agendarVisita) {
        const agRepo = em.getRepository(AgendaObra);
        agendaCreada = await agRepo.save(
          agRepo.create({
            companyId,
            obraId: null,
            tipo: dto.agendaTipo || 'MEDICION',
            clienteNombre: [customerResuelto.nombre, customerResuelto.apellido].filter(Boolean).join(' '),
            direccion: [direccionFinal, localidadFinal].filter(Boolean).join(' · ') || 'A confirmar con el cliente',
            fecha: dto.agendaFecha!.trim(),
            franjaHoraria: dto.agendaFranja?.trim() || s.franjaHoraria || 'A coordinar',
            instalador: dto.instalador?.trim() || 'Equipo Instalación 1',
            estado: 'PENDIENTE',
            notas: `Pedido Web ${s.numero} · ${s.titulo} — ${s.descripcion}`.slice(0, 600),
          }),
        );
      }

      await sRepo.update(
        { id: s.id, companyId, estado: 'nuevo' },
        {
          estado: 'aceptado',
          customerId: customerResuelto.id,
          agendaId: agendaCreada?.id ?? null,
          direccion: direccionFinal,
          localidad: localidadFinal,
          atendidoPorId: user.id,
          atendidoPorNombre: user.nombre || user.email,
          atendidoEn: new Date(),
        },
      );

      return { solicitudActualizada: s, customer: customerResuelto, agenda: agendaCreada };
    });

    let obraCreada: Obra | null = null;
    if (dto.crearObraBorrador) {
      obraCreada = await this.crearObraDesdeSolicitud(
        companyId,
        id,
        customer,
        dto.nombreObra?.trim() || undefined,
        agenda,
      );
    }

    this.events.emit(
      companyId,
      'pedidoWeb',
      `Pedido Web ${solicitudActualizada.numero} aceptado`,
      {
        id: solicitudActualizada.id,
        numero: solicitudActualizada.numero,
        accion: 'atendido',
        estado: 'aceptado',
      },
    );

    const solicitudFinal = await this.cargar(companyId, id);
    return { solicitud: solicitudFinal, customer, agenda, obra: obraCreada };
  }

  /**
   * Permite agendar una visita de medición o colocación sobre un Pedido Web ya
   * aceptado (por ejemplo luego de hablar por WhatsApp con el cliente).
   */
  async agendarDesdeAceptado(companyId: string, id: string, dto: AgendarDesdePedidoDto) {
    const s = await this.cargar(companyId, id);
    if (s.estado === 'rechazado') {
      throw new ConflictException('No se puede agendar un pedido rechazado.');
    }

    const clienteNombre = s.customer
      ? [s.customer.nombre, s.customer.apellido].filter(Boolean).join(' ')
      : s.clienteNombre;
    const direccion =
      dto.direccion?.trim() ||
      [s.direccion, s.localidad].filter(Boolean).join(' · ') ||
      'A confirmar con el cliente';

    const agenda = await this.agendaRepo.save(
      this.agendaRepo.create({
        companyId,
        obraId: s.obraId ?? null,
        tipo: dto.tipo,
        clienteNombre,
        direccion,
        fecha: dto.fecha.trim(),
        franjaHoraria: dto.franjaHoraria?.trim() || s.franjaHoraria || 'A coordinar',
        instalador: dto.instalador?.trim() || 'Equipo Instalación 1',
        estado: 'PENDIENTE',
        notas: dto.notas?.trim() || `Pedido Web ${s.numero} · ${s.titulo}`,
      }),
    );

    await this.repo.update({ id: s.id, companyId }, { agendaId: agenda.id });
    this.events.emit(companyId, 'pedidoWeb', `Visita agendada para ${s.numero}`, {
      id: s.id,
      numero: s.numero,
      accion: 'atendido',
      estado: s.estado,
    });
    return { solicitud: await this.cargar(companyId, id), agenda };
  }

  /** Crea una Obra borrador vinculada a un Pedido Web aceptado. */
  async crearObraParaAceptado(companyId: string, id: string, dto: CrearObraDesdePedidoDto) {
    const s = await this.cargar(companyId, id);
    if (s.estado !== 'aceptado') {
      throw new ConflictException('Primero aceptá el pedido antes de convertirlo en Obra.');
    }
    if (s.obraId) {
      throw new ConflictException('Este pedido ya tiene una Obra vinculada.');
    }
    const customer = s.customer ?? null;
    const obra = await this.crearObraDesdeSolicitud(
      companyId,
      s.id,
      customer,
      dto.nombreObra?.trim() || undefined,
      s.agenda ?? null,
    );
    return { solicitud: await this.cargar(companyId, id), obra };
  }

  async rechazar(companyId: string, id: string, dto: RechazarSolicitudServicioDto, user: User) {
    const s = await this.cargar(companyId, id);
    if (s.estado !== 'nuevo') {
      throw new ConflictException(
        s.estado === 'aceptado' ? 'Este pedido ya fue aceptado.' : 'Este pedido ya fue rechazado.',
      );
    }

    const motivo = dto.motivo.trim();
    const res = await this.repo.update(
      { id: s.id, companyId, estado: 'nuevo' },
      {
        estado: 'rechazado',
        motivoRechazo: motivo,
        atendidoPorId: user.id,
        atendidoPorNombre: user.nombre || user.email,
        atendidoEn: new Date(),
      },
    );
    if (!res.affected) {
      throw new ConflictException('Este pedido fue atendido por otro operador.');
    }

    this.events.emit(companyId, 'pedidoWeb', `Pedido Web ${s.numero} rechazado`, {
      id: s.id,
      numero: s.numero,
      accion: 'atendido',
      estado: 'rechazado',
    });

    return { solicitud: await this.cargar(companyId, id) };
  }

  private async crearObraDesdeSolicitud(
    companyId: string,
    solicitudId: string,
    customer: Customer | null,
    nombreObraCustom?: string,
    agenda?: AgendaObra | null,
  ): Promise<Obra> {
    const s = await this.cargar(companyId, solicitudId);
    const clienteNombre = customer
      ? [customer.nombre, customer.apellido].filter(Boolean).join(' ')
      : s.clienteNombre;

    const obra = await this.obrasService.crearObra(companyId, {
      nombreObra: nombreObraCustom || `${s.numero} · ${s.titulo} — ${clienteNombre}`,
      customerId: customer?.id ?? s.customerId ?? undefined,
      clienteNombre,
      direccionObra: [s.direccion, s.localidad].filter(Boolean).join(' · '),
      observaciones: [
        `Origen: Pedido Web ${s.numero}`,
        `Tipo de trabajo: ${ROTULOS_TIPO_TRABAJO[s.tipoTrabajo] || s.tipoTrabajo}`,
        s.urgencia ? `Urgencia: ${s.urgencia}` : '',
        s.anchoMm && s.altoMm ? `Medidas orientativas: ${s.anchoMm} x ${s.altoMm} mm (cant. ${s.cantidad})` : '',
        s.descripcion,
      ]
        .filter(Boolean)
        .join('\n'),
      fotosObraJson: s.fotosJson ?? undefined,
      datosSolicitudJson: {
        pedidoWebNumero: s.numero,
        pedidoWebId: s.id,
        tipoTrabajo: s.tipoTrabajo,
        telefono: s.telefono,
        email: s.email,
        documento: s.documento,
        condicionIva: s.condicionIva,
        localidad: s.localidad,
        referenciaAcceso: s.referenciaAcceso,
        franjaHoraria: s.franjaHoraria,
        diasDisponibles: s.diasDisponibles,
      },
      aberturas: [],
    });

    await this.repo.update({ id: s.id, companyId }, { obraId: obra.id });
    if (agenda?.id) {
      await this.agendaRepo.update({ id: agenda.id, companyId }, { obraId: obra.id });
    }
    return obra;
  }

  private async cargar(companyId: string, id: string): Promise<SolicitudServicioCarpinteria> {
    const s = await this.repo.findOne({
      where: { id, companyId },
      relations: { customer: true, obra: true, agenda: true },
    });
    if (!s) throw new NotFoundException('Pedido web no encontrado.');
    return s;
  }
}
