import { Column, Entity, PrimaryGeneratedColumn, OneToMany, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { Exclude } from 'class-transformer';

export enum CanalPreferido {
    DELIVERY = 'delivery',
    MESA = 'mesa',
    MOSTRADOR = 'mostrador',
    ONLINE = 'online',
}

export enum SegmentoCliente {
    VIP = 'vip',
    REGULAR = 'regular',
    NUEVO = 'nuevo',
}

@Entity('customers')
export class Customer {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    nombre: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    apellido?: string;

    @Column({ type: 'varchar', length: 20, nullable: true })
    telefono?: string;

    /** El "si no atiendo, llamá a…" del mostrador. */
    @Column({ type: 'varchar', length: 20, nullable: true })
    telefono_alternativo?: string;

    /** DNI o CUIT: la liquidación B2B y la factura lo piden. */
    @Column({ type: 'varchar', length: 20, nullable: true })
    documento?: string;

    /** consumidor_final | monotributo | responsable_inscripto | exento */
    @Column({ type: 'varchar', length: 30, nullable: true })
    condicion_iva?: string;

    /** Persona de contacto (clientes empresa: con quién se habla). */
    @Column({ type: 'varchar', length: 120, nullable: true })
    contacto?: string;

    @Column({ type: 'varchar', length: 200, nullable: true })
    email?: string;

    @Column({ type: 'date', nullable: true })
    fecha_nacimiento?: Date;

    @Column({ type: 'enum', enum: CanalPreferido, nullable: true })
    canal_preferido?: CanalPreferido;

    @Column({ type: 'text', nullable: true })
    direccion_principal?: string;

    @Column({ type: 'enum', enum: SegmentoCliente, default: SegmentoCliente.NUEVO })
    segmento: SegmentoCliente;

    /**
     * B2C = el vecino que trae su heladera. B2B = la marca o aseguradora que
     * deriva equipos en garantía y liquida a fin de mes (export del sub-6).
     */
    @Column({ type: 'varchar', length: 5, default: 'b2c' })
    tipo: 'b2c' | 'b2b';

    @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
    total_compras_historico: number;

    @Column({ type: 'int', default: 0 })
    cantidad_visitas: number;

    @Column({ type: 'date', nullable: true })
    ultima_visita?: Date;

    @Column({ type: 'text', nullable: true })
    notas?: string;

    @Column({ type: 'boolean', default: true })
    activo: boolean;

    @Column({ type: 'timestamptz' })
    created_at: Date;

    // ─── Campos Web Store ───────────────────────────────────

    /**
     * Igual que en User: permite revocar el JWT del cliente web (cerrar
     * sesión, vincular la cuenta a otra) sin esperar a que expire.
     */
    @Column({ name: 'token_version', type: 'int', default: 0 })
    @Exclude()
    tokenVersion: number;

    // El id de Google identifica la cuenta del cliente en un tercero: no tiene
    // por qué salir en una respuesta de la API.

    @Index()
    @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
    @Exclude()
    google_id?: string;

    @Column({ type: 'text', nullable: true })
    avatar_url?: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    ciudad?: string;

    @Column({ type: 'varchar', length: 20, nullable: true })
    codigo_postal?: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    piso_depto?: string;

    @Column({ type: 'text', nullable: true })
    notas_entrega?: string;

    @Column({ type: 'boolean', default: false })
    is_web_user: boolean;

    @Column({ type: 'boolean', default: false })
    onboarding_completed: boolean;

    // ─── Relaciones ─────────────────────────────────────────

    @ManyToOne(() => Company, { nullable: true })
    @JoinColumn({ name: 'company_id' })
    company: Company;

    @Index()
    @Column({ name: 'company_id', nullable: true })
    companyId: string;
}
