import { Body, Controller, Get, Header, Param, Patch, Post, Query } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { PanolService } from './panol.service';

@Controller('panol')
@Auth()
export class PanolController {
  constructor(private readonly panolService: PanolService) {}

  @Get('barras')
  listarBarras(@GetUser() user: User) {
    return this.panolService.listarBarras(user.companyId!);
  }

  @Get('retazos')
  listarRetazos(@GetUser() user: User, @Query('todos') todos?: string) {
    return this.panolService.listarRetazos(user.companyId!, todos !== '1');
  }

  @Get('valorizacion')
  obtenerValorizacion(@GetUser() user: User) {
    return this.panolService.obtenerValorizacionPanol(user.companyId!);
  }

  @Get('retazos/buscar/:codigoRetazo')
  buscarPorCodigo(@GetUser() user: User, @Param('codigoRetazo') codigoRetazo: string) {
    return this.panolService.buscarPorCodigo(user.companyId!, codigoRetazo);
  }

  @Post('retazos/match-corte')
  buscarMatchParaCorte(
    @GetUser() user: User,
    @Body() body: { codigoPerfil?: string; colorAluminio?: string; medidaRequeridaMm: number; kerfMm?: number },
  ) {
    return this.panolService.buscarMatchParaCorte(user.companyId!, body);
  }

  @Get('etiquetas-retazos')
  @Header('Content-Type', 'text/html; charset=utf-8')
  etiquetasRetazos(@GetUser() user: User, @Query('codigoPerfil') codigoPerfil?: string) {
    return this.panolService.generarHtmlEtiquetasRetazos(user.companyId!, codigoPerfil);
  }

  @Post('barras/ajustar')
  ajustarBarra(
    @GetUser() user: User,
    @Body()
    body: {
      codigoPerfil: string;
      colorAluminio: string;
      deltaBarras: number;
      ubicacionRack?: string;
      largoBarraMm?: number;
      largoAlternativoMm?: number | null;
      stockMinimoBarras?: number;
      lineaSistema?: string;
    },
  ) {
    return this.panolService.ajustarBarra(user.companyId!, body);
  }

  @Patch('barras/:id')
  configurarBarra(
    @GetUser() user: User,
    @Param('id') id: string,
    @Body() body: { ubicacionRack?: string; stockMinimoBarras?: number; largoBarraMm?: number; largoAlternativoMm?: number | null },
  ) {
    return this.panolService.actualizarStockConfig(user.companyId!, id, body);
  }

  @Post('retazos')
  registrarRetazo(
    @GetUser() user: User,
    @Body()
    body: {
      codigoPerfil: string;
      colorAluminio: string;
      largoMm: number;
      ubicacionRack?: string;
      lineaSistema?: string;
      observaciones?: string;
    },
  ) {
    return this.panolService.registrarRetazo(user.companyId!, body);
  }

  @Post('retazos/masivo')
  registrarRetazosMasivo(
    @GetUser() user: User,
    @Body()
    body: {
      items: Array<{
        codigoPerfil: string;
        colorAluminio: string;
        largoMm: number;
        ubicacionRack?: string;
        lineaSistema?: string;
      }>;
    },
  ) {
    return this.panolService.registrarRetazosMasivos(user.companyId!, body?.items ?? []);
  }

  @Patch('retazos/:id/estado')
  cambiarEstadoRetazo(
    @GetUser() user: User,
    @Param('id') id: string,
    @Body() body: { estado: 'DISPONIBLE' | 'RESERVADO' | 'CONSUMIDO'; obraId?: string | null },
  ) {
    return this.panolService.cambiarEstadoRetazo(user.companyId!, id, body.estado, body.obraId);
  }

  @Post('retazos/reservar-obra')
  reservarParaObra(@GetUser() user: User, @Body() body: { retazoIds: string[]; obraId: string }) {
    return this.panolService.reservarRetazosParaObra(user.companyId!, body?.retazoIds ?? [], body.obraId);
  }

  @Post('retazos/liberar-obra')
  liberarDeObra(@GetUser() user: User, @Body() body: { obraId: string }) {
    return this.panolService.liberarRetazosObra(user.companyId!, body.obraId);
  }
}
