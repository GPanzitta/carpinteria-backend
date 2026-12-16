import { Customer, SegmentoCliente } from '../customers/entities/customer.entity';
import type {
  FotoSolicitudCarpinteria,
  SolicitudServicioCarpinteria,
} from './entities/solicitud-servicio.entity';

export type MotivoCoincidencia = 'telefono' | 'documento' | 'email' | 'nombre';

export interface CoincidenciaClienteView {
  id: string;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  telefono_alternativo: string | null;
  email: string | null;
  documento: string | null;
  direccion_principal: string | null;
  ciudad: string | null;
  motivos: MotivoCoincidencia[];
}

export const ROTULOS_TIPO_TRABAJO: Record<string, string> = {
  MEDICION: 'Visita de medición técnica',
  REPARACION: 'Reparación / ajuste de aberturas',
  CAMBIO_VIDRIO: 'Cambio de vidrio / DVH / mosquitero',
  COLOCACION: 'Instalación / retiro de aberturas',
  PRESUPUESTO_A_MEDIDA: 'Asesoramiento y presupuesto a medida',
};

/**
 * Acepta tanto rutas locales servidas por `/api/portal-obra/foto/` como URLs
 * seguras subidas a Cloudinary para no perder fotos en producción.
 */
export function esFotoPublicaPermitida(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const limpia = url.trim();
  return (
    limpia.startsWith('/api/portal-obra/foto/') ||
    limpia.startsWith('https://res.cloudinary.com/')
  );
}

export function sanitizarFotosPublicas(
  raw: Array<{ url?: unknown; miniatura?: unknown; nota?: unknown; detalle?: unknown }> | undefined | null,
  max = 6,
): FotoSolicitudCarpinteria[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f) => f && esFotoPublicaPermitida(f.url))
    .slice(0, max)
    .map((f) => {
      const notaRaw = typeof f.nota === 'string' && f.nota.trim()
        ? f.nota.trim()
        : typeof f.detalle === 'string' && f.detalle.trim()
          ? f.detalle.trim()
          : '';
      return {
        url: String(f.url).trim(),
        ...(esFotoPublicaPermitida(f.miniatura) ? { miniatura: String(f.miniatura).trim() } : {}),
        ...(notaRaw ? { nota: notaRaw.slice(0, 120) } : {}),
      };
    });
}

export function prefijoPedidoWeb(fecha = new Date()): string {
  return `PW-${fecha.getFullYear()}-`;
}

export function ultimosDigitosTelefono(tel?: string | null): string {
  if (!tel) return '';
  const digitos = tel.replace(/\D/g, '');
  if (digitos.length < 7) return '';
  return digitos.slice(-8);
}

export function normalizarDocumento(doc?: string | null): string {
  if (!doc) return '';
  const d = doc.replace(/\D/g, '');
  return d.length >= 6 ? d : '';
}

export function normalizarEmail(email?: string | null): string {
  if (!email) return '';
  const limpio = email.trim().toLowerCase();
  return limpio.includes('@') ? limpio : '';
}

export function normalizarTextoComparacion(txt?: string | null): string {
  if (!txt) return '';
  return txt
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function motivosCoincidenciaCliente(
  solicitud: Pick<SolicitudServicioCarpinteria, 'telefono' | 'documento' | 'email' | 'clienteNombre'>,
  cliente: Pick<Customer, 'telefono' | 'telefono_alternativo' | 'documento' | 'email' | 'nombre' | 'apellido'>,
): MotivoCoincidencia[] {
  const motivos: MotivoCoincidencia[] = [];

  const telSol = ultimosDigitosTelefono(solicitud.telefono);
  if (telSol) {
    const telsCli = [cliente.telefono, cliente.telefono_alternativo].map(ultimosDigitosTelefono).filter(Boolean);
    if (telsCli.includes(telSol)) motivos.push('telefono');
  }

  const docSol = normalizarDocumento(solicitud.documento);
  if (docSol && normalizarDocumento(cliente.documento) === docSol) {
    motivos.push('documento');
  }

  const mailSol = normalizarEmail(solicitud.email);
  if (mailSol && normalizarEmail(cliente.email) === mailSol) {
    motivos.push('email');
  }

  const nomSol = normalizarTextoComparacion(solicitud.clienteNombre);
  const nomCli = normalizarTextoComparacion([cliente.nombre, cliente.apellido].filter(Boolean).join(' '));
  if (nomSol.length >= 5 && nomCli.length >= 5 && nomSol === nomCli) {
    motivos.push('nombre');
  }

  return motivos;
}

export function separarNombreApellido(nombreCompleto: string): { nombre: string; apellido?: string } {
  const limpio = nombreCompleto.trim().replace(/\s+/g, ' ');
  if (!limpio) return { nombre: 'Cliente Web' };
  const partes = limpio.split(' ');
  if (partes.length === 1) return { nombre: partes[0].slice(0, 100) };
  const apellido = partes.pop()!.slice(0, 100);
  const nombre = partes.join(' ').slice(0, 100);
  return { nombre, apellido };
}

export function clienteDesdeSolicitud(
  s: SolicitudServicioCarpinteria,
  companyId: string,
): Partial<Customer> {
  const { nombre, apellido } = separarNombreApellido(s.clienteNombre);
  return {
    nombre,
    apellido,
    telefono: s.telefono?.trim().slice(0, 20) || undefined,
    email: s.email?.trim().slice(0, 200) || undefined,
    documento: s.documento?.trim().slice(0, 20) || undefined,
    condicion_iva: s.condicionIva?.trim().slice(0, 30) || undefined,
    direccion_principal: s.direccion?.trim() || undefined,
    ciudad: s.localidad?.trim().slice(0, 100) || undefined,
    notas: `Alta desde Pedido Web ${s.numero}`,
    segmento: SegmentoCliente.NUEVO,
    tipo: 'b2c',
    activo: true,
    created_at: new Date(),
    companyId,
  };
}
