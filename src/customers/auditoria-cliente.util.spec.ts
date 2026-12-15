import { cambiosDeCliente, datosDeAlta } from './auditoria-cliente.util';

describe('auditoría de clientes (DAT-02)', () => {
  it('sólo lo que cambia, con teléfono y documento enmascarados', () => {
    const r = cambiosDeCliente(
      { nombre: 'Marta', telefono: '1133313834', documento: '30123456', email: 'marta@gmail.com', ciudad: 'CABA' },
      { nombre: 'Marta', telefono: '1144449912', documento: '30123457', ciudad: 'CABA', total_compras_historico: 9 },
    );
    expect(r).toEqual({
      telefono: { antes: '•••• 834', despues: '•••• 912' },
      documento: { antes: '•••• 456', despues: '•••• 457' },
    });
    expect(JSON.stringify(r)).not.toMatch(/1133313834|30123456/);
  });

  it('la baja se ve como activo true → false', () => {
    expect(cambiosDeCliente({ activo: true }, { activo: false })).toEqual({ activo: { antes: true, despues: false } });
  });

  it('el alta lista lo cargado, enmascarado', () => {
    expect(datosDeAlta({ nombre: 'Juan', telefono: '1133313834', email: 'juan@x.com', notas: '' })).toEqual({
      nombre: 'Juan', telefono: '•••• 834', email: 'ju•••@x.com',
    });
  });
});
