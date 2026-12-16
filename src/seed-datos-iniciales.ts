import { INestApplicationContext } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Company } from './companies/entities/company.entity';
import { User } from './auth/entities/user.entity';
import { Customer, SegmentoCliente } from './customers/entities/customer.entity';
import { ModenaService } from './modena/modena.service';
import { PanolService } from './panol/panol.service';
import { ObrasService } from './obras/obras.service';
import { Obra } from './obras/entities/obra.entity';
import { PostventaService } from './postventa/postventa.service';
import { GarantiaObra } from './postventa/entities/garantia-obra.entity';
import { Proveedor, CondicionIva } from './proveedores/entities/proveedore.entity';
import { AgendaObra } from './operaciones/entities/agenda-obra.entity';
import { CompraMaterial } from './operaciones/entities/compra-material.entity';
import { GastoCarpinteria } from './operaciones/entities/gasto-carpinteria.entity';
import { HerramientaCarpinteria } from './operaciones/entities/herramienta-carpinteria.entity';
import { Wallet, WalletType } from './wallets/entities/wallet.entity';
import { WalletLedgerService } from './wallets/wallet-ledger.service';
import { OrigenMovimiento, SignoMovimiento } from './wallets/entities/wallet-movement.entity';
import { PaymentMethod, PaymentMethodType } from './payment-methods/entities/payment-method.entity';
import { CashRegisterService } from './cash-register/cash-register.service';
import { CashRegister } from './cash-register/entities/cash-register.entity';
import { TipoMovimientoCaja } from './cash-register/entities/cash-movement.entity';
import { SolicitudesServicioService } from './solicitudes-servicio/solicitudes-servicio.service';
import { SolicitudServicioCarpinteria } from './solicitudes-servicio/entities/solicitud-servicio.entity';
import { FacturacionService } from './facturacion/facturacion.service';
import { FacturaElectronica } from './facturacion/entities/factura-electronica.entity';
import { tenantContext } from './tenant/tenant.context';

