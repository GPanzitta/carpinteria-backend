import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('config_precios_carpinteria')
export class ConfigPreciosCarpinteria {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  companyId: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 11500 })
  precioKgAluminioBase: number;

  @Column({ type: 'jsonb', default: () => `'{"Blanco Pintado":1,"Natural Anodizado":0.95,"Negro Anodizado":1.18,"Negro Texturado Micro":1.22,"Gris Grafito":1.15,"Champagne Anodizado":1.12,"Bronce Colonial":1.15,"Folio Madera":1.35,"Folio Madera Roble":1.35}'` })
  multiplicadoresColor: Record<string, number>;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 42000 })
  precioM2VidrioSimple: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 98000 })
  precioM2Dvh: number;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: 35 })
  porcentajeManoObra: number;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: 30 })
  porcentajeMargen: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 1200 })
  cotizacionUsd: number;

  @Column({ type: 'varchar', length: 10, default: 'ARS' })
  monedaLista: 'ARS' | 'USD';

  @Column({ type: 'varchar', length: 30, default: 'MANUAL' })
  tipoDolar: string;

  @Column({ type: 'decimal', precision: 10, scale: 3, default: 9.58 })
  precioKgAluminioUsd: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 35 })
  precioM2VidrioSimpleUsd: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 81.67 })
  precioM2DvhUsd: number;

  @Column({ type: 'timestamp', nullable: true })
  ultimaActualizacionUsd: Date | null;

  @Column({ type: 'int', default: 6000 })
  largoBarraDefaultMm: number;

  @Column({ type: 'int', default: 4 })
  kerfDiscoMm: number;

  @UpdateDateColumn()
  updatedAt: Date;
}
