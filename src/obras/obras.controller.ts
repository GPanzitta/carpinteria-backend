import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { ObrasService } from './obras.service';
import type { CalculoAberturaInput } from '../modena/motor-modena.util';
import type { OpcionesOptimizacion } from '../optimizador/optimizador-corte.util';
import type { EstadoFabricacionAbertura } from './entities/abertura-obra.entity';

@Controller('obras')
@Auth()
export class ObrasController {
  constructor(private readonly obrasService: ObrasService) {}

  @Get('config-precios')
  getConfigPrecios(@GetUser() user: User) {
    return this.obrasService.obtenerOCrearConfigPrecios(user.companyId!);
  }

  @Patch('config-precios')
  updateConfigPrecios(@GetUser() user: User, @Body() body: any) {
    return this.obrasService.actualizarConfigPrecios(user.companyId!, body);
  }

  @Post('actualizar-dolar')
  actualizarDolar(@GetUser() user: User, @Body() body: any) {
    return this.obrasService.actualizarDolarYSincronizar(user.companyId!, body);
  }

  @Get('monitor-planta')
  monitorPlanta(@GetUser() user: User) {
    return this.obrasService.monitorPlanta(user.companyId!);
  }

  @Get('analitica')
  analitica(@GetUser() user: User) {
    return this.obrasService.analiticaComercial(user.companyId!);
  }

  @Get('mes/estaciones')
  mesEstaciones(@GetUser() user: User) {
    return this.obrasService.obtenerEstacionesMes(user.companyId!);
  }

  @Post('mes/escanear-qr')
  escanearQr(@GetUser() user: User, @Body() body: { qr: string; operario?: string }) {
    return this.obrasService.escanearQrAbertura(user.companyId!, body.qr, body.operario);
  }

  @Get('mes/tiempos')
  metricasTiemposMes(@GetUser() user: User) {
    return this.obrasService.obtenerMetricasTiemposMes(user.companyId!);
  }

  @Post('mrp-consolidado')
  mrpConsolidado(@GetUser() user: User, @Body() body: { obraIds?: string[] }) {
    return this.obrasService.calcularMrpMultiObra(user.companyId!, body?.obraIds ?? []);
  }

  @Get('planificacion-capacidad')
  planificacionCapacidad(@GetUser() user: User) {
    return this.obrasService.obtenerPlanificacionCapacidad(user.companyId!);
  }

  @Post('cotizar-item')
  cotizarItem(@GetUser() user: User, @Body() body: any) {
    return this.obrasService.cotizarItemParaPortal(user.companyId!, {
      ...body,
      tipologia: String(body?.tipologia || 'VCDVH').toUpperCase(),
      anchoMm: Number(body?.anchoMm || 1500),
      altoMm: Number(body?.altoMm || 1100),
      cantidad: 1,
    });
  }

  @Post('preview-whatsapp')
  previewWhatsapp(@GetUser() user: User, @Body() body: any) {
    return this.obrasService.previewWhatsappExpress(user.companyId!, body);
  }

  @Get('despacho/caballetes')
  despachoCaballetes(@GetUser() user: User) {
    return this.obrasService.obtenerCaballetesDespacho(user.companyId!);
  }

  @Get()
  listar(@GetUser() user: User) {
    return this.obrasService.listarObras(user.companyId!);
  }

  @Get(':id')
  obtener(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.obrasService.obtenerObra(user.companyId!, id);
  }

  @Post()
  crear(@GetUser() user: User, @Body() body: any) {
    return this.obrasService.crearObra(user.companyId!, body);
  }

  @Post(':id/aberturas')
  agregarAbertura(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CalculoAberturaInput & { etiqueta?: string; ubicacionObra?: string },
  ) {
    return this.obrasService.agregarAbertura(user.companyId!, id, body);
  }

  @Post(':id/recalcular-precios')
  recalcular(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.obrasService.recalcularPreciosObra(user.companyId!, id);
  }

