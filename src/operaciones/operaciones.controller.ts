import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { OperacionesService } from './operaciones.service';

@Controller('operaciones')
@Auth()
export class OperacionesController {
  constructor(private readonly service: OperacionesService) {}

  // Agenda y Rutas
  @Get('agenda')
  listarAgenda(@GetUser() user: User) {
    return this.service.listarAgenda(user.companyId!);
  }

  @Post('agenda')
  crearAgenda(@GetUser() user: User, @Body() body: any) {
    return this.service.crearAgenda(user.companyId!, body);
  }

  @Patch('agenda/:id/estado')
  estadoAgenda(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body: { estado: any }) {
    return this.service.actualizarEstadoAgenda(user.companyId!, id, body.estado);
  }

  @Get('agenda/ruta')
  ruta(@GetUser() user: User, @Query('fecha') fecha?: string) {
    return this.service.generarRutaGoogleMaps(user.companyId!, fecha || new Date().toISOString().slice(0, 10));
  }

  // Compras por Faltantes
  @Get('compras')
  listarCompras(@GetUser() user: User) {
    return this.service.listarCompras(user.companyId!);
  }

  @Post('compras/faltantes/:obraId')
  generarFaltantes(
    @GetUser() user: User,
    @Param('obraId', ParseUUIDPipe) obraId: string,
    @Body() body?: { proveedorNombre?: string },
  ) {
    return this.service.generarOcPorFaltantes(user.companyId!, obraId, body?.proveedorNombre);
  }

  @Post('compras/:ocId/recibir')
  recibirOc(@GetUser() user: User, @Param('ocId', ParseUUIDPipe) ocId: string) {
    return this.service.recibirOcEnPanol(user.companyId!, ocId);
  }

  @Post('compras/:ocId/pagar')
  pagarOc(@GetUser() user: User, @Param('ocId', ParseUUIDPipe) ocId: string) {
    return this.service.pagarOc(user.companyId!, ocId);
  }

  // Gastos
  @Get('gastos')
  listarGastos(@GetUser() user: User) {
    return this.service.listarGastos(user.companyId!);
  }

  @Post('gastos')
  crearGasto(@GetUser() user: User, @Body() body: any) {
    return this.service.crearGasto(user.companyId!, body);
  }

  // Herramientas
  @Get('herramientas')
  listarHerramientas(@GetUser() user: User) {
    return this.service.listarHerramientas(user.companyId!);
  }

  @Post('herramientas')
  crearHerramienta(@GetUser() user: User, @Body() body: any) {
    return this.service.crearHerramienta(user.companyId!, body);
  }

  @Patch('herramientas/:id/estado')
  estadoHerramienta(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body: { estado: any }) {
    return this.service.cambiarEstadoHerramienta(user.companyId!, id, body.estado);
  }
}
