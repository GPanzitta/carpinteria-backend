import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Obra } from '../obras/entities/obra.entity';
import { PanolModule } from '../panol/panol.module';
import { OptimizadorService } from './optimizador.service';
import { OptimizadorController } from './optimizador.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Obra]), PanolModule, AuthModule],
  controllers: [OptimizadorController],
  providers: [OptimizadorService],
  exports: [OptimizadorService],
})
export class OptimizadorModule {}
