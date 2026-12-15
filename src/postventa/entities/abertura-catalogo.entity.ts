import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('aberturas_catalogo')
export class AberturaCatalogo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  companyId: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 20 })
  tipologia: string;

  @Column({ type: 'int' })
  anchoMm: number;

  @Column({ type: 'int' })
  altoMm: number;

  @Column({ type: 'varchar', length: 60, default: 'Blanco Pintado' })
  colorAluminio: string;

  @Column({ type: 'varchar', length: 60, default: 'Float 4mm' })
  composicionVidrio: string;

  @Column({ type: 'varchar', length: 30, default: 'MODENA' })
  lineaSistema: string;

  @Column({ type: 'varchar', length: 60, default: 'Living / Comedor' })
  ambiente: string;

  @Column({ type: 'varchar', length: 220, default: '' })
  descripcionCorta: string;

  @Column({ type: 'boolean', default: true })
  conPremarco: boolean;

  @Column({ type: 'boolean', default: false })
  conMosquitero: boolean;

  @Column({ type: 'int', default: 7 })
  plazoEntregaDias: number;

  @Column({ type: 'int', default: 6 })
  cuotasSinInteres: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  precioVenta: number;

  @Column({ type: 'int', default: 5 })
  stockListo: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
