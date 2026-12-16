import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Company } from '../companies/entities/company.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Obra } from '../obras/entities/obra.entity';
import { ObrasModule } from '../obras/obras.module';
import { AgendaObra } from '../operaciones/entities/agenda-obra.entity';
import { SolicitudServicioCarpinteria } from './entities/solicitud-servicio.entity';
import { SolicitudesServicioController } from './solicitudes-servicio.controller';
import { SolicitudesServicioService } from './solicitudes-servicio.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SolicitudServicioCarpinteria,
      Customer,
      Company,
      AgendaObra,
      Obra,
    ]),
    AuthModule,
    ObrasModule,
  ],
  controllers: [SolicitudesServicioController],
  providers: [SolicitudesServicioService],
  exports: [SolicitudesServicioService, TypeOrmModule],
})
export class SolicitudesServicioModule {}
