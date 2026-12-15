import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ObrasModule } from '../obras/obras.module';
import { CompaniesModule } from '../companies/companies.module';
import { CarpinteriaPdfService } from './carpinteria-pdf.service';
import { CarpinteriaPdfController } from './carpinteria-pdf.controller';

@Module({
  imports: [AuthModule, forwardRef(() => ObrasModule), CompaniesModule],
  controllers: [CarpinteriaPdfController],
  providers: [CarpinteriaPdfService],
  exports: [CarpinteriaPdfService],
})
export class CarpinteriaPdfModule {}
