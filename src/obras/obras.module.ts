import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { OptimizadorModule } from '../optimizador/optimizador.module';
import { PanolModule } from '../panol/panol.module';
import { EventsModule } from '../events/events.module';
import { MensajesModule } from '../mensajes/mensajes.module';
import { ModenaModule } from '../modena/modena.module';
import { CompaniesModule } from '../companies/companies.module';
import { CarpinteriaPdfModule } from '../carpinteria-pdf/carpinteria-pdf.module';
import { Customer } from '../customers/entities/customer.entity';
import { Obra } from './entities/obra.entity';
import { AberturaObra } from './entities/abertura-obra.entity';
import { ConfigPreciosCarpinteria } from './entities/config-precios.entity';
import { ObrasService } from './obras.service';
import { ObrasController } from './obras.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Obra, AberturaObra, ConfigPreciosCarpinteria, Customer]),
    AuthModule,
    OptimizadorModule,
    PanolModule,
    EventsModule,
    MensajesModule,
    ModenaModule,
    CompaniesModule,
    forwardRef(() => CarpinteriaPdfModule),
  ],
  controllers: [ObrasController],
  providers: [ObrasService],
  exports: [ObrasService, TypeOrmModule],
})
export class ObrasModule {}