  @Post(':id/conversion-masiva')
  conversionMasiva(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { lineaSistema?: string; colorAluminio?: string; tipoVidrio?: 'SIMPLE' | 'DVH'; composicionVidrio?: string; conPremarco?: boolean },
  ) {
    return this.obrasService.conversionMasivaObra(user.companyId!, id, body);
  }

  @Post(':id/optimizar')
  optimizar(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body?: OpcionesOptimizacion) {
    return this.obrasService.optimizarObra(user.companyId!, id, body || {});
  }

  @Post(':id/aprobar')
  aprobar(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body?: { senaRecibida?: number }) {
    return this.obrasService.aprobarObra(user.companyId!, id, body?.senaRecibida ?? 0);
  }

  @Post(':id/registrar-pago')
  registrarPago(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body: { monto: number }) {
    return this.obrasService.registrarPagoObra(user.companyId!, id, body.monto);
  }

  @Get(':id/canal-envio')
  canalEnvio(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.obrasService.obtenerDatosEnvio(user.companyId!, id);
  }

  @Post(':id/clonar')
  clonar(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: { nombreObra?: string; customerId?: string; clienteNombre?: string; direccionObra?: string; colorAluminio?: string },
  ) {
    return this.obrasService.clonarObra(user.companyId!, id, body);
  }

  @Post(':id/express')
  actualizarExpress(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: any,
  ) {
    return this.obrasService.actualizarPresupuestoExpress(user.companyId!, id, body);
  }

  @Post(':id/enviar-correo')
  enviarCorreo(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { email: string; adjuntarPedidoVidrios?: boolean; adjuntarOrdenCorte?: boolean },
  ) {
    return this.obrasService.enviarCorreoPresupuesto(user.companyId!, id, body.email, {
      adjuntarPedidoVidrios: Boolean(body.adjuntarPedidoVidrios),
      adjuntarOrdenCorte: Boolean(body.adjuntarOrdenCorte),
    });
  }

  @Patch(':id/datos')
  actualizarDatosObra(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: {
      nombreObra?: string;
      customerId?: string | null;
      clienteNombre?: string;
      direccionObra?: string;
      observaciones?: string;
      datosSolicitudJson?: Record<string, any>;
    },
  ) {
    return this.obrasService.actualizarDatosObra(user.companyId!, id, body);
  }

  @Patch('aberturas/:aberturaId')
  actualizarAbertura(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
    @Body() body: any,
  ) {
    return this.obrasService.actualizarAbertura(user.companyId!, aberturaId, body);
  }

  @Post('aberturas/:aberturaId/duplicar')
  duplicarAbertura(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
  ) {
    return this.obrasService.duplicarAbertura(user.companyId!, aberturaId);
  }

  @Delete('aberturas/:aberturaId')
  eliminarAbertura(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
  ) {
    return this.obrasService.eliminarAbertura(user.companyId!, aberturaId);
  }

  @Patch('aberturas/:aberturaId/estado')
  cambiarEstadoAbertura(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
    @Body() body: { estado: EstadoFabricacionAbertura },
  ) {
    return this.obrasService.cambiarEstadoAbertura(user.companyId!, aberturaId, body.estado);
  }

  @Post('aberturas/:aberturaId/mes-evento')
  registrarEventoMes(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
    @Body() body: { accion: 'INICIAR' | 'COMPLETAR'; operario?: string; estacion?: string },
  ) {
    return this.obrasService.registrarEventoMes(user.companyId!, aberturaId, body);
  }

  @Patch('aberturas/:aberturaId/calidad')
  guardarCalidad(
    @GetUser() user: User,
    @Param('aberturaId', ParseUUIDPipe) aberturaId: string,
    @Body() body: { aprobado?: boolean; caballete?: string; observaciones?: string; checklist?: Record<string, boolean> },
  ) {
    return this.obrasService.guardarCalidadYCaballete(user.companyId!, aberturaId, body);
  }
}
