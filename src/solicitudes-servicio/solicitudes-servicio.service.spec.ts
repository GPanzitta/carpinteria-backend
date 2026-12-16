import { BadRequestException, ConflictException } from '@nestjs/common';
import { SolicitudesServicioService } from './solicitudes-servicio.service';

describe('SolicitudesServicioService', () => {
  const crearMock = () => {
    const sRepo = {
      count: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const customerRepo = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const companyRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    const agendaRepo = {
      create: jest.fn((x) => ({ id: 'ag-1', ...x })),
      save: jest.fn(async (x) => ({ id: 'ag-1', ...x })),
      update: jest.fn(),
    };
    const emSRepo = {
      createQueryBuilder: jest.fn(),
      create: jest.fn((x) => x),
      save: jest.fn(async (x) => ({ id: 'sol-nueva', ...x })),
      update: jest.fn(),
    };
    const emCliRepo = {
      create: jest.fn((x) => ({ id: 'cli-nuevo', ...x })),
      save: jest.fn(async (x) => ({ id: 'cli-nuevo', ...x })),
    };
    const emAgRepo = {
      create: jest.fn((x) => ({ id: 'ag-nueva', ...x })),
      save: jest.fn(async (x) => ({ id: 'ag-nueva', ...x })),
    };

    const dataSource = {
      transaction: jest.fn(async (cb: any) => {
        const em = {
          query: jest.fn().mockResolvedValue([]),
          getRepository: (ent: any) => {
            const name = ent?.name || '';
            if (name === 'Customer') return emCliRepo;
            if (name === 'AgendaObra') return emAgRepo;
            return emSRepo;
          },
        };
        return cb(em);
      }),
    };

    const obrasService = {
      crearObra: jest.fn(),
    };
    const events = {
      emit: jest.fn(),
    };

    const service = new SolicitudesServicioService(
      sRepo as any,
      customerRepo as any,
      companyRepo as any,
      agendaRepo as any,
      dataSource as any,
      obrasService as any,
      events as any,
    );

    return {
      service,
      sRepo,
      customerRepo,
      companyRepo,
      agendaRepo,
      emSRepo,
      emCliRepo,
      emAgRepo,
      obrasService,
      events,
    };
  };

  it('crearPublica exige teléfono o email y genera PW-YYYY-0001 sin crear Obra', async () => {
    const ctx = crearMock();

    await expect(
      ctx.service.crearPublica({
        clienteNombre: 'Lucía Fernández',
        descripcion: 'Necesito medir ventanal',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    ctx.companyRepo.find.mockResolvedValue([{ id: 'emp-1', name: 'Módena Pro', telefono: '1155550000' }]);
    const qbUltimo = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    ctx.emSRepo.createQueryBuilder.mockReturnValue(qbUltimo);

    const res = await ctx.service.crearPublica({
      clienteNombre: 'Lucía Fernández',
      telefono: '1144445555',
      localidad: 'Tigre',
      tipoTrabajo: 'MEDICION',
      descripcion: 'Medición para puerta balcón corrediza',
      fotos: [{ url: 'https://res.cloudinary.com/demo/image/upload/v1/foto.jpg', nota: 'Frente' }],
    });

    expect(res.ok).toBe(true);
    expect(res.numero).toMatch(/^PW-\d{4}-0001$/);
    expect(res.estado).toBe('nuevo');
    expect(ctx.obrasService.crearObra).not.toHaveBeenCalled();
    expect(ctx.events.emit).toHaveBeenCalledWith(
      'emp-1',
      'pedidoWeb',
      expect.stringContaining('Nuevo Pedido Web'),
      expect.objectContaining({ numero: res.numero, accion: 'nuevo' }),
    );
  });

  it('aceptar vincula cliente nuevo, agenda visita opcional y NO deja aceptar dos veces', async () => {
    const ctx = crearMock();
    const qbLock = {
      where: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'sol-1',
        companyId: 'emp-1',
        numero: 'PW-2026-0003',
        estado: 'nuevo',
        clienteNombre: 'Martín Gómez',
        telefono: '1166667777',
        direccion: 'Sarmiento 450',
        localidad: 'San Isidro',
        titulo: 'Visita de medición',
        descripcion: 'Ventana cocina',
        fotosJson: [{ url: '/api/portal-obra/foto/f1.jpg' }],
      }),
    };
    ctx.emSRepo.createQueryBuilder.mockReturnValue(qbLock);
    ctx.sRepo.findOne.mockResolvedValue({
      id: 'sol-1',
      companyId: 'emp-1',
      numero: 'PW-2026-0003',
      estado: 'aceptado',
      customerId: 'cli-nuevo',
      agendaId: 'ag-nueva',
    });

    const out = await ctx.service.aceptar(
      'emp-1',
      'sol-1',
      {
        crearClienteNuevo: true,
        agendarVisita: true,
        agendaTipo: 'MEDICION',
        agendaFecha: '2026-12-20',
        agendaFranja: '09:00 a 12:00',
      },
      { id: 'usr-1', nombre: 'Admin', email: 'admin@taller.com' } as any,
    );

    expect(ctx.emCliRepo.save).toHaveBeenCalled();
    expect(ctx.emAgRepo.save).toHaveBeenCalled();
    expect(ctx.obrasService.crearObra).not.toHaveBeenCalled();
    expect(out.solicitud.estado).toBe('aceptado');
    expect(ctx.events.emit).toHaveBeenCalledWith(
      'emp-1',
      'pedidoWeb',
      expect.stringContaining('PW-2026-0003'),
      expect.objectContaining({ accion: 'atendido', estado: 'aceptado' }),
    );

    qbLock.getOne.mockResolvedValue({ id: 'sol-1', companyId: 'emp-1', estado: 'aceptado' });
    await expect(
      ctx.service.aceptar('emp-1', 'sol-1', {}, { id: 'usr-1' } as any),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechazar guarda motivo y emite evento atendido', async () => {
    const ctx = crearMock();
    ctx.sRepo.findOne
      .mockResolvedValueOnce({ id: 'sol-2', companyId: 'emp-1', numero: 'PW-2026-0004', estado: 'nuevo' })
      .mockResolvedValueOnce({ id: 'sol-2', companyId: 'emp-1', numero: 'PW-2026-0004', estado: 'rechazado', motivoRechazo: 'Fuera de zona' });
    ctx.sRepo.update.mockResolvedValue({ affected: 1 });

    const out = await ctx.service.rechazar(
      'emp-1',
      'sol-2',
      { motivo: 'Fuera de zona' },
      { id: 'usr-1', nombre: 'Admin' } as any,
    );

    expect(out.solicitud.estado).toBe('rechazado');
    expect(out.solicitud.motivoRechazo).toBe('Fuera de zona');
    expect(ctx.events.emit).toHaveBeenCalledWith(
      'emp-1',
      'pedidoWeb',
      expect.stringContaining('rechazado'),
      expect.objectContaining({ accion: 'atendido', estado: 'rechazado' }),
    );
  });
});
