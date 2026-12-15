import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StockPerfil } from './entities/stock-perfil.entity';
import { RetazoAluminio } from './entities/retazo-aluminio.entity';
import { PanolService } from './panol.service';
import { PanolController } from './panol.controller';

@Module({
  imports: [TypeOrmModule.forFeature([StockPerfil, RetazoAluminio]), AuthModule],
  controllers: [PanolController],
  providers: [PanolService],
  exports: [PanolService, TypeOrmModule],
})
export class PanolModule {}
