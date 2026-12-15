import { pasosDe } from './primeros-pasos.util';

const nada = { nombre: 'T', telefono: null, direccion: null, cuit: null, razon_social: null, logo_url: null, mp_conexion: null, plantillas_vistas: false, usuarios_activos: 1, clientes: 0, repuestos: 0 };
const hecho = (x: Partial<typeof nada> | Record<string, unknown>, clave: string) =>
  pasosDe({ ...nada, ...x } as any).find((p) => p.clave === clave)!.hecho;

describe('pasosDe', () => {
  it('un taller recién creado no tiene nada hecho, y son siempre los mismos 7 en orden', () => {
    const pasos = pasosDe(nada);
    expect(pasos.map((p) => p.clave)).toEqual(['datos', 'legales', 'logo', 'mercado_pago', 'plantillas', 'empleados', 'importar']);
    expect(pasos.every((p) => !p.hecho)).toBe(true);
  });
  it('datos: nombre, teléfono y dirección', () => {
    expect(hecho({ telefono: '11' }, 'datos')).toBe(false);
    expect(hecho({ telefono: '11', direccion: 'Calle 1' }, 'datos')).toBe(true);
  });
  it('legales: CUIT y razón social', () => {
    expect(hecho({ cuit: '20' }, 'legales')).toBe(false);
    expect(hecho({ cuit: '20', razon_social: 'R' }, 'legales')).toBe(true);
  });
  it('logo: el del perfil público', () => {
    expect(hecho({ logo_url: 'x' }, 'logo')).toBe(true);
  });
  it.each([['oauth', true], ['manual', true], ['demo', true], ['vencida', false], [null, false]])('mercado pago con conexión %s: %s', (c, esperado) => {
    expect(hecho({ mp_conexion: c }, 'mercado_pago')).toBe(esperado);
  });
  it('plantillas: cuando las vio', () => {
    expect(hecho({ plantillas_vistas: true }, 'plantillas')).toBe(true);
  });
  it('empleados: más de un usuario activo', () => {
    expect(hecho({ usuarios_activos: 2 }, 'empleados')).toBe(true);
  });
  it('importar: al menos un cliente o un repuesto', () => {
    expect(hecho({ clientes: 1 }, 'importar')).toBe(true);
    expect(hecho({ repuestos: 1 }, 'importar')).toBe(true);
  });
});
