import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AppModule } from './app.module';
import { Company } from './companies/entities/company.entity';
import { Role } from './roles/entities/role.entity';
import { User } from './auth/entities/user.entity';
import { Roles } from './enums/roles.enum';
import { PanolService } from './panol/panol.service';
import { ObrasService } from './obras/obras.service';
import { ModenaService } from './modena/modena.service';
import { PlataformaConfig } from './abono/entities/plataforma-config.entity';
import { credencialesDelSeed } from './auth/clave-inicial.util';

async function bootstrap() {
  const creds = credencialesDelSeed({
    ...process.env,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL || (process.env.STAGE === 'prod' ? undefined : 'admin@carpinteria.local'),
  });

  const app = await NestFactory.createApplicationContext(AppModule);
  const ds = app.get(DataSource);

  const platRepo = ds.getRepository(PlataformaConfig);
  const platExists = await platRepo.findOneBy({ id: 1 });
  if (!platExists) {
    await platRepo.save(platRepo.create({ id: 1, precio_mensual: 0, tope_ordenes_gratis: 50, dias_gracia: 7 }));
  }

  const roleRepo = ds.getRepository(Role);
  for (const nombre of Object.values(Roles)) {
    const exists = await roleRepo.findOne({ where: { nombre } });
    if (!exists) await roleRepo.save(roleRepo.create({ nombre }));
  }

  const companyRepo = ds.getRepository(Company);
  let company = await companyRepo.findOne({ where: { name: 'Carpintería Módena Pro' } });
  if (!company) {
    company = await companyRepo.save(
      companyRepo.create({
        name: 'Carpintería Módena Pro',
        direccion: 'Av. Lafuente 67, CABA',
        telefono: '11-4455-8899',
        cuit: '30-71234567-9',
        activo: true,
      } as Partial<Company>),
    );
  }

  const userRepo = ds.getRepository(User);
  const adminEmail = creds.email;
  const adminPass = creds.password;
  const superRole = await roleRepo.findOne({ where: { nombre: Roles.SUPERADMIN } });
  const existingUser = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingUser && superRole) {
    const password = await bcrypt.hash(adminPass, 10);
    await userRepo.save(
      userRepo.create({
        email: adminEmail,
        password,
        nombre: 'Administrador Carpintería',
        role: superRole,
        company,
        activo: true,
        debe_cambiar_clave: false,
        created_at: new Date(),
        updated_at: new Date(),
      }),
    );
  }

  // Sembrar catálogo completo multi-extrusora (Aluar A40/Módena/A30/RPT/Herrero, Hydro, Fexa, Alcemar, Tecnoperfiles PVC)
  const modenaService = app.get(ModenaService);
  const [perfilesCargadosList, accesoriosCargadosList, vidriosCargadosList] = await Promise.all([
    modenaService.listarPerfiles(company.id),
    modenaService.listarAccesorios(company.id),
    modenaService.listarVidrios(company.id),
  ]);

  // Sembrar barras y retazos útiles en pañol
  const panolService = app.get(PanolService);
  const barras = await panolService.listarBarras(company.id);
  if (barras.length === 0) {
    for (const cod of ['6200', '6201', '6203', '6204', '6207', '6208', '6209', '6210', '6211', '6216', '6225']) {
      await panolService.ajustarBarra(company.id, {
        codigoPerfil: cod,
        colorAluminio: 'Blanco Pintado',
        deltaBarras: 15,
        ubicacionRack: 'Rack A',
      });
    }
    await panolService.registrarRetazo(company.id, {
      codigoPerfil: '6200',
      colorAluminio: 'Blanco Pintado',
      largoMm: 1650,
      ubicacionRack: 'Cajón Retazos 1',
    });
    await panolService.registrarRetazo(company.id, {
      codigoPerfil: '6204',
      colorAluminio: 'Blanco Pintado',
      largoMm: 950,
      ubicacionRack: 'Cajón Retazos 1',
    });
  }

  // Sembrar Obra Demo con aberturas Módena
  const obrasService = app.get(ObrasService);
  const obras = await obrasService.listarObras(company.id);
  if (obras.length === 0) {
    await obrasService.crearObra(company.id, {
      nombreObra: 'Casa Familia Pérez — Lote 42',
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
  }

  console.log('Seed Carpintería Módena completado:', {
    empresa: company.name,
    perfilesCargados: perfilesCargadosList.length,
    accesoriosCargados: accesoriosCargadosList.length,
    vidriosCargados: vidriosCargadosList.length,
  });
  await app.close();
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
