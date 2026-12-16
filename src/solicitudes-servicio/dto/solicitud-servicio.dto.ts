import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class FotoSolicitudDto {
  @IsString()
  @IsNotEmpty()
  url!: string;

  @IsOptional()
  @IsString()
  miniatura?: string;

  @IsOptional()
  @IsString()
  nota?: string;

  @IsOptional()
  @IsString()
  detalle?: string;

  @IsOptional()
  @IsString()
  nombre?: string;
}

export class CrearSolicitudServicioPublicaDto {
  @IsString({ message: 'Indicá tu nombre o razón social.' })
  @IsNotEmpty({ message: 'Indicá tu nombre o razón social.' })
  @MaxLength(160)
  clienteNombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  documento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  condicionIva?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  localidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  referenciaAcceso?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  tipoTrabajo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  titulo?: string;

  @IsString({ message: 'Contanos brevemente qué trabajo o servicio necesitás.' })
  @IsNotEmpty({ message: 'Contanos brevemente qué trabajo o servicio necesitás.' })
  @MaxLength(2500)
  descripcion!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  tipologia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  lineaSistema?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  colorAluminio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  tipoVidrio?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(12000)
  anchoMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(6000)
  altoMm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  cantidad?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  urgencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  franjaHoraria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  diasDisponibles?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FotoSolicitudDto)
  fotos?: FotoSolicitudDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FotoSolicitudDto)
  fotosObra?: FotoSolicitudDto[];

  @IsOptional()
  @IsUUID()
  companyId?: string;
}

export class ListarSolicitudesQueryDto {
  @IsOptional()
  @IsIn(['nuevo', 'historial'])
  estado?: 'nuevo' | 'historial';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  porPagina?: number;
}

export class AceptarSolicitudServicioDto {
  @IsOptional()
  @IsUUID('4', { message: 'El cliente seleccionado no es válido.' })
  customerId?: string | null;

  @IsOptional()
  @IsBoolean()
  crearClienteNuevo?: boolean;

  @IsOptional()
  @IsBoolean()
  agendarVisita?: boolean;

  @IsOptional()
  @IsIn(['MEDICION', 'COLOCACION', 'ENTREGA'])
  agendaTipo?: 'MEDICION' | 'COLOCACION' | 'ENTREGA';

  @IsOptional()
  @IsString()
  @MaxLength(30)
  agendaFecha?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  agendaFranja?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  instalador?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  localidad?: string | null;

  @IsOptional()
  @IsBoolean()
  crearObraBorrador?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  nombreObra?: string | null;
}

export class AgendarDesdePedidoDto {
  @IsIn(['MEDICION', 'COLOCACION', 'ENTREGA'])
  tipo!: 'MEDICION' | 'COLOCACION' | 'ENTREGA';

  @IsString()
  @IsNotEmpty({ message: 'Elegí la fecha de la visita o entrega.' })
  @MaxLength(30)
  fecha!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  franjaHoraria?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  instalador?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notas?: string | null;
}

export class CrearObraDesdePedidoDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  nombreObra?: string | null;
}

export class RechazarSolicitudServicioDto {
  @IsString({ message: 'Indicá el motivo del rechazo.' })
  @IsNotEmpty({ message: 'Indicá el motivo del rechazo.' })
  @MaxLength(500)
  motivo!: string;
}
