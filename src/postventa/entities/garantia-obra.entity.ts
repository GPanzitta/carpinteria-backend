import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('garantias_obra')
export class GarantiaObra {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'uuid', nullable: true })
  obraId: string | null;

  @Column({ type: 'varchar', length: 30 })
  codigoReclamo: string;

  @Column({ type: 'varchar', length: 140 })
  clienteNombre: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccion: string | null;

  @Column({ type: 'varchar', length: 80, default: 'Regulación de Cierres / Ruedas' })
  motivo: string;

  @Column({ type: 'text', nullable: true })
  detalle: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ABIERTA' })
  estado: 'ABIERTA' | 'EN_VISITA' | 'RESUELTA';

  @Column({ type: 'varchar', length: 100, nullable: true })
  colocadorAsignado: string | null;

  @Column({ type: 'int', nullable: true })
  npsPuntaje: number | null;

  @Column({ type: 'text', nullable: true })
  npsComentario: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
