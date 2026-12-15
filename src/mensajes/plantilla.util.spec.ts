import {
  datosDeOrden, datosDeTurno, esTurnoEnTaller, etiquetaFranja, fechaCorta,
  normalizarTelefono, plata, renderizarPlantilla,
} from './plantilla.util';

describe('renderizarPlantilla', () => {
  it('reemplaza las variables conocidas, literal', () => {
    expect(renderizarPlantilla('Hola {cliente}! Tu {equipo} (orden {orden}).', {
      cliente: 'Ana', equipo: 'Lavarropas Drean', orden: 'OR-2026-9011',
    })).toBe('Hola Ana! Tu Lavarropas Drean (orden OR-2026-9011).');
  });

  it('la línea cuyas variables resolvieron TODAS a vacío desaparece entera', () => {
    const texto = ['¡Listo para retirar!', 'Al retirarlo se abona el saldo de {saldo}.', 'Traé el comprobante.'].join('\n');
    expect(renderizarPlantilla(texto, { saldo: '' })).toBe('¡Listo para retirar!\nTraé el comprobante.');
    expect(renderizarPlantilla(texto, { saldo: '$72.000' }))
      .toBe('¡Listo para retirar!\nAl retirarlo se abona el saldo de $72.000.\nTraé el comprobante.');
  });

  it('si una sola de las variables de la línea trae valor, la línea se conserva', () => {
    expect(renderizarPlantilla('El presupuesto de {monto} vence el {vence}.', { monto: '$0', vence: '' }))
      .toBe('El presupuesto de $0 vence el.');
  });

  it('las líneas sin variables se conservan siempre, incluso la vacía que separa la cabecera', () => {
    expect(renderizarPlantilla('Hola {cliente}!\n\nGracias.', { cliente: '' })).toBe('\nGracias.');
  });

  it('una variable desconocida queda como está, y salva la línea para que el error se vea', () => {
    expect(renderizarPlantilla('Turno el {fecha} en {sucursal}.', { fecha: '' })).toBe('Turno el en {sucursal}.');
  });

  it('null y undefined valen como vacío', () => {
    expect(renderizarPlantilla('{a}{b}', { a: null, b: undefined })).toBe('');
  });

  it('colapsa 3 o más saltos de línea seguidos en 2', () => {
    expect(renderizarPlantilla('uno\n\n\n\ndos', {})).toBe('uno\n\ndos');
  });

  it('colapsa exactamente 3 saltos de línea seguidos en 2 (no solo 4 o más)', () => {
    expect(renderizarPlantilla('uno\n\n\ndos', {})).toBe('uno\n\ndos');
  });

  it('deja prolija la línea cuando una variable del medio quedó vacía', () => {
    const texto = 'Te confirmamos la visita el {fecha} {franja} en {direccion}. Cualquier cambio, avisanos.';
    expect(renderizarPlantilla(texto, { fecha: '04/09/2026', franja: 'por la mañana', direccion: '' }))
      .toBe('Te confirmamos la visita el 04/09/2026 por la mañana en. Cualquier cambio, avisanos.');
    expect(renderizarPlantilla(texto, { fecha: '04/09/2026', franja: 'por la mañana', direccion: 'Av. Rivadavia 1234, Morón' }))
      .toBe('Te confirmamos la visita el 04/09/2026 por la mañana en Av. Rivadavia 1234, Morón. Cualquier cambio, avisanos.');
  });

  it('un texto vacío o nulo rinde vacío', () => {
    expect(renderizarPlantilla('', { a: 'x' })).toBe('');
    expect(renderizarPlantilla(undefined as unknown as string, {})).toBe('');
  });
});

describe('fechaCorta', () => {
  it("una fecha 'aaaa-mm-dd' se da vuelta a mano, sin pasar por Date (que la leería en UTC y correría el día)", () => {
    expect(fechaCorta('2026-09-04')).toBe('04/09/2026');
  });

  it('un Date se formatea dd/mm/aaaa con ceros a la izquierda', () => {
    expect(fechaCorta(new Date(2026, 8, 4, 10, 0, 0))).toBe('04/09/2026');
    expect(fechaCorta(new Date(2026, 11, 25, 10, 0, 0))).toBe('25/12/2026');
  });
});

describe('plata', () => {
  it('formatea es-AR sin decimales, con el signo pegado', () => {
    expect(plata(72000)).toBe('$72.000');
    expect(plata('72000.00')).toBe('$72.000');
    expect(plata(0)).toBe('$0');
    expect(plata(null)).toBe('$0');
  });
});

describe('etiquetaFranja', () => {
  it('el turno a domicilio dice su bloque y el del taller la hora', () => {
    expect(etiquetaFranja({ franja: 'manana', desde: '08:00:00', hasta: '10:00:00' })).toBe('entre las 08:00 y las 10:00');
    expect(etiquetaFranja({ franja: 'tarde', desde: '16:00:00', hasta: '18:00:00' })).toBe('entre las 16:00 y las 18:00');
    expect(etiquetaFranja({ franja: 'exacto', desde: '10:30:00', hasta: '11:00:00' })).toBe('a las 10:30');
  });

  it('un turno viejo de franja también dice su horario; sin hasta queda la palabra', () => {
    expect(etiquetaFranja({ franja: 'manana', desde: '08:00:00', hasta: '13:00:00' })).toBe('entre las 08:00 y las 13:00');
    expect(etiquetaFranja({ franja: 'manana', desde: '08:00:00' })).toBe('por la mañana');
    expect(etiquetaFranja({ franja: 'tarde', desde: '14:00:00' })).toBe('por la tarde');
  });
});

