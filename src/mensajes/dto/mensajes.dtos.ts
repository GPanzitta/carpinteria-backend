import {
  IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength,
} from 'class-validator';

import type { CanalPlantilla, ContextoPlantilla } from '../plantilla.util';
import { CANALES } from '../plantilla.util';

const CONTEXTOS: ContextoPlantilla[] = ['orden', 'turno', 'cliente'];

export class CrearPlantillaDto {
  @IsString() @MinLength(1) @MaxLength(80)
  nombre: string;

  @IsString() @MinLength(1) @MaxLength(2000)
  texto: string;

  @IsIn(CONTEXTOS)
  contexto: ContextoPlantilla;

  @IsIn(CANALES) @IsOptional()
  canal?: CanalPlantilla;

  @IsString() @MaxLength(150) @IsOptional()
  asunto?: string;

  @IsBoolean() @IsOptional()
  activa?: boolean;

  @IsInt() @Min(0) @Max(999) @IsOptional()
  orden_visual?: number;
}

/** Todo opcional: el editor manda solo lo que tocó. En las del sistema, `contexto` rebota. */
export class EditarPlantillaDto {
  @IsString() @MinLength(1) @MaxLength(80) @IsOptional()
  nombre?: string;

  @IsIn(CANALES) @IsOptional()
  canal?: CanalPlantilla;

  @IsString() @MaxLength(150) @IsOptional()
  asunto?: string;

  @IsString() @MinLength(1) @MaxLength(2000) @IsOptional()
  texto?: string;

  @IsIn(CONTEXTOS) @IsOptional()
  contexto?: ContextoPlantilla;

  @IsBoolean() @IsOptional()
  activa?: boolean;

  @IsInt() @Min(0) @Max(999) @IsOptional()
  orden_visual?: number;
}

/** El registro del envío. No es el envío: WhatsApp lo abre el ERP. */
export class RegistrarEnvioDto {
  @IsUUID()
  orden_id: string;

  @IsUUID()
  plantilla_id: string;
}
