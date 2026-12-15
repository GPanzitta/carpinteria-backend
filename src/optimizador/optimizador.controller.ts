import { Body, Controller, Header, Post } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { OptimizadorService } from './optimizador.service';
import type { CorteRequeridoInput, OpcionesOptimizacion } from './optimizador-corte.util';

@Controller('optimizador')
@Auth()
export class OptimizadorController {
  constructor(private readonly optimizadorService: OptimizadorService) {}

  @Post('simular')
  simular(
    @GetUser() user: User,
    @Body() body: { cortes: CorteRequeridoInput[]; opciones?: OpcionesOptimizacion; usarRetazosPanol?: boolean },
  ) {
    return this.optimizadorService.simularConRetazosPanol(
      user.companyId!,
      body.cortes ?? [],
      body.opciones ?? {},
      body.usarRetazosPanol !== false,
    );
  }

  @Post('csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="plan-corte-cnc.csv"')
  async exportarCsv(
    @GetUser() user: User,
    @Body() body: { cortes: CorteRequeridoInput[]; opciones?: OpcionesOptimizacion; usarRetazosPanol?: boolean },
  ) {
    const res = await this.optimizadorService.simularConRetazosPanol(
      user.companyId!,
      body.cortes ?? [],
      body.opciones ?? {},
      body.usarRetazosPanol !== false,
    );
    return this.optimizadorService.generarCsv(res);
  }

  @Post('lote-obras')
  loteObras(
    @GetUser() user: User,
    @Body() body: { obraIds: string[]; usarRetazosPanol?: boolean; opciones?: OpcionesOptimizacion },
  ) {
    return this.optimizadorService.simularLoteMultiObra(
      user.companyId!,
      body.obraIds ?? [],
      body.usarRetazosPanol !== false,
      body.opciones ?? {},
    );
  }

  @Post('vidrio-2d')
  vidrio2d(
    @GetUser() user: User,
    @Body() body: { obraIds: string[]; anchoPlanchaMm?: number; altoPlanchaMm?: number },
  ) {
    return this.optimizadorService.optimizarVidriosMultiObra(
      user.companyId!,
      body.obraIds ?? [],
      body.anchoPlanchaMm || 3210,
      body.altoPlanchaMm || 2400,
    );
  }
}
