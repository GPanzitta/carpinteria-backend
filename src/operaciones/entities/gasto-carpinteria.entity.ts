import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('gastos_carpinteria')
export class GastoCarpinteria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 40, default: 'FLETE' })
  categoria: string;

  @Column({ type: 'varchar', length: 200 })
  descripcion: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monto: number;

  @Column({ type: 'varchar', length: 20 })
  fecha: string;

  @Column({ type: 'uuid', nullable: true })
  obraId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
