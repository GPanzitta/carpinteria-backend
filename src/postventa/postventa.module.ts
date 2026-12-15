import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Obra } from '../obras/entities/obra.entity';
import { Customer } from '../customers/entities/customer.entity';
import { PerfilAluminio } from '../modena/entities/perfil-aluminio.entity';
import { AccesorioAluminio } from '../modena/entities/accesorio-aluminio.entity';
import { RetazoAluminio } from '../panol/entities/retazo-aluminio.entity';
import { GarantiaObra } from './entities/garantia-obra.entity';
import { AberturaCatalogo } from './entities/abertura-catalogo.entity';
import { PostventaService } from './postventa.service';
import { PostventaController } from './postventa.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GarantiaObra,
      AberturaCatalogo,
      Obra,
      Customer,
      PerfilAluminio,
      AccesorioAluminio,
      RetazoAluminio,
    ]),
    AuthModule,
  ],
  controllers: [PostventaController],
  providers: [PostventaService],
  exports: [PostventaService],
})
export class PostventaModule {}
