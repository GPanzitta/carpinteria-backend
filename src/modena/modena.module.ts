import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { PerfilAluminio } from './entities/perfil-aluminio.entity';
import { AccesorioAluminio } from './entities/accesorio-aluminio.entity';
import { VidrioCarpinteria } from './entities/vidrio-carpinteria.entity';
import { ModenaService } from './modena.service';
import { ModenaController } from './modena.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PerfilAluminio, AccesorioAluminio, VidrioCarpinteria]), AuthModule],
  controllers: [ModenaController],
  providers: [ModenaService],
  exports: [ModenaService, TypeOrmModule],
})
export class ModenaModule {}
