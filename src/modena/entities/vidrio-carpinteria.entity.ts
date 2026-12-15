import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('vidrios_carpinteria')
@Index(['companyId', 'codigo'])
export class VidrioCarpinteria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 30 })
  codigo: string;

  @Column({ type: 'varchar', length: 140 })
  descripcion: string;

  @Column({ type: 'varchar', length: 20, default: 'SIMPLE' })
  tipo: 'SIMPLE' | 'DVH';

  @Column({ type: 'int', default: 4 })
  espesorMm: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 42000 })
  precioM2: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 5.8 })
  transmitanciaU: number;

  @Column({ type: 'int', default: 28 })
  aislacionDb: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
