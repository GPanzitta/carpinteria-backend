import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../auth/entities/user.entity';
import { PostventaService } from './postventa.service';

@Controller('postventa')
export class PostventaController {
  constructor(private readonly service: PostventaService) {}

  @Get('garantias')
  @Auth()
  listarGarantias(@GetUser() user: User) {
    return this.service.listarGarantias(user.companyId!);
  }

  @Post('garantias')
  @Auth()
  crearGarantia(@GetUser() user: User, @Body() body: any) {
    return this.service.crearGarantia(user.companyId!, body);
  }

  @Patch('garantias/:id')
  @Auth()
  actualizarGarantia(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body: any) {
    return this.service.actualizarGarantia(user.companyId!, id, body);
  }

  @Get('catalogo-publico')
  listarCatalogoPublico(
    @Query('q') q?: string,
    @Query('familia') familia?: string,
    @Query('linea') linea?: string,
    @Query('vidrio') vidrio?: string,
    @Query('color') color?: string,
    @Query('ambiente') ambiente?: string,
    @Query('soloStock') soloStock?: string,
    @Query('precioMin') precioMin?: string,
    @Query('precioMax') precioMax?: string,
    @Query('orden') orden?: string,
  ) {
    return this.service.listarCatalogoPublico(undefined, {
      q,
      familia,
      linea,
      vidrio,
      color,
      ambiente,
      soloStock: soloStock === '1' || soloStock === 'true',
      precioMin: precioMin ? Number(precioMin) : undefined,
      precioMax: precioMax ? Number(precioMax) : undefined,
      orden,
    });
  }

  @Get('catalogo')
  @Auth()
  listarCatalogoEmpresa(@GetUser() user: User) {
    return this.service.listarCatalogoPublico(user.companyId!);
  }

  @Post('catalogo')
  @Auth()
  crearCatalogo(@GetUser() user: User, @Body() body: any) {
    return this.service.crearItemCatalogo(user.companyId!, body);
  }

  @Get('busqueda')
  @Auth()
  buscar(@GetUser() user: User, @Query('q') q: string) {
    return this.service.busquedaGlobal(user.companyId!, q);
  }
}
