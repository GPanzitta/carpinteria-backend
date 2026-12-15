import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('config_fiscal_afip')
export class ConfigFiscalAfip {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  companyId: string;

  @Column({ type: 'varchar', length: 20, default: '30712345679' })
  cuitEmisor: string;

  @Column({ type: 'varchar', length: 140, default: 'Carpintería Integral de Aluminio SRL' })
  razonSocial: string;

  @Column({ type: 'varchar', length: 30, default: 'RESPONSABLE_INSCRIPTO' })
  condicionIvaEmisor: 'RESPONSABLE_INSCRIPTO' | 'MONOTRIBUTO' | 'EXENTO';

  @Column({ type: 'int', default: 1 })
  puntoVenta: number;

  @Column({ type: 'varchar', length: 25, default: 'SIMULADO_HOMOLOGACION' })
  ambiente: 'SIMULADO_HOMOLOGACION' | 'HOMOLOGACION' | 'PRODUCCION';

  @Column({ type: 'varchar', length: 40, nullable: true })
  iibb: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  inicioActividades: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  domicilioFiscal: string | null;

  @Column({ type: 'text', nullable: true })
  certificadoPem: string | null;

  @Column({ type: 'text', nullable: true })
  clavePrivadaPem: string | null;

  @UpdateDateColumn()
  updatedAt: Date;
}
