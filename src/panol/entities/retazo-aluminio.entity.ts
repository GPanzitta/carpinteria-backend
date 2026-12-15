import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('retazos_aluminio')
@Index(['companyId', 'codigoPerfil', 'colorAluminio', 'disponible'])
export class RetazoAluminio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 40 })
  codigoRetazo: string;

  @Column({ type: 'varchar', length: 20 })
  codigoPerfil: string;

  @Column({ type: 'varchar', length: 80, default: 'Blanco Pintado' })
  colorAluminio: string;

  @Column({ type: 'int' })
  largoMm: number;

  @Column({ type: 'varchar', length: 80, nullable: true })
  ubicacionRack: string | null;

  @Column({ type: 'uuid', nullable: true })
  obraOrigenId: string | null;

  @Column({ type: 'uuid', nullable: true })
  obraReservadaId: string | null;

  @Column({ type: 'uuid', nullable: true })
  obraConsumidaId: string | null;

  @Column({ type: 'varchar', length: 20, default: 'DISPONIBLE' })
  estado: 'DISPONIBLE' | 'RESERVADO' | 'CONSUMIDO';

  @Column({ type: 'varchar', length: 40, nullable: true })
  lineaSistema: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  observaciones: string | null;

  @Column({ type: 'boolean', default: true })
  disponible: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
