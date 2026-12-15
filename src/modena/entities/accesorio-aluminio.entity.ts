import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('accesorios_aluminio')
@Index(['companyId', 'codigo'])
export class AccesorioAluminio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 20 })
  codigo: string;

  @Column({ type: 'varchar', length: 200 })
  descripcion: string;

  @Column({ type: 'varchar', length: 30, default: 'HERRAJE' })
  tipo: string;

  @Column({ type: 'varchar', length: 20, default: 'unidad' })
  unidad: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  precioUnitario: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
