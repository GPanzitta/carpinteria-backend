import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('agenda_obras')
export class AgendaObra {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'uuid', nullable: true })
  obraId: string | null;

  @Column({ type: 'varchar', length: 30, default: 'MEDICION' })
  tipo: 'MEDICION' | 'COLOCACION' | 'ENTREGA';

  @Column({ type: 'varchar', length: 140 })
  clienteNombre: string;

  @Column({ type: 'varchar', length: 220 })
  direccion: string;

  @Column({ type: 'varchar', length: 20 })
  fecha: string;

  @Column({ type: 'varchar', length: 30, default: '09:00 a 11:00' })
  franjaHoraria: string;

  @Column({ type: 'varchar', length: 100, default: 'Equipo Instalación 1' })
  instalador: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDIENTE' })
  estado: 'PENDIENTE' | 'EN_CAMINO' | 'COMPLETADA' | 'REPROGRAMADA';

  @Column({ type: 'text', nullable: true })
  notas: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
