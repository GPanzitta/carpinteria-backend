import { conMetricas, inactivos, SIN_ORDENES } from './metricas-clientes.util';

/**
 * Las métricas de un cliente del taller salen de sus órdenes (cuántas, cuántas
 * abiertas, la última, lo cobrado, cuántos equipos), no de los contadores
 * heredados del rubro gastronómico que ninguna orden actualiza.
 */
describe('conMetricas', () => {
  const clientes = [{ id: 'c1', nombre: 'Juan' }, { id: 'c2', nombre: 'Ana' }];

  it('pega a cada cliente los agregados de sus órdenes, convirtiendo los strings de Postgres a números', () => {
    const [juan] = conMetricas(clientes, [
      { cliente_id: 'c1', ordenes_total: '3', ordenes_abiertas: '1', ultima_orden: '2026-09-10T12:00:00.000Z', cobrado: '15000.50', equipos: '2' },
    ]);
    expect(juan).toEqual({
      id: 'c1', nombre: 'Juan', whatsapp: null, ordenes_total: 3, ordenes_abiertas: 1, ultima_orden: '2026-09-10T12:00:00.000Z', cobrado: 15000.5, equipos: 2,
    });
  });

  it('un cliente sin órdenes queda en cero, con última orden null', () => {
    const [, ana] = conMetricas(clientes, []);
    expect(ana).toEqual({ id: 'c2', nombre: 'Ana', whatsapp: null, ...SIN_ORDENES });
    expect(SIN_ORDENES).toEqual({ ordenes_total: 0, ordenes_abiertas: 0, ultima_orden: null, cobrado: 0, equipos: 0 });
  });

  it('una fecha que llega como Date se devuelve como ISO', () => {
    const [juan] = conMetricas([clientes[0]], [
      { cliente_id: 'c1', ordenes_total: 1, ordenes_abiertas: 0, ultima_orden: new Date('2026-09-01T15:00:00.000Z'), cobrado: null, equipos: 1 },
    ]);
    expect(juan.ultima_orden).toBe('2026-09-01T15:00:00.000Z');
    expect(juan.cobrado).toBe(0);
  });
});

describe('conMetricas: lo que sale al listado (CLI-13, CLI-20)', () => {
  it('no lleva tokenVersion ni google_id, y trae el whatsapp en E.164', () => {
    const [c] = conMetricas([{ id: 'c1', nombre: 'Juan', telefono: '011 15 3331-3834', tokenVersion: 4, google_id: 'g-123' }], []);
    expect(c).not.toHaveProperty('tokenVersion');
    expect(c).not.toHaveProperty('google_id');
    expect(c.whatsapp).toBe('5491133313834');
  });
});

describe('inactivos', () => {
  const ahora = new Date('2026-09-16T12:00:00.000Z');
  const cliente = (id: string, ultima: string | null, cobrado = 0, total = 1) => ({
    id, ordenes_total: total, ordenes_abiertas: 0, ultima_orden: ultima, cobrado, equipos: 1,
  });

  it('es inactivo quien tuvo órdenes y la última es de hace N días o más; los que más pagaron primero', () => {
    const lista = [
      cliente('reciente', '2026-09-10T00:00:00.000Z'),
      cliente('viejo-chico', '2026-06-01T00:00:00.000Z', 5000),
      cliente('viejo-grande', '2026-05-01T00:00:00.000Z', 90000),
      cliente('nunca', null, 0, 0),
    ];
    expect(inactivos(lista, 30, ahora).map((c) => c.id)).toEqual(['viejo-grande', 'viejo-chico']);
  });

  it('justo en el corte cuenta como inactivo', () => {
    const lista = [cliente('borde', '2026-08-17T12:00:00.000Z')];
    expect(inactivos(lista, 30, ahora).map((c) => c.id)).toEqual(['borde']);
    expect(inactivos(lista, 31, ahora)).toEqual([]);
  });
});
