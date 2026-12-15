import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Obra } from './obra.entity';
import type { DespieceAberturaResult, TipologiaModena, TipoVidrio } from '../../modena/motor-modena.util';

export type EstadoFabricacionAbertura =
  | 'PENDIENTE'
  | 'EN_CORTE'
  | 'MECANIZADO'
  | 'ARMADO'
  | 'ACRISTALADO'
  | 'LISTO'
  | 'COLOCADO';

@Entity('aberturas_obra')
export class AberturaObra {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'uuid' })
  obraId: string;

  @ManyToOne(() => Obra, (o) => o.aberturas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'obraId' })
  obra: Obra;

  @Column({ type: 'varchar', length: 30 })
  etiqueta: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ubicacionObra: string | null;

  @Column({ type: 'varchar', length: 20 })
  tipologia: TipologiaModena;

  @Column({ type: 'int' })
  anchoMm: number;

  @Column({ type: 'int' })
  altoMm: number;

  @Column({ type: 'int', default: 1 })
  cantidad: number;

  @Column({ type: 'varchar', length: 20, default: 'SIMPLE' })
  tipoVidrio: TipoVidrio;

  @Column({ type: 'int', default: 4 })
  espesorVidrioMm: number;

  @Column({ type: 'varchar', length: 60, default: 'Float 4mm' })
  composicionVidrio: string;

  @Column({ type: 'varchar', length: 80, default: 'Blanco Pintado' })
  colorAluminio: string;

  @Column({ type: 'boolean', default: false })
  conPremarco: boolean;

  @Column({ type: 'boolean', default: false })
  conTapapremarco: boolean;

  @Column({ type: 'boolean', default: false })
  conMosquitero: boolean;

  @Column({ type: 'boolean', default: false })
  conTravesano: boolean;

  @Column({ type: 'boolean', default: false })
  osciloBatiente: boolean;

  @Column({ type: 'int', default: 80 })
  presionVientoKgM2: number;

  @Column({ type: 'jsonb' })
  despieceJson: DespieceAberturaResult;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  costoUnitario: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  precioUnitario: number;

  @Column({ type: 'varchar', length: 25, default: 'PENDIENTE' })
  estadoFabricacion: EstadoFabricacionAbertura;

  @CreateDateColumn()
  createdAt: Date;
}
