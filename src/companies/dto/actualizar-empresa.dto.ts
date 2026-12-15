import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class ActualizarEmpresaDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  cuit?: string;

  @IsOptional()
  @IsString()
  razon_social?: string;

  @IsOptional()
  @IsString()
  condicion_iva?: string;

  @IsOptional()
  @IsString()
  iibb?: string;

  @IsOptional()
  @IsString()
  inicio_actividades?: string;
}

export class MarcarPrimerosPasosDto {
  @IsOptional()
  @IsBoolean()
  primeros_pasos_cerrado?: boolean;
}
