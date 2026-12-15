import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Company } from '../companies/entities/company.entity';
import { Obra } from '../obras/entities/obra.entity';
import { ConfigFiscalAfip } from './entities/config-fiscal-afip.entity';
import { FacturaElectronica } from './entities/factura-electronica.entity';
import { FacturacionService } from './facturacion.service';
import { FacturacionController } from './facturacion.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConfigFiscalAfip, FacturaElectronica, Obra, Company]),
    AuthModule,
  ],
  controllers: [FacturacionController],
  providers: [FacturacionService],
  exports: [FacturacionService],
})
export class FacturacionModule {}
