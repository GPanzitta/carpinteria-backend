import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('stock_perfiles')
@Index(['companyId', 'codigoPerfil', 'colorAluminio'])
export class StockPerfil {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 20 })
  codigoPerfil: string;

  @Column({ type: 'varchar', length: 80, default: 'Blanco Pintado' })
  colorAluminio: string;

  @Column({ type: 'int', default: 0 })
  barrasDisponibles: number;

  @Column({ type: 'int', default: 6000 })
  largoBarraMm: number;

  @Column({ type: 'varchar', length: 80, nullable: true })
  ubicacionRack: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
