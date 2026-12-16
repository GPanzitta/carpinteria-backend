import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Obra } from '../obras/entities/obra.entity';
import { Company } from '../companies/entities/company.entity';
import { AgendaObra } from '../operaciones/entities/agenda-obra.entity';
import { GarantiaObra } from '../postventa/entities/garantia-obra.entity';
import { ObrasModule } from '../obras/obras.module';
import { CarpinteriaPdfModule } from '../carpinteria-pdf/carpinteria-pdf.module';
import { SolicitudesServicioModule } from '../solicitudes-servicio/solicitudes-servicio.module';
import { PortalObraController } from './portal-obra.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Obra, Company, AgendaObra, GarantiaObra]), ObrasModule, CarpinteriaPdfModule, SolicitudesServicioModule],
  controllers: [PortalObraController],
})
export class PortalObraModule {}
