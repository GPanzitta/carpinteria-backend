import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('herramientas_carpinteria')
export class HerramientaCarpinteria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 30 })
  codigo: string;

  @Column({ type: 'varchar', length: 140 })
  nombre: string;

  @Column({ type: 'varchar', length: 60, default: 'Maquinaria Taller' })
  tipo: string;

  @Column({ type: 'varchar', length: 30, default: 'OPERATIVA' })
  estado: 'OPERATIVA' | 'EN_OBRA' | 'MANTENIMIENTO';

  @Column({ type: 'varchar', length: 100, nullable: true })
  responsable: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
