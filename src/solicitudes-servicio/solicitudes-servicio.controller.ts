import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { UserProtected } from '../auth/decorators/user-protected.decorator';
import { User } from '../auth/entities/user.entity';
import { Roles } from '../enums/roles.enum';
import {
  AceptarSolicitudServicioDto,
  AgendarDesdePedidoDto,
  CrearObraDesdePedidoDto,
  ListarSolicitudesQueryDto,
  RechazarSolicitudServicioDto,
} from './dto/solicitud-servicio.dto';
import { SolicitudesServicioService } from './solicitudes-servicio.service';

@Controller('solicitudes-servicio')
@UserProtected(Roles.ADMIN, Roles.MOSTRADOR)
export class SolicitudesServicioController {
  constructor(private readonly service: SolicitudesServicioService) {}

  @Get()
  listar(@GetUser() user: User, @Query() query: ListarSolicitudesQueryDto) {
    return this.service.listar(user.companyId!, query);
  }

  @Get(':id')
  detalle(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.detalle(user.companyId!, id);
  }

  @Patch(':id/aceptar')
  aceptar(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AceptarSolicitudServicioDto,
  ) {
    return this.service.aceptar(user.companyId!, id, dto, user);
  }

  @Post(':id/agendar')
  agendar(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AgendarDesdePedidoDto,
  ) {
    return this.service.agendarDesdeAceptado(user.companyId!, id, dto);
  }

  @Post(':id/crear-obra')
  crearObra(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CrearObraDesdePedidoDto,
  ) {
    return this.service.crearObraParaAceptado(user.companyId!, id, dto);
  }

  @Patch(':id/rechazar')
  rechazar(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RechazarSolicitudServicioDto,
  ) {
    return this.service.rechazar(user.companyId!, id, dto, user);
  }
}
