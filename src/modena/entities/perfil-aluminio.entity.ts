import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('perfiles_aluminio')
@Index(['companyId', 'linea', 'codigo'])
export class PerfilAluminio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 30, default: 'ALUAR' })
  extrusora: string;

  @Column({ type: 'varchar', length: 20 })
  codigo: string;

  @Column({ type: 'varchar', length: 200 })
  descripcion: string;

  @Column({ type: 'varchar', length: 30, default: 'MODENA' })
  linea: string;

  @Column({ type: 'varchar', length: 40, default: 'MARCO' })
  categoria: string;

  @Column({ type: 'decimal', precision: 8, scale: 3 })
  pesoKgMetro: number;

  @Column({ type: 'int', default: 6000 })
  largoBarraMm: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  precioKgOverride: number | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
