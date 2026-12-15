import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type TipoComprobanteFiscal = 'FACTURA_A' | 'FACTURA_B' | 'FACTURA_C' | 'NC_A' | 'NC_B' | 'NC_C';

@Entity('facturas_electronicas')
@Index(['companyId', 'puntoVenta', 'cbteTipoAfip', 'numeroComprobante'])
export class FacturaElectronica {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'uuid', nullable: true })
  obraId: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  codigoObra: string | null;

  @Column({ type: 'varchar', length: 20 })
  tipoComprobante: TipoComprobanteFiscal;

  @Column({ type: 'int' })
  cbteTipoAfip: number;

  @Column({ type: 'int', default: 1 })
  puntoVenta: number;

  @Column({ type: 'int' })
  numeroComprobante: number;

  @Column({ type: 'varchar', length: 160 })
  clienteNombre: string;

  @Column({ type: 'int', default: 99 })
  docTipoAfip: number;

  @Column({ type: 'varchar', length: 30, default: '0' })
  docNroReceptor: string;

  @Column({ type: 'varchar', length: 40, default: 'CONSUMIDOR_FINAL' })
  condicionIvaReceptor: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  netoGravado: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  iva21: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  totalArs: number;

  @Column({ type: 'varchar', length: 10, default: 'PES' })
  moneda: string;

  @Column({ type: 'varchar', length: 30 })
  cae: string;

  @Column({ type: 'varchar', length: 20 })
  caeVencimiento: string;

  @Column({ type: 'varchar', length: 30, default: 'SIMULADO_HOMOLOGACION' })
  ambienteEmision: string;

  @Column({ type: 'text' })
  qrAfipUrl: string;

  @Column({ type: 'jsonb', default: () => `'[]'` })
  itemsJson: Array<{ descripcion: string; cantidad: number; precioUnitario: number; subtotal: number }>;

  @Column({ type: 'varchar', length: 20, default: 'EMITIDA' })
  estado: 'EMITIDA' | 'ANULADA_NC';

  @Column({ type: 'uuid', nullable: true })
  facturaAsociadaId: string | null;

  @CreateDateColumn()
  fechaEmision: Date;
}
