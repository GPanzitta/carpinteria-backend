import { Body, Controller, Get, Post, Query } from '@nestjs/common';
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

  @Post('barras/ajustar')
  ajustarBarra(
    @GetUser() user: User,
    @Body() body: { codigoPerfil: string; colorAluminio: string; deltaBarras: number; ubicacionRack?: string },
  ) {
    return this.panolService.ajustarBarra(user.companyId!, body);
  }

  @Post('retazos')
  registrarRetazo(
    @GetUser() user: User,
    @Body() body: { codigoPerfil: string; colorAluminio: string; largoMm: number; ubicacionRack?: string },
  ) {
    return this.panolService.registrarRetazo(user.companyId!, body);
  }
}
