import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type EstadoCorreo = 'enviado' | 'fallido';

/** Un adjunto como queda registrado: tipo, nombre y bytes, sin el archivo (spec 2026-10-07 §3.2). */
export type TipoAdjunto = 'documento' | 'foto' | 'pdf';
export interface AdjuntoRegistrado {
  tipo: TipoAdjunto;
  nombre: string;
  peso: number;
}

/**
 * Cada correo que el taller le mandó a un cliente desde el ERP, salga bien o
 * mal: es el historial de la ficha del cliente y la prueba de qué se le dijo.
 * `company_id` plano (sin relación) para que el plugin de tenant lo filtre.
 */
@Entity('correos_enviados')
export class CorreoEnviado {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'company_id', type: 'uuid', nullable: true })
  companyId?: string | null;

  @Index()
  @Column({ name: 'cliente_id', type: 'uuid' })
  clienteId: string;

  /** La orden por la que se escribió, si fue por una; también queda en su bitácora. */
  @Column({ name: 'orden_id', type: 'uuid', nullable: true })
  ordenId?: string | null;

  @Column({ name: 'plantilla_id', type: 'uuid', nullable: true })
  plantillaId?: string | null;

  @Column({ type: 'varchar', length: 160 })
  para: string;

  @Column({ type: 'varchar', length: 200 })
  asunto: string;

  @Column({ type: 'text' })
  cuerpo: string;

  @Column({ type: 'varchar', length: 10, default: 'enviado' })
  estado: EstadoCorreo;

  /** Lo que dijo el servidor de correo cuando falló. */
  @Column({ type: 'text', nullable: true })
  error?: string | null;

  @Column({ name: 'enviado_por_id', type: 'uuid', nullable: true })
  enviadoPorId?: string | null;

  @Column({ name: 'enviado_por_nombre', type: 'varchar', length: 120, nullable: true })
  enviadoPorNombre?: string | null;

  /**
   * Lo que se adjuntó (spec 2026-10-07 §3.2): tipo, nombre y bytes de cada
   * archivo, sin los archivos. También en los fallidos. Los viejos, `[]`.
   */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  adjuntos: AdjuntoRegistrado[];

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
