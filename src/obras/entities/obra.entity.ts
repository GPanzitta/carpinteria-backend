import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AberturaObra } from './abertura-obra.entity';

export type EstadoObra =
  | 'PRESUPUESTO'
  | 'APROBADA'
  | 'EN_CORTE'
  | 'EN_ARMADO'
  | 'LISTA'
  | 'COLOCADA'
  | 'CANCELADA';

@Entity('obras')
@Index(['companyId', 'codigo'])
export class Obra {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 30 })
  codigo: string;

  @Column({ type: 'varchar', length: 160 })
  nombreObra: string;

  @Column({ type: 'uuid', nullable: true })
  customerId: string | null;

  @Column({ type: 'varchar', length: 140, nullable: true })
  clienteNombre: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccionObra: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PRESUPUESTO' })
  estado: EstadoObra;

  @Column({ type: 'varchar', length: 64, unique: true })
  tokenPublico: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  subtotalCosto: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  precioTotal: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  senaRecibida: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  pesoTotalAluminioKg: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  superficieTotalVidrioM2: number;

  @Column({ type: 'jsonb', nullable: true })
  resumenOptimizacionJson: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  pedidoVidrioJson: any[] | null;

  @Column({ type: 'boolean', default: false })
  ordenCorteGenerada: boolean;

  @Column({ type: 'boolean', default: false })
  pedidoVidrioGenerado: boolean;

  @Column({ type: 'timestamp', nullable: true })
  aprobadaEl: Date | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ type: 'jsonb', nullable: true })
  fotosObraJson: Array<{ url: string; nombre?: string; detalle?: string }> | null;

  @Column({ type: 'jsonb', nullable: true })
  datosSolicitudJson: Record<string, any> | null;

  @OneToMany(() => AberturaObra, (a) => a.obra, { cascade: true })
  aberturas: AberturaObra[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
