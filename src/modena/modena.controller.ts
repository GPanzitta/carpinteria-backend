import { Body, Controller, Get, Header, Param, Patch, Post, Query } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { ModenaService } from './modena.service';
import type { CalculoAberturaInput } from './motor-modena.util';
import type { IngenieriaLogikalInput } from './ingenieria-logikal.util';

@Controller('modena')
@Auth()
export class ModenaController {
  constructor(private readonly modenaService: ModenaService) {}

  @Get('extrusoras')
  listarExtrusoras() {
    return this.modenaService.obtenerCatalogosExtrusoras();
  }

  @Get('perfiles')
  listarPerfiles(
    @GetUser() user: User,
    @Query('linea') linea?: string,
    @Query('extrusora') extrusora?: string,
  ) {
    return this.modenaService.listarPerfiles(user.companyId!, { linea, extrusora });
  }

  @Patch('perfiles/:codigo')
  actualizarPerfil(
    @GetUser() user: User,
    @Param('codigo') codigo: string,
    @Body() body: { precioKgOverride?: number | null; largoBarraMm?: number; linea?: string },
  ) {
    return this.modenaService.actualizarPerfil(user.companyId!, codigo, body);
  }

  @Post('perfiles/importar-masivo')
  importarPerfilesMasivo(@GetUser() user: User, @Body() body: any) {
    return this.modenaService.importarPerfilesMasivo(user.companyId!, body || {});
  }

  @Post('exportar-dxf')
  @Header('Content-Type', 'application/dxf; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="abertura-cad.dxf"')
  exportarDxf(@Body() body: any) {
    return this.modenaService.generarDxfSingle(body || {});
  }

  @Get('accesorios')
  listarAccesorios(@GetUser() user: User) {
    return this.modenaService.listarAccesorios(user.companyId!);
  }

  @Patch('accesorios/:codigo')
  actualizarAccesorio(
    @GetUser() user: User,
    @Param('codigo') codigo: string,
    @Body() body: { precioUnitario: number },
  ) {
    return this.modenaService.actualizarAccesorio(user.companyId!, codigo, body);
  }

  @Post('accesorios/ajuste-masivo')
  ajusteMasivoAccesorios(
    @GetUser() user: User,
    @Body() body: { porcentaje: number; tipo?: string },
  ) {
    return this.modenaService.ajusteMasivoAccesorios(user.companyId!, body.porcentaje, body.tipo);
  }

  @Get('vidrios')
  listarVidrios(@GetUser() user: User) {
    return this.modenaService.listarVidrios(user.companyId!);
  }

  @Patch('vidrios/:codigo')
  actualizarVidrio(
    @GetUser() user: User,
    @Param('codigo') codigo: string,
    @Body() body: { precioM2: number },
  ) {
    return this.modenaService.actualizarVidrio(user.companyId!, codigo, body);
  }

  @Post('calcular')
  calcular(@Body() body: CalculoAberturaInput) {
    return this.modenaService.calcularAbertura(body);
  }

  @Post('calcular-compuesto')
  calcularCompuesto(
    @Body() body: { modulos: CalculoAberturaInput[]; codigoAcople: '6213' | '6261' | '6262' | '6265'; altoUnionMm: number },
  ) {
    return this.modenaService.calcularAcopleCompuesto(body);
  }

  @Post('comparar-dvh')
  compararDvh(@Body() body: { areaM2: number; precioM2Simple?: number; precioM2Dvh?: number }) {
    return this.modenaService.compararSimpleVsDvh(body);
  }

  @Post('ingenieria-logikal')
  ingenieriaLogikal(@Body() body: IngenieriaLogikalInput) {
    return this.modenaService.calcularIngenieria(body);
  }
}
