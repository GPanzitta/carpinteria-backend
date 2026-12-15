import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('compras_materiales')
export class CompraMaterial {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 30 })
  codigoOc: string;

  @Column({ type: 'varchar', length: 140, default: 'Distribuidora Aluar Oficial' })
  proveedorNombre: string;

  @Column({ type: 'uuid', nullable: true })
  obraId: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PENDIENTE' })
  estado: 'PENDIENTE' | 'RECIBIDA';

  @Column({ type: 'jsonb', default: () => `'[]'` })
  itemsJson: Array<{
    codigoPerfil: string;
    descripcion: string;
    colorAluminio: string;
    barrasSolicitadas: number;
  }>;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  totalEstimado: number;

  @Column({ type: 'boolean', default: false })
  pagada: boolean;

  @Column({ type: 'timestamp', nullable: true })
  recibidaEl: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
