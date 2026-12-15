import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { FacturacionService } from './facturacion.service';

@Controller('facturacion')
@Auth()
export class FacturacionController {
  constructor(private readonly facturacionService: FacturacionService) {}

  @Get('config')
  obtenerConfig(@GetUser() user: User) {
    return this.facturacionService.obtenerConfigFiscal(user.companyId!);
  }

  @Patch('config')
  actualizarConfig(@GetUser() user: User, @Body() body: any) {
    return this.facturacionService.actualizarConfigFiscal(user.companyId!, body || {});
  }

  @Get('comprobantes')
  listarComprobantes(@GetUser() user: User) {
    return this.facturacionService.listarFacturas(user.companyId!);
  }

  @Post('emitir')
  emitir(@GetUser() user: User, @Body() body: any) {
    return this.facturacionService.emitirComprobante(user.companyId!, body || {});
  }

  @Post(':id/nota-credito')
  notaCredito(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.facturacionService.emitirNotaCreditoAnulacion(user.companyId!, id);
  }

  @Get(':id/pdf')
  async descargarPdf(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const { pdf, nombreArchivo } = await this.facturacionService.generarPdfFactura(user.companyId!, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${nombreArchivo}"`);
    res.send(pdf);
  }
}