describe('esTurnoEnTaller', () => {
  it('recepción y retiro en el local son en el taller; los tres de calle no', () => {
    expect(esTurnoEnTaller('recepcion_local')).toBe(true);
    expect(esTurnoEnTaller('retiro_local')).toBe(true);
    for (const t of ['retiro_domicilio', 'entrega_domicilio', 'visita_tecnica']) {
      expect(esTurnoEnTaller(t)).toBe(false);
    }
  });
});

describe('normalizarTelefono', () => {
  it('deja el E.164 argentino (con el 9) y antepone 54 si no lo reconoce', () => {
    expect(normalizarTelefono('11 5555-1234')).toBe('5491155551234');
    expect(normalizarTelefono('5491155551234')).toBe('5491155551234');
  });

  it('sin teléfono devuelve null (el ERP copia al portapapeles en vez de abrir wa.me)', () => {
    expect(normalizarTelefono('')).toBeNull();
    expect(normalizarTelefono(null)).toBeNull();
    expect(normalizarTelefono('sin datos')).toBeNull();
  });
});

describe('datosDeOrden', () => {
  const company = { name: 'Taller Demo' };
  const base = {
    numero_orden: 'OR-2026-9011',
    portal_token: 'tok123',
    estado: 'listo',
    monto_presupuestado: '72000.00',
    sena_pagada: '20000.00',
    presupuesto_vigente_hasta: '2026-09-10T12:00:00.000Z',
    cliente: { nombre: 'Ana Pérez', tipo: 'b2c', telefono: '1155551234' },
    equipo: { tipo: 'Lavarropas', marca: 'Drean', modelo: 'Next 8.12' },
  };

  it('arma el mapa completo del contexto orden', () => {
    expect(datosDeOrden(base, company, 'http://localhost:3101')).toEqual({
      cliente: 'Ana Pérez',
      equipo: 'Lavarropas Drean Next 8.12',
      orden: 'OR-2026-9011',
      monto: '$72.000',
      saldo: '$52.000',
      vence: '10/09/2026',
      link_portal: 'http://localhost:3101/o/tok123',
      taller: 'Taller Demo',
    });
  });

  it('el saldo queda vacío cuando ya está todo pago (así la línea del saldo desaparece sola)', () => {
    expect(datosDeOrden({ ...base, sena_pagada: '72000.00' }, company, 'x')['saldo']).toBe('');
    expect(datosDeOrden({ ...base, sena_pagada: '99000.00' }, company, 'x')['saldo']).toBe('');
    // Spec 2026-10-21 §14: el saldo pagado online desde el link tampoco se debe.
    expect(datosDeOrden({ ...base, pagado_online: '52000.00' }, company, 'x')['saldo']).toBe('');
  });

  it('el saldo queda vacío para un cliente b2b: no paga en el mostrador, se le liquida por cuenta corriente', () => {
    expect(datosDeOrden({ ...base, cliente: { nombre: 'Blanco SA', tipo: 'b2b' } }, company, 'x')['saldo']).toBe('');
  });

  it('el monto NO se vacía en cero: el aviso de presupuesto lo dice igual, como hoy', () => {
    expect(datosDeOrden({ ...base, monto_presupuestado: 0 }, company, 'x')['monto']).toBe('$0');
  });

  it('sin vigencia, sin token y sin equipo cargado, esas variables quedan vacías', () => {
    const d = datosDeOrden(
      { numero_orden: 'OR-1', presupuesto_vigente_hasta: null, portal_token: null, cliente: null, equipo: null },
      null, 'http://localhost:3101',
    );
    expect(d['vence']).toBe('');
    expect(d['link_portal']).toBe('');
    expect(d['equipo']).toBe('');
    expect(d['cliente']).toBe('');
    expect(d['taller']).toBe('');
  });

  it('NO define fecha, franja ni dirección: son del contexto turno, y un {fecha} en una plantilla de orden tiene que verse como error', () => {
    const d = datosDeOrden(base, company, 'x');
    expect('fecha' in d).toBe(false);
    expect('franja' in d).toBe(false);
    expect('direccion' in d).toBe(false);
  });
});

describe('datosDeTurno', () => {
  const company = { name: 'Taller Demo' };
  const base = {
    tipo: 'retiro_domicilio',
    fecha: '2026-09-04',
    franja: 'manana',
    desde: '08:00:00',
    hasta: '10:00:00',
    direccion: 'Av. Rivadavia 1234',
    ciudad: 'Morón',
    equipo_declarado: 'Lavarropas que no centrifuga',
    equipo: null,
    orden: { numero_orden: 'OR-2026-9011' },
    cliente: { nombre: 'Ana Pérez', telefono: '1155551234' },
  };

  it('arma el mapa completo del contexto turno, con la ciudad pegada a la dirección', () => {
    expect(datosDeTurno(base, company)).toEqual({
      cliente: 'Ana Pérez',
      fecha: '04/09/2026',
      franja: 'entre las 08:00 y las 10:00',
      direccion: 'Av. Rivadavia 1234, Morón',
      equipo: 'Lavarropas que no centrifuga',
      orden: 'OR-2026-9011',
      taller: 'Taller Demo',
    });
  });

  it('un turno en el taller trae la hora y la dirección vacía', () => {
    const d = datosDeTurno({ ...base, tipo: 'recepcion_local', franja: 'exacto', desde: '10:30:00', direccion: null, ciudad: null }, company);
    expect(d['franja']).toBe('a las 10:30');
    expect(d['direccion']).toBe('');
  });

  it('sin equipo declarado usa el equipo cargado; sin orden, la variable queda vacía', () => {
    const d = datosDeTurno(
      { ...base, equipo_declarado: null, equipo: { tipo: 'Heladera', marca: 'Gafa', modelo: null }, orden: null },
      company,
    );
    expect(d['equipo']).toBe('Heladera Gafa');
    expect(d['orden']).toBe('');
  });
});
