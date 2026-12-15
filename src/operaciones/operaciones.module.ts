import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { ObrasModule } from '../obras/obras.module';
import { PanolModule } from '../panol/panol.module';
import { AgendaObra } from './entities/agenda-obra.entity';
import { CompraMaterial } from './entities/compra-material.entity';
import { GastoCarpinteria } from './entities/gasto-carpinteria.entity';
import { HerramientaCarpinteria } from './entities/herramienta-carpinteria.entity';
import { OperacionesService } from './operaciones.service';
import { OperacionesController } from './operaciones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgendaObra, CompraMaterial, GastoCarpinteria, HerramientaCarpinteria]),
    AuthModule,
    ObrasModule,
    PanolModule,
  ],
  controllers: [OperacionesController],
  providers: [OperacionesService],
  exports: [OperacionesService],
})
export class OperacionesModule {}
