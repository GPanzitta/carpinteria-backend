import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AppModule } from './app.module';
import { Company } from './companies/entities/company.entity';
import { Role } from './roles/entities/role.entity';
import { User } from './auth/entities/user.entity';
import { Roles } from './enums/roles.enum';
import { PlataformaConfig } from './abono/entities/plataforma-config.entity';
import { credencialesDelSeed } from './auth/clave-inicial.util';
import { sembrarDatosInicialesCarpinteria } from './seed-datos-iniciales';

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
  let company =
    (await companyRepo.findOne({ where: { name: 'Carpintería Módena Pro' } })) ??
    (await companyRepo.find({ take: 1 }))[0] ??
    null;

  if (!company) {
    company = await companyRepo.save(
      companyRepo.create({
        name: 'Carpintería Módena Pro',
        direccion: 'Av. Lafuente 67, CABA',
        telefono: '11-4455-8899',
        cuit: '30-71234567-9',
        condicion_iva: 'responsable_inscripto',
        razon_social: 'Carpintería Módena Pro SRL',
      } as Partial<Company>),
    );
  }

  const userRepo = ds.getRepository(User);
  const adminEmail = creds.email;
  const adminPass = creds.password;
  const superRole = await roleRepo.findOne({ where: { nombre: Roles.SUPERADMIN } });
  let usuarioPrincipal = await userRepo.findOne({ where: { email: adminEmail } });
  if (!usuarioPrincipal && superRole) {
    const anyExisting = await userRepo.findOne({ where: { company: { id: company.id } } });
    if (!anyExisting) {
      const password = await bcrypt.hash(adminPass, 10);
      usuarioPrincipal = await userRepo.save(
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
    } else {
      usuarioPrincipal = anyExisting;
    }
  }

  await sembrarDatosInicialesCarpinteria(app, ds, company, usuarioPrincipal);
  await app.close();
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
