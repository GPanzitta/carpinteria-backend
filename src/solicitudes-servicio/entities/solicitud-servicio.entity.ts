import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { Customer } from '../../customers/entities/customer.entity';
import { User } from '../../auth/entities/user.entity';
import { Obra } from '../../obras/entities/obra.entity';
import { AgendaObra } from '../../operaciones/entities/agenda-obra.entity';

export type EstadoSolicitudServicio = 'nuevo' | 'aceptado' | 'rechazado';

export type TipoTrabajoSolicitud =
  | 'MEDICION'
  | 'REPARACION'
  | 'CAMBIO_VIDRIO'
  | 'COLOCACION'
  | 'PRESUPUESTO_A_MEDIDA';

export interface FotoSolicitudCarpinteria {
  url: string;
  miniatura?: string;
  nota?: string;
}

@Entity('solicitudes_servicio_carpinteria')
@Index(['companyId', 'numero'], { unique: true })
@Index(['companyId', 'estado'])
export class SolicitudServicioCarpinteria {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'company_id', type: 'uuid' })
  companyId!: string;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company?: Company;

  /** Correlativo único por empresa: PW-2026-0001. */
  @Column({ type: 'varchar', length: 30 })
  numero!: string;

  @Column({ type: 'varchar', length: 20, default: 'nuevo' })
  estado!: EstadoSolicitudServicio;

  // ─── Datos de contacto dejados por el cliente ───────────────────────────

  @Column({ name: 'cliente_nombre', type: 'varchar', length: 160 })
  clienteNombre!: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  telefono!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  documento!: string | null;

  @Column({ name: 'condicion_iva', type: 'varchar', length: 40, nullable: true })
  condicionIva!: string | null;

  @Column({ type: 'text', nullable: true })
  direccion!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  localidad!: string | null;

  @Column({ name: 'referencia_acceso', type: 'text', nullable: true })
  referenciaAcceso!: string | null;

  // ─── Detalle del pedido / trabajo solicitado ────────────────────────────

  @Column({ name: 'tipo_trabajo', type: 'varchar', length: 60, default: 'REPARACION' })
  tipoTrabajo!: TipoTrabajoSolicitud | string;

  @Column({ type: 'varchar', length: 180 })
  titulo!: string;

  @Column({ type: 'text' })
  descripcion!: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  tipologia!: string | null;

  @Column({ name: 'linea_sistema', type: 'varchar', length: 40, nullable: true })
  lineaSistema!: string | null;

  @Column({ name: 'color_aluminio', type: 'varchar', length: 80, nullable: true })
  colorAluminio!: string | null;

  @Column({ name: 'tipo_vidrio', type: 'varchar', length: 30, nullable: true })
  tipoVidrio!: string | null;

  @Column({ name: 'ancho_mm', type: 'int', nullable: true })
  anchoMm!: number | null;

  @Column({ name: 'alto_mm', type: 'int', nullable: true })
  altoMm!: number | null;

  @Column({ type: 'int', default: 1 })
  cantidad!: number;

  @Column({ type: 'varchar', length: 20, default: 'NORMAL' })
  urgencia!: string;

  @Column({ name: 'franja_horaria', type: 'varchar', length: 60, nullable: true })
  franjaHoraria!: string | null;

  @Column({ name: 'dias_disponibles', type: 'varchar', length: 120, nullable: true })
  diasDisponibles!: string | null;

  @Column({ name: 'fotos_json', type: 'jsonb', nullable: true })
  fotosJson!: FotoSolicitudCarpinteria[] | null;

  // ─── Resolución dentro del ERP ──────────────────────────────────────────

  @Column({ name: 'customer_id', type: 'uuid', nullable: true })
  customerId!: string | null;

  @ManyToOne(() => Customer, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer?: Customer | null;

  @Column({ name: 'obra_id', type: 'uuid', nullable: true })
  obraId!: string | null;

  @ManyToOne(() => Obra, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'obra_id' })
  obra?: Obra | null;

  @Column({ name: 'agenda_id', type: 'uuid', nullable: true })
  agendaId!: string | null;

  @ManyToOne(() => AgendaObra, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'agenda_id' })
  agenda?: AgendaObra | null;

  @Column({ name: 'motivo_rechazo', type: 'text', nullable: true })
  motivoRechazo!: string | null;

  @Column({ name: 'atendido_por_id', type: 'uuid', nullable: true })
  atendidoPorId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'atendido_por_id' })
  atendidoPor?: User | null;

  @Column({ name: 'atendido_por_nombre', type: 'varchar', length: 120, nullable: true })
  atendidoPorNombre!: string | null;

  @Column({ name: 'atendido_en', type: 'timestamptz', nullable: true })
  atendidoEn!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