function fechaMasDias(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/**
 * Siembra de datos iniciales completos para que un cliente o taller pueda
 * probar todos los módulos del ERP y el Portal desde el primer minuto.
 *
 * Totalmente idempotente: verifica por tabla/clave si ya existen datos antes de
 * insertar y nunca pisa ni borra registros creados manualmente por el usuario.
 */
export async function sembrarDatosInicialesCarpinteria(
  app: INestApplicationContext,
  ds: DataSource,
  company: Company,
  usuarioPrincipal: User | null,
) {
  const companyId = company.id;

  // 1. Catálogo Multi-Extrusora + Tienda / Catálogo Público Web
  const modenaService = app.get(ModenaService);
  const postventaService = app.get(PostventaService);
  const [perfiles, accesorios, vidrios, catalogoWeb] = await Promise.all([
    modenaService.listarPerfiles(companyId),
    modenaService.listarAccesorios(companyId),
    modenaService.listarVidrios(companyId),
    postventaService.listarCatalogoPublico(companyId),
  ]);

  // 2. Pañol de Barras y Retazos (ampliar con acabados Negro Anodizado y Natural)
  const panolService = app.get(PanolService);
  const barrasActuales = await panolService.listarBarras(companyId);
  const barraKey = (cod: string, color: string) => `${cod}|${color}`;
  const barrasExistentes = new Set(barrasActuales.map((b) => barraKey(b.codigoPerfil, b.colorAluminio)));

  const stockBase: Array<{ codigos: string[]; color: string; rack: string; delta: number }> = [
    {
      codigos: ['6200', '6201', '6203', '6204', '6207', '6208', '6209', '6210', '6211', '6216', '6225'],
      color: 'Blanco Pintado',
      rack: 'Rack A1 — Módena Blanco',
      delta: 15,
    },
    {
      codigos: ['6200', '6201', '6203', '6204', '6208', '6209', '6210', '6211'],
      color: 'Negro Anodizado',
      rack: 'Rack B1 — Módena Negro',
      delta: 12,
    },
    {
      codigos: ['6200', '6201', '6204', '6208', '6210', '6211'],
      color: 'Natural Anodizado',
      rack: 'Rack C1 — Módena Natural',
      delta: 10,
    },
  ];
  for (const grupo of stockBase) {
    for (const cod of grupo.codigos) {
      if (!barrasExistentes.has(barraKey(cod, grupo.color))) {
        await panolService.ajustarBarra(companyId, {
          codigoPerfil: cod,
          colorAluminio: grupo.color,
          deltaBarras: grupo.delta,
          ubicacionRack: grupo.rack,
        });
        barrasExistentes.add(barraKey(cod, grupo.color));
      }
    }
  }

  const retazosActuales = await panolService.listarRetazos(companyId);
  if (retazosActuales.length < 5) {
    const retazosExtra = [
      { codigoPerfil: '6200', colorAluminio: 'Blanco Pintado', largoMm: 1650, ubicacionRack: 'Cajón Retazos 1' },
      { codigoPerfil: '6204', colorAluminio: 'Blanco Pintado', largoMm: 950, ubicacionRack: 'Cajón Retazos 1' },
      { codigoPerfil: '6200', colorAluminio: 'Negro Anodizado', largoMm: 1850, ubicacionRack: 'Cajón Retazos 2' },
      { codigoPerfil: '6208', colorAluminio: 'Negro Anodizado', largoMm: 1240, ubicacionRack: 'Cajón Retazos 2' },
      { codigoPerfil: '6201', colorAluminio: 'Natural Anodizado', largoMm: 1480, ubicacionRack: 'Cajón Retazos 3' },
      { codigoPerfil: '6211', colorAluminio: 'Natural Anodizado', largoMm: 920, ubicacionRack: 'Cajón Retazos 3' },
    ];
    const tieneRetazo = (cod: string, color: string, mm: number) =>
      retazosActuales.some((r) => r.codigoPerfil === cod && r.colorAluminio === color && r.largoMm === mm);
    for (const r of retazosExtra) {
      if (!tieneRetazo(r.codigoPerfil, r.colorAluminio, r.largoMm)) {
        await panolService.registrarRetazo(companyId, r);
      }
    }
  }

  // 3. Clientes reales de prueba
  const customerRepo = ds.getRepository(Customer);
  let customers = await customerRepo.find({ where: { companyId } });
  if (customers.length === 0) {
    const ahora = new Date();
    const clientesDemo: Array<Partial<Customer>> = [
      {
        companyId,
        nombre: 'Martín',
        apellido: 'Pérez',
        contacto: 'Estudio Arquitectura Sur',
        telefono: '1155204411',
        email: 'martin.perez@estudiosur.com.ar',
        documento: '20314567894',
        condicion_iva: 'responsable_inscripto',
        direccion_principal: 'Av. del Golf 1420, Barrio Los Castores',
        ciudad: 'Nordelta, Tigre',
        segmento: SegmentoCliente.VIP,
        tipo: 'b2b',
        activo: true,
        notas: 'Estudio habitual de obras en Zona Norte.',
        created_at: ahora,
      },
      {
        companyId,
        nombre: 'Lucía',
        apellido: 'Fernández',
        telefono: '1162348890',
        email: 'lucia.fernandez@gmail.com',
        documento: '33890122',
        condicion_iva: 'consumidor_final',
        direccion_principal: 'Roque Sáenz Peña 840',
        ciudad: 'San Isidro',
        segmento: SegmentoCliente.REGULAR,
        tipo: 'b2c',
        activo: true,
        notas: 'Refacción integral en vivienda particular.',
        created_at: ahora,
      },
      {
        companyId,
        nombre: 'Constructora Ribera Norte SA',
        contacto: 'Ing. Diego Salgado',
        telefono: '1147903320',
        email: 'compras@riberanorte.com.ar',
        documento: '30715892348',
        condicion_iva: 'responsable_inscripto',
        direccion_principal: 'Av. del Libertador 1840 Piso 4',
        ciudad: 'Vicente López',
        segmento: SegmentoCliente.VIP,
        tipo: 'b2b',
        activo: true,
        notas: 'Cuenta corriente con seña 50% y Factura A.',
        created_at: ahora,
      },
      {
        companyId,
        nombre: 'Carlos',
        apellido: 'Gómez',
        telefono: '1139457712',
        email: 'cgomez.arq@hotmail.com',
        documento: '20289912345',
        condicion_iva: 'monotributo',
        direccion_principal: 'Maipú 2910',
        ciudad: 'Olivos',
        segmento: SegmentoCliente.REGULAR,
        tipo: 'b2c',
        activo: true,
        created_at: ahora,
      },
      {
        companyId,
        nombre: 'Valeria',
        apellido: 'Domínguez',
        telefono: '1151889023',
        email: 'valedguez@gmail.com',
        documento: '36441209',
        condicion_iva: 'consumidor_final',
        direccion_principal: 'Panamericana Km 46, Barrio Los Lagartos Lote 118',
        ciudad: 'Pilar',
        segmento: SegmentoCliente.NUEVO,
        tipo: 'b2c',
        activo: true,
        created_at: ahora,
      },
    ];
    customers = await customerRepo.save(clientesDemo.map((c) => customerRepo.create(c)));
  }

  const buscarCliente = (email: string) =>
    customers.find((c) => (c.email || '').toLowerCase() === email.toLowerCase()) ?? customers[0];

  const cliMartin = buscarCliente('martin.perez@estudiosur.com.ar');
  const cliLucia = buscarCliente('lucia.fernandez@gmail.com');
  const cliRibera = buscarCliente('compras@riberanorte.com.ar');
  const cliCarlos = buscarCliente('cgomez.arq@hotmail.com');
  const cliValeria = buscarCliente('valedguez@gmail.com');

  // 4. Obras cubriendo todo el flujo (Presupuesto, Aprobada, En Corte, Lista, Colocada)
  const obrasService = app.get(ObrasService);
  const obraRepo = ds.getRepository(Obra);
  let obrasActuales = await obrasService.listarObras(companyId);

  // Vincular OBR-2026-0001 al cliente Martín Pérez si aún no tiene customerId
  const obraBase = obrasActuales.find((o) => o.nombreObra === 'Casa Familia Pérez — Lote 42');
  if (!obraBase) {
    await obrasService.crearObra(companyId, {
      nombreObra: 'Casa Familia Pérez — Lote 42',
      customerId: cliMartin?.id,
      clienteNombre: 'Arq. Martín Pérez',
      direccionObra: 'Nordelta Barrio Los Castores',
      observaciones: 'Carpintería completa Línea Módena Blanco Pintado + DVH',
      aberturas: [
        {
          etiqueta: 'V-01',
          ubicacionObra: 'Living Frente',
          tipologia: 'VCDVH',
          anchoMm: 2200,
          altoMm: 1500,
          cantidad: 2,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 8,
          composicionVidrio: 'DVH 4+9+4',
          colorAluminio: 'Blanco Pintado',
          conPremarco: true,
          conTapapremarco: true,
          conMosquitero: true,
        },
        {
          etiqueta: 'P-01',
          ubicacionObra: 'Galería',
          tipologia: 'PCDVH',
          anchoMm: 2400,
          altoMm: 2150,
          cantidad: 1,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 10,
          composicionVidrio: 'DVH 5+9+5 Templado',
          colorAluminio: 'Blanco Pintado',
          conPremarco: true,
        },
        {
          etiqueta: 'V-02',
          ubicacionObra: 'Baño Suite',
          tipologia: 'VBR',
          anchoMm: 800,
          altoMm: 600,
          cantidad: 1,
          tipoVidrio: 'SIMPLE',
          espesorVidrioMm: 4,
          composicionVidrio: 'Esmerilado 4mm',
          colorAluminio: 'Blanco Pintado',
        },
      ],
    });
  } else if (!obraBase.customerId && cliMartin) {
    await obraRepo.update({ id: obraBase.id, companyId }, { customerId: cliMartin.id });
  }

  const yaTieneObra = (nombre: string) => obrasActuales.some((o) => o.nombreObra === nombre);

  if (!yaTieneObra('Edificio Libertador Piso 4 — Ribera Norte')) {
    const oAprob = await obrasService.crearObra(companyId, {
      nombreObra: 'Edificio Libertador Piso 4 — Ribera Norte',
      customerId: cliRibera?.id,
      clienteNombre: 'Constructora Ribera Norte SA',
      direccionObra: 'Av. del Libertador 1840 Piso 4, Vicente López',
      observaciones: 'Obra aprobada con seña 50%. Lista para iniciar corte de perfiles y pedido de DVH.',
      aberturas: [
        {
          etiqueta: 'LV-01',
          ubicacionObra: 'Estar Frente',
          tipologia: 'VCDVH',
          anchoMm: 2600,
          altoMm: 1500,
          cantidad: 2,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 8,
          composicionVidrio: 'DVH 4+9+4',
          colorAluminio: 'Negro Anodizado',
          conPremarco: true,
          conMosquitero: true,
        },
        {
          etiqueta: 'DO-01',
          ubicacionObra: 'Dormitorio Suite',
          tipologia: 'VAR',
          anchoMm: 900,
          altoMm: 1200,
          cantidad: 2,
          tipoVidrio: 'SIMPLE',
          espesorVidrioMm: 6,
          composicionVidrio: 'Laminado 3+3 Incoloro',
          colorAluminio: 'Negro Anodizado',
          osciloBatiente: true,
          conPremarco: true,
        },
      ],
    });
    const senaAprob = Math.round(Number(oAprob.precioTotal || 0) * 0.5);
    await obrasService.aprobarObra(companyId, oAprob.id, senaAprob);
  }

  if (!yaTieneObra('Vivienda San Isidro — Lucía Fernández')) {
    const oCorte = await obrasService.crearObra(companyId, {
      nombreObra: 'Vivienda San Isidro — Lucía Fernández',
      customerId: cliLucia?.id,
      clienteNombre: 'Lucía Fernández',
      direccionObra: 'Roque Sáenz Peña 840, San Isidro',
      observaciones: 'Obra en producción activa en estaciones MES (corte y armado).',
      aberturas: [
        {
          etiqueta: 'GA-01',
          ubicacionObra: 'Galería Jardín',
          tipologia: 'PCDVH',
          anchoMm: 2500,
          altoMm: 2100,
          cantidad: 1,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 10,
          composicionVidrio: 'DVH 5+9+5 Templado',
          colorAluminio: 'Blanco Pintado',
          conPremarco: true,
          umbralTransitable: true,
        },
        {
          etiqueta: 'CO-01',
          ubicacionObra: 'Cocina',
          tipologia: 'VCDVH',
          anchoMm: 1600,
          altoMm: 1200,
          cantidad: 2,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 8,
          composicionVidrio: 'DVH 4+9+4',
          colorAluminio: 'Blanco Pintado',
          conMosquitero: true,
        },
      ],
    });
    const senaCorte = Math.round(Number(oCorte.precioTotal || 0) * 0.6);
    const aprobada = await obrasService.aprobarObra(companyId, oCorte.id, senaCorte);
    if (aprobada.aberturas?.[0]) {
      await obrasService.cambiarEstadoAbertura(companyId, aprobada.aberturas[0].id, 'EN_CORTE');
    }
  }

  if (!yaTieneObra('Estudio Olivos — Carlos Gómez')) {
    const oLista = await obrasService.crearObra(companyId, {
      nombreObra: 'Estudio Olivos — Carlos Gómez',
      customerId: cliCarlos?.id,
      clienteNombre: 'Carlos Gómez',
      direccionObra: 'Maipú 2910, Olivos',
      observaciones: 'Terminada en taller, lista en caballete para entrega y colocación.',
      aberturas: [
        {
          etiqueta: 'PF-01',
          ubicacionObra: 'Recepción',
          tipologia: 'PFR',
          anchoMm: 2000,
          altoMm: 1400,
          cantidad: 1,
          tipoVidrio: 'SIMPLE',
          espesorVidrioMm: 6,
          composicionVidrio: 'Laminado 3+3 Incoloro',
          colorAluminio: 'Natural Anodizado',
        },
        {
          etiqueta: 'BA-01',
          ubicacionObra: 'Toilette',
          tipologia: 'VBR',
          anchoMm: 850,
          altoMm: 550,
          cantidad: 1,
          tipoVidrio: 'SIMPLE',
          espesorVidrioMm: 4,
          composicionVidrio: 'Esmerilado 4mm',
          colorAluminio: 'Natural Anodizado',
        },
      ],
    });
    const senaLista = Math.round(Number(oLista.precioTotal || 0) * 0.7);
    const aprobadaLista = await obrasService.aprobarObra(companyId, oLista.id, senaLista);
    for (const ab of aprobadaLista.aberturas ?? []) {
      await obrasService.cambiarEstadoAbertura(companyId, ab.id, 'LISTO');
    }
  }

  let obraColocada = obrasActuales.find((o) => o.nombreObra === 'Casa Los Lagartos — Valeria Domínguez') ?? null;
  if (!obraColocada) {
    const oCol = await obrasService.crearObra(companyId, {
      nombreObra: 'Casa Los Lagartos — Valeria Domínguez',
      customerId: cliValeria?.id,
      clienteNombre: 'Valeria Domínguez',
      direccionObra: 'Barrio Los Lagartos Lote 118, Pilar',
      observaciones: 'Obra colocada y cobrada 100%, con garantía entregada.',
      aberturas: [
        {
          etiqueta: 'LV-01',
          ubicacionObra: 'Living',
          tipologia: 'VCDVH',
          anchoMm: 2000,
          altoMm: 1400,
          cantidad: 2,
          tipoVidrio: 'DVH',
          espesorVidrioMm: 8,
          composicionVidrio: 'DVH 4+9+4',
          colorAluminio: 'Negro Texturado Micro',
          conPremarco: true,
        },
        {
          etiqueta: 'AC-01',
          ubicacionObra: 'Acceso Principal',
          tipologia: 'PRR',
          anchoMm: 950,
          altoMm: 2100,
          cantidad: 1,
          tipoVidrio: 'SIMPLE',
          espesorVidrioMm: 6,
          composicionVidrio: 'Laminado 3+3 Incoloro',
          colorAluminio: 'Negro Texturado Micro',
        },
      ],
    });
    const aprobadaCol = await obrasService.aprobarObra(companyId, oCol.id, Number(oCol.precioTotal || 0));
    for (const ab of aprobadaCol.aberturas ?? []) {
      await obrasService.cambiarEstadoAbertura(companyId, ab.id, 'COLOCADO');
    }
    obraColocada = await obrasService.obtenerObra(companyId, aprobadaCol.id);
  }

  obrasActuales = await obrasService.listarObras(companyId);
  const obraAprobadaRef =
    obrasActuales.find((o) => o.nombreObra === 'Edificio Libertador Piso 4 — Ribera Norte') ?? obrasActuales[0];
  const obraListaRef = obrasActuales.find((o) => o.nombreObra === 'Estudio Olivos — Carlos Gómez') ?? obrasActuales[0];

  // 5. Pedidos Web (solicitudes_servicio_carpinteria)
  const solicitudRepo = ds.getRepository(SolicitudServicioCarpinteria);
  const solicitudesCount = await solicitudRepo.count({ where: { companyId } });
  if (solicitudesCount === 0) {
    const solicitudesService = app.get(SolicitudesServicioService);
    await solicitudesService.crearPublica({
      companyId,
      clienteNombre: 'Lucía Fernández',
      telefono: '11-6234-8890',
      email: 'lucia.fernandez@gmail.com',
      direccion: 'Roque Sáenz Peña 840',
      localidad: 'San Isidro',
      referenciaAcceso: 'Casa esquina portón madera · timbre 1',
      tipoTrabajo: 'MEDICION',
      titulo: 'Medición en Obra',
      descripcion:
        'Necesitamos visita técnica para relevar medidas finales de un cerramiento de galería en Negro Anodizado + DVH 4+9+4.',
      tipologia: 'VCDVH',
      lineaSistema: 'MODENA',
      colorAluminio: 'Negro Anodizado',
      tipoVidrio: 'DVH',
      anchoMm: 2600,
      altoMm: 2100,
      cantidad: 1,
      urgencia: 'URGENTE',
      franjaHoraria: 'Mañana (09:00 a 12:30)',
    });

    await solicitudesService.crearPublica({
      companyId,
      clienteNombre: 'Federico Navarro',
      telefono: '11-5811-2204',
      email: 'fnavarro.martinez@gmail.com',
      direccion: 'Santa Fe 1450',
      localidad: 'Martínez',
      referenciaAcceso: 'Edificio Piso 3 Depto B',
      tipoTrabajo: 'REPARACION',
      titulo: 'Service y Regulación',
      descripcion:
        'Dos ventanas corredizas Módena blancas traban al deslizar y entra agua por el umbral cuando llueve fuerte. Posible cambio de ruedas y felpa.',
      tipologia: 'VCR',
      lineaSistema: 'MODENA',
      colorAluminio: 'Blanco Pintado',
      tipoVidrio: 'SIMPLE',
      anchoMm: 1800,
      altoMm: 1200,
      cantidad: 2,
      urgencia: 'NORMAL',
      franjaHoraria: 'Tarde (14:00 a 17:30)',
    });

    const pedidoHist = await solicitudesService.crearPublica({
      companyId,
      clienteNombre: 'Carlos Gómez',
      telefono: '11-3945-7712',
      email: 'cgomez.arq@hotmail.com',
      direccion: 'Maipú 2910',
      localidad: 'Olivos',
      tipoTrabajo: 'CAMBIO_VIDRIO',
      titulo: 'Cambio de Vidrio / DVH',
      descripcion: 'Reemplazo de un paño DVH 4+9+4 que perdió sello hermético en balcón lateral.',
      tipologia: 'VCDVH',
      lineaSistema: 'MODENA',
      colorAluminio: 'Natural Anodizado',
      tipoVidrio: 'DVH',
      anchoMm: 1100,
      altoMm: 1350,
      cantidad: 1,
      urgencia: 'NORMAL',
      franjaHoraria: 'Mañana (09:00 a 12:30)',
    });
    if (usuarioPrincipal && pedidoHist?.id) {
      await solicitudesService.aceptar(
        companyId,
        pedidoHist.id,
        {
          customerId: cliCarlos?.id ?? null,
          agendarVisita: true,
          agendaTipo: 'MEDICION',
          agendaFecha: fechaMasDias(1),
          agendaFranja: '10:00 a 12:00',
          instalador: 'Equipo Instalación 1',
        },
        usuarioPrincipal,
      );
    }
  }

  // 6. Proveedores del rubro
  const provRepo = ds.getRepository(Proveedor);
  if ((await provRepo.count({ where: { companyId } })) === 0) {
    const ahora = new Date();
    await provRepo.save(
      [
        {
          companyId,
          nombre: 'Distribuidora Sur Aluminios (Aluar)',
          descripcion: 'Perfilería oficial Módena, A30 New, A40 y RPT en todos los acabados.',
          telefono: '11-4205-9100',
          correo: 'ventas@suraluminios.com.ar',
          direccion: 'Av. Hipólito Yrigoyen 8420, Lomas de Zamora',
          cuit: '30-70981234-2',
          condicion_iva: CondicionIva.RESPONSABLE_INSCRIPTO,
          dias_pago: 15,
          dias_entrega: 3,
          limite_credito: 12000000,
          activo: true,
          created_at: ahora,
        },
        {
          companyId,
          nombre: 'Cristalería VASA Del Plata SRL',
          descripcion: 'Corte a medida Float, Laminado 3+3, Templado y unidades DVH selladas.',
          telefono: '11-4837-5500',
          correo: 'pedidos@vasadelplata.com.ar',
          direccion: 'Colectora Panamericana Este 3150, Don Torcuato',
          cuit: '30-71122334-9',
          condicion_iva: CondicionIva.RESPONSABLE_INSCRIPTO,
          dias_pago: 10,
          dias_entrega: 5,
          limite_credito: 8500000,
          activo: true,
          created_at: ahora,
        },
        {
          companyId,
          nombre: 'Herrajes Tanit & Giesse SA',
          descripcion: 'Cierres multipunto, rodamientos, escuadras, felpas EPDM y mosquitería.',
          telefono: '11-4582-7740',
          correo: 'contacto@tanitherrajes.com.ar',
          direccion: 'Warnes 1640, CABA',
          cuit: '30-69451120-7',
          condicion_iva: CondicionIva.RESPONSABLE_INSCRIPTO,
          dias_pago: 0,
          dias_entrega: 2,
          limite_credito: 3000000,
          activo: true,
          created_at: ahora,
        },
      ].map((p) => provRepo.create(p)),
    );
  }

  // 7. Billeteras, Medios de Pago y Turno de Caja Abierta
  const walletRepo = ds.getRepository(Wallet);
  const ledger = app.get(WalletLedgerService);
  let wallets = await walletRepo.find({ where: { companyId, is_deleted: false }, order: { createdAt: 'ASC' } });
  if (wallets.length === 0) {
    const specs = [
      { name: 'Caja Efectivo Taller', type: WalletType.CASH, inicial: 450000 },
      { name: 'Banco Galicia CC', type: WalletType.BANK, inicial: 2850000 },
      { name: 'Mercado Pago Cobros', type: WalletType.DIGITAL, inicial: 320000 },
    ];
    for (const sp of specs) {
      const w = await walletRepo.save(
        walletRepo.create({
          name: sp.name,
          type: sp.type,
          current_balance: 0,
          is_active: true,
          is_deleted: false,
          companyId,
        }),
      );
      await ledger.registrar({
        walletId: w.id,
        signo: SignoMovimiento.INGRESO,
        monto: sp.inicial,
        origen: OrigenMovimiento.APERTURA,
        concepto: `Saldo inicial demo — ${sp.name}`,
        empleadoId: usuarioPrincipal?.id,
        companyId,
      });
    }
    wallets = await walletRepo.find({ where: { companyId, is_deleted: false }, order: { createdAt: 'ASC' } });
  }

  const pmRepo = ds.getRepository(PaymentMethod);
  if ((await pmRepo.count({ where: { companyId, isDeleted: false } })) === 0) {
    await pmRepo.save(
      [
        { name: 'Efectivo', type: PaymentMethodType.CASH, isSystem: true, isActive: true, companyId },
        { name: 'Transferencia Bancaria', type: PaymentMethodType.DIGITAL, isSystem: false, isActive: true, companyId },
        { name: 'Mercado Pago / QR', type: PaymentMethodType.DIGITAL, isSystem: false, isActive: true, companyId },
        { name: 'Tarjeta Débito / Crédito', type: PaymentMethodType.DIGITAL, isSystem: false, isActive: true, companyId },
        { name: 'Cheque / E-Cheq', type: PaymentMethodType.DIGITAL, isSystem: false, isActive: true, companyId },
      ].map((m) => pmRepo.create(m)),
    );
  }

  const cajaRepo = ds.getRepository(CashRegister);
  if (usuarioPrincipal && wallets.length > 0 && (await cajaRepo.count({ where: { companyId } })) === 0) {
    const cashRegisterService = app.get(CashRegisterService);
    await tenantContext.run(companyId, async () => {
      const reg = await cashRegisterService.openRegister(
        usuarioPrincipal.id,
        wallets.map((w) => ({ wallet_id: w.id, amount: Number(w.current_balance || 0) })),
      );
      if (reg) {
        const wBanco = wallets.find((w) => w.type === WalletType.BANK) ?? wallets[0];
        const wEfec = wallets.find((w) => w.type === WalletType.CASH) ?? wallets[0];
        await cashRegisterService.addMovement(
          reg.id,
          usuarioPrincipal.id,
          TipoMovimientoCaja.INGRESO,
          280000,
          'Anticipo seña Carpintería Edificio Libertador',
          wBanco.id,
        );
        await cashRegisterService.addMovement(
          reg.id,
          usuarioPrincipal.id,
          TipoMovimientoCaja.RETIRO,
          35000,
          'Flete reparto materiales y herrajes Zona Norte',
          wEfec.id,
        );
      }
    });
  }

  // 8. Agenda de Obra, Órdenes de Compra, Gastos y Herramientas
  const agendaRepo = ds.getRepository(AgendaObra);
  if ((await agendaRepo.count({ where: { companyId } })) <= 1) {
    await agendaRepo.save(
      [
        {
          companyId,
          obraId: obraListaRef?.id ?? null,
          tipo: 'COLOCACION' as const,
          clienteNombre: 'Carlos Gómez (Estudio Olivos)',
          direccion: 'Maipú 2910, Olivos',
          fecha: fechaMasDias(0),
          franjaHoraria: '09:00 a 12:00',
          instalador: 'Equipo Instalación 1',
          estado: 'EN_CAMINO' as const,
          notas: 'Llevar sellador neutro transparente, cuñas y fijaciones del 8.',
        },
        {
          companyId,
          obraId: obraAprobadaRef?.id ?? null,
          tipo: 'MEDICION' as const,
          clienteNombre: 'Constructora Ribera Norte SA',
          direccion: 'Av. del Libertador 1840 Piso 4, Vicente López',
          fecha: fechaMasDias(2),
          franjaHoraria: '14:00 a 16:30',
          instalador: 'Equipo Medición Técnica',
          estado: 'PENDIENTE' as const,
          notas: 'Verificar vanos terminados y niveles de contrapiso antes de cortar.',
        },
      ].map((a) => agendaRepo.create(a)),
    );
  }

  const compraRepo = ds.getRepository(CompraMaterial);
  if ((await compraRepo.count({ where: { companyId } })) === 0) {
    await compraRepo.save(
      [
        {
          companyId,
          codigoOc: 'OC-2026-0001',
          proveedorNombre: 'Distribuidora Sur Aluminios (Aluar)',
          obraId: obraAprobadaRef?.id ?? null,
          estado: 'RECIBIDA' as const,
          itemsJson: [
            { codigoPerfil: '6200', descripcion: 'Marco Corredizo 2 Guías Módena', colorAluminio: 'Negro Anodizado', barrasSolicitadas: 8 },
            { codigoPerfil: '6204', descripcion: 'Jamba / Parante Hoja Vidrio Módena', colorAluminio: 'Negro Anodizado', barrasSolicitadas: 10 },
          ],
          totalEstimado: 1480000,
          pagada: true,
          recibidaEl: new Date(Date.now() - 2 * 86_400_000),
        },
        {
          companyId,
          codigoOc: 'OC-2026-0002',
          proveedorNombre: 'Cristalería VASA Del Plata SRL',
          obraId: obraAprobadaRef?.id ?? null,
          estado: 'PENDIENTE' as const,
          itemsJson: [
            { codigoPerfil: 'DVH-494', descripcion: 'Paños DVH 4+9+4 corte a medida', colorAluminio: 'Vidrio', barrasSolicitadas: 6 },
          ],
          totalEstimado: 790000,
          pagada: false,
          recibidaEl: null,
        },
      ].map((c) => compraRepo.create(c)),
    );
  }

  const gastoRepo = ds.getRepository(GastoCarpinteria);
  if ((await gastoRepo.count({ where: { companyId } })) === 0) {
    await gastoRepo.save(
      [
        {
          companyId,
          categoria: 'ALQUILER',
          descripcion: 'Alquiler nave industrial y playa de carga — mes corriente',
          monto: 620000,
          fecha: fechaMasDias(-5),
          obraId: null,
        },
        {
          companyId,
          categoria: 'ENERGIA',
          descripcion: 'Consumo eléctrico trifásico tronzadoras y compresor',
          monto: 145000,
          fecha: fechaMasDias(-2),
          obraId: null,
        },
        {
          companyId,
          categoria: 'FLETE',
          descripcion: 'Flete traslado aberturas y vidrio obra Nordelta',
          monto: 48000,
          fecha: fechaMasDias(0),
          obraId: obraColocada?.id ?? null,
        },
      ].map((g) => gastoRepo.create(g)),
    );
  }

  const herRepo = ds.getRepository(HerramientaCarpinteria);
  if ((await herRepo.count({ where: { companyId } })) === 0) {
    await herRepo.save(
      [
        { companyId, codigo: 'HER-01', nombre: 'Tronzadora Doble Cabezal Omga 500mm', tipo: 'Corte Aluminio', estado: 'OPERATIVA' as const, responsable: 'Taller Nave 1' },
        { companyId, codigo: 'HER-02', nombre: 'Armadora Neumática de Escuadras 45°', tipo: 'Armado', estado: 'OPERATIVA' as const, responsable: 'Banco 2' },
        { companyId, codigo: 'HER-03', nombre: 'Pantógrafo Copiadora Mecanizado Cerraduras', tipo: 'Mecanizado', estado: 'OPERATIVA' as const, responsable: 'Banco 1' },
        { companyId, codigo: 'HER-04', nombre: 'Nivel Láser 360° + Medidor Láser Bosch', tipo: 'Medición Obra', estado: 'EN_OBRA' as const, responsable: 'Equipo Instalación 1' },
        { companyId, codigo: 'HER-05', nombre: 'Juego 4 Ventosas Dobles Carga Vidrio DVH', tipo: 'Vidriado y Montaje', estado: 'OPERATIVA' as const, responsable: 'Equipo Instalación 1' },
      ].map((h) => herRepo.create(h)),
    );
  }

  // 9. Garantías / Postventa y NPS Público
  const garRepo = ds.getRepository(GarantiaObra);
  if ((await garRepo.count({ where: { companyId } })) === 0) {
    await garRepo.save(
      [
        {
          companyId,
          obraId: obraColocada?.id ?? null,
          codigoReclamo: `GAR-${new Date().getFullYear()}-0001`,
          clienteNombre: 'Valeria Domínguez',
          direccion: 'Barrio Los Lagartos Lote 118, Pilar',
          motivo: 'Control Post-Colocación y Entrega',
          detalle: 'Control final de burletes, drenajes y regulación de cierre en todas las hojas.',
          estado: 'RESUELTA' as const,
          colocadorAsignado: 'Equipo Instalación 1',
          npsPuntaje: 5,
          npsComentario: 'Excelente terminación en Negro Texturado y colocación super prolija y puntual.',
        },
        {
          companyId,
          obraId: obraBase?.id ?? null,
          codigoReclamo: `GAR-${new Date().getFullYear()}-0002`,
          clienteNombre: 'Arq. Martín Pérez',
          direccion: 'Nordelta Barrio Los Castores',
          motivo: 'Regulación de Cierres / Ruedas',
          detalle: 'Ajustar traba multipunto de hoja derecha después del asentamiento de albañilería.',
          estado: 'EN_VISITA' as const,
          colocadorAsignado: 'Equipo Instalación 1',
          npsPuntaje: null,
          npsComentario: null,
        },
      ].map((g) => garRepo.create(g)),
    );
  }

  // 10. Configuración Fiscal AFIP Homologación + 2 Facturas Electrónicas Demo
  const facturacionService = app.get(FacturacionService);
  await facturacionService.obtenerConfigFiscal(companyId);
  const factRepo = ds.getRepository(FacturaElectronica);
  if ((await factRepo.count({ where: { companyId } })) === 0) {
    await facturacionService.emitirComprobante(companyId, {
      obraId: obraAprobadaRef?.id,
      tipoComprobante: 'FACTURA_A',
      clienteNombre: 'Constructora Ribera Norte SA',
      docNroReceptor: '30715892348',
      condicionIvaReceptor: 'RESPONSABLE_INSCRIPTO',
      totalArs: Math.max(500000, Math.round(Number(obraAprobadaRef?.senaRecibida || 1200000))),
      items: [
        {
          descripcion: `Anticipo 50% carpintería de aluminio Línea Módena (${obraAprobadaRef?.codigo || 'OBR-2026'})`,
          cantidad: 1,
          precioUnitario: Math.max(500000, Math.round(Number(obraAprobadaRef?.senaRecibida || 1200000))),
        },
      ],
    });

    if (obraColocada) {
      await facturacionService.emitirComprobante(companyId, {
        obraId: obraColocada.id,
        tipoComprobante: 'FACTURA_B',
        clienteNombre: 'Valeria Domínguez',
        docNroReceptor: '36441209',
        condicionIvaReceptor: 'CONSUMIDOR_FINAL',
      });
    }
  }

  const finalCounts = {
    empresa: company.name,
    perfiles: perfiles.length,
    accesorios: accesorios.length,
    vidrios: vidrios.length,
    catalogoWeb: catalogoWeb.length,
    clientes: await customerRepo.count({ where: { companyId } }),
    obras: await obraRepo.count({ where: { companyId } }),
    pedidosWeb: await solicitudRepo.count({ where: { companyId } }),
    proveedores: await provRepo.count({ where: { companyId } }),
    billeteras: await walletRepo.count({ where: { companyId, is_deleted: false } }),
    agenda: await agendaRepo.count({ where: { companyId } }),
    compras: await compraRepo.count({ where: { companyId } }),
    gastos: await gastoRepo.count({ where: { companyId } }),
    herramientas: await herRepo.count({ where: { companyId } }),
    garantias: await garRepo.count({ where: { companyId } }),
    facturas: await factRepo.count({ where: { companyId } }),
  };

  console.log('Seed integral Carpintería Módena Pro completado:', finalCounts);
  return finalCounts;
}
