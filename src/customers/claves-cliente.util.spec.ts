import { documentoNormalizado, emailNormalizado, motivosDeCoincidencia, sqlDigitos, sqlUltimos8, ultimosDigitos } from './claves-cliente.util';

describe('claves de cliente (CLI-03)', () => {
  it('los casos de la auditoría son el mismo cliente', () => {
    expect(ultimosDigitos('15-3844-1251')).toBe(ultimosDigitos('1538441251'));
    expect(ultimosDigitos('01133313834')).toBe(ultimosDigitos('11 3331-3834'));
    expect(ultimosDigitos('11 4000-1234')).toBe(ultimosDigitos('1140001234'));
    expect(documentoNormalizado('30.111.222')).toBe(documentoNormalizado('30111222'));
    expect(emailNormalizado(' Lucia@Mail.com ')).toBe('lucia@mail.com');
  });

  it('un dato corto no identifica a nadie', () => {
    expect(ultimosDigitos('4321')).toBe('');
    expect(documentoNormalizado('123')).toBe('');
  });

  it('motivos: teléfono cruzado con el alternativo, documento y correo', () => {
    expect(motivosDeCoincidencia(
      { telefono: '11 4000-1234', documento: '30.111.222', email: 'A@b.com' },
      { telefono_alternativo: '1140001234', documento: '30111222', email: 'a@b.com' },
    )).toEqual(['telefono', 'documento', 'email']);
    expect(motivosDeCoincidencia({ telefono: '11 4000-1234' }, { telefono: '11 4000-9999' })).toEqual([]);
  });
});

describe('claves de cliente en SQL', () => {
  it('sacan los no dígitos con una clase que no depende de escapes', () => {
    expect(sqlDigitos('c.telefono')).toBe("regexp_replace(coalesce(c.telefono, ''), '[^0-9]', '', 'g')");
    expect(sqlUltimos8('c.telefono')).toContain("'[^0-9]'");
  });
});
