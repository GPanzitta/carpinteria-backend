import { IsBoolean, IsIn, IsDate, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { CanalPreferido, SegmentoCliente } from '../entities/customer.entity';
import { Recortado, RecortadoBordes } from '../../common/recortar-espacios.transform';

/**
 * Los textos cortos entran recortados (`@Recortado`): un «Juan » con espacio
 * final o un «Juan  Perez» rompían la búsqueda por nombre completo y salían
 * así en comprobantes y mensajes. Vale para alta, edición (PartialType) y
 * alta masiva (ParseArrayPipe con transform).
 */
export class CreateCustomerDto {
    /** b2c = cliente final; b2b = marca o aseguradora que deriva equipos. */
    @IsIn(['b2c', 'b2b'])
    @IsOptional()
    tipo?: 'b2c' | 'b2b';

    @Recortado()
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    nombre: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(100)
    apellido?: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(20)
    telefono?: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(20)
    telefono_alternativo?: string;

    /** DNI o CUIT. */
    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(20)
    documento?: string;

    @IsIn(['consumidor_final', 'monotributo', 'responsable_inscripto', 'exento'])
    @IsOptional()
    condicion_iva?: string;

    /** Persona de contacto (clientes empresa). */
    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(120)
    contacto?: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(20)
    codigo_postal?: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(50)
    piso_depto?: string;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(100)
    ciudad?: string;

    @Recortado()
    @IsEmail()
    @IsOptional()
    @MaxLength(200)
    email?: string;

    @IsDate()
    @Type(() => Date)
    @IsOptional()
    fecha_nacimiento?: Date;

    @IsEnum(CanalPreferido)
    @IsOptional()
    canal_preferido?: CanalPreferido;

    @Recortado()
    @IsString()
    @IsOptional()
    @MaxLength(300)
    direccion_principal?: string;

    @RecortadoBordes()
    @IsString()
    @IsOptional()
    @MaxLength(2000)
    notas?: string;

    @IsBoolean()
    @IsOptional()
    activo?: boolean;

    /**
     * VIP se marca a mano desde Clientes (no hay regla automática): la card
     * de la OS y el tablero lo muestran junto al nombre. El alta lo ignora
     * (`create` arranca siempre en 'nuevo'); vale para el PATCH.
     */
    @IsOptional()
    @IsEnum(SegmentoCliente)
    segmento?: SegmentoCliente;

    /**
     * CLI-03: el alta responde 409 CLIENTE_POSIBLE_DUPLICADO con los candidatos
     * si ya hay alguien con el mismo teléfono, documento o correo. Con `true`
     * (el mostrador ya los vio y es otra persona) se crea igual.
     */
    @IsOptional()
    @IsBoolean()
    forzar?: boolean;
}
