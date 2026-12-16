import { SegmentoCliente } from '../customers/entities/customer.entity';
import {
  clienteDesdeSolicitud,
  esFotoPublicaPermitida,
  motivosCoincidenciaCliente,
  prefijoPedidoWeb,
  sanitizarFotosPublicas,
  separarNombreApellido,
} from './solicitud-servicio.util';

describe('solicitud-servicio.util', () => {
  it('acepta fotos locales y de Cloudinary y descarta orígenes inseguros', () => {
    expect(esFotoPublicaPermitida('/api/portal-obra/foto/foto-123.jpg')).toBe(true);
    expect(esFotoPublicaPermitida('https://res.cloudinary.com/demo/image/upload/v1/x.jpg')).toBe(true);
    expect(esFotoPublicaPermitida('http://evil.com/x.jpg')).toBe(false);
    expect(esFotoPublicaPermitida('javascript:alert(1)')).toBe(false);

    const fotos = sanitizarFotosPublicas([
      { url: 'https://res.cloudinary.com/demo/image/upload/v1/ok.jpg', nota: ' Ventana balcón ' },
      { url: '/api/portal-obra/foto/local.jpg' },
      { url: 'https://otro-dominio.com/malo.jpg' },
    ]);
    expect(fotos).toEqual([
      { url: 'https://res.cloudinary.com/demo/image/upload/v1/ok.jpg', nota: 'Ventana balcón' },
      { url: '/api/portal-obra/foto/local.jpg' },
    ]);
  });

  it('genera el prefijo anual PW-YYYY-', () => {
    expect(prefijoPedidoWeb(new Date('2026-08-15T12:00:00Z'))).toBe('PW-2026-');
  });

  it('detecta coincidencias de cliente por teléfono (últimos 8 dígitos), documento, email y nombre', () => {
    const solicitud = {
      clienteNombre: 'María López',
      telefono: '+54 9 11 4555-8899',
      documento: '30.123.456',
      email: 'MARIA@correo.com ',
    };

    const motivos = motivosCoincidenciaCliente(solicitud, {
      nombre: 'María',
      apellido: 'López',
      telefono: '1145558899',
      telefono_alternativo: null,
      documento: '30123456',
      email: 'maria@correo.com',
    });

    expect(motivos).toEqual(['telefono', 'documento', 'email', 'nombre']);
  });

  it('arma el registro inicial de Customer desde la solicitud sin campos faltantes', () => {
    const { nombre, apellido } = separarNombreApellido('Juan Carlos Pérez');
    expect(nombre).toBe('Juan Carlos');
    expect(apellido).toBe('Pérez');

    const nuevo = clienteDesdeSolicitud(
      {
        id: 'sol-1',
        companyId: 'emp-1',
        numero: 'PW-2026-0001',
        estado: 'nuevo',
        clienteNombre: 'Juan Carlos Pérez',
        telefono: '1155551234',
        email: 'juan@ejemplo.com',
        documento: '31222333',
        condicionIva: 'consumidor_final',
        direccion: 'Av. del Libertador 1200',
        localidad: 'Olivos',
        referenciaAcceso: null,
        tipoTrabajo: 'MEDICION',
        titulo: 'Medición',
        descripcion: 'Medir 2 ventanales',
        tipologia: null,
        lineaSistema: null,
        colorAluminio: null,
        tipoVidrio: null,
        anchoMm: null,
        altoMm: null,
        cantidad: 1,
        urgencia: 'NORMAL',
        franjaHoraria: null,
        diasDisponibles: null,
        fotosJson: null,
        customerId: null,
        obraId: null,
        agendaId: null,
        motivoRechazo: null,
        atendidoPorId: null,
        atendidoPorNombre: null,
        atendidoEn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      'emp-1',
    );

    expect(nuevo).toMatchObject({
      nombre: 'Juan Carlos',
      apellido: 'Pérez',
      telefono: '1155551234',
      ciudad: 'Olivos',
      notas: 'Alta desde Pedido Web PW-2026-0001',
      segmento: SegmentoCliente.NUEVO,
      tipo: 'b2c',
      activo: true,
      companyId: 'emp-1',
    });
    expect(nuevo.created_at).toBeInstanceOf(Date);
  });
});
