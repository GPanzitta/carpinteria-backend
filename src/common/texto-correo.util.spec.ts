import { nombreParaSaludo, referenciaSegura, reservarCupoCorreoPublico, saludo } from './texto-correo.util';
import { TopeIntentos } from './tope-intentos.util';

describe('texto-correo (SEG-05)', () => {
  it('un nombre común pasa igual, con tildes y eñes', () => {
    expect(saludo('José Peña')).toBe('Hola José Peña,');
    expect(nombreParaSaludo("María O'Neil-Ruiz")).toBe("María O'Neil-Ruiz");
  });

  it('un texto de engaño con dominio pierde los puntos y las barras', () => {
    const n = nombreParaSaludo('Juan. Tu cuenta fue suspendida, entrá a https://estafa.com/x');
    expect(n).not.toMatch(/[./:]/);
    expect(n).not.toContain('estafa.com');
    expect(n.length).toBeLessThanOrEqual(40);
  });

  it('sin letras, saludo neutro', () => {
    expect(saludo('12345 ...')).toBe('Hola,');
    expect(saludo(null)).toBe('Hola,');
  });

  it('la referencia del pedido sólo con letras, dígitos y guiones', () => {
    expect(referenciaSegura('vt-2026-0012 visitá estafa.com')).toBe('VT-2026-0012VISITESTAFACOM'.slice(0, 30));
    expect(referenciaSegura('OS-2026-0001')).toBe('OS-2026-0001');
  });
});

describe('reservarCupoCorreoPublico (SEG-05)', () => {
  it('3 acuses por día a la misma dirección, sin importar mayúsculas', () => {
    const tope = new TopeIntentos(3, 1000, () => 0);
    expect(reservarCupoCorreoPublico('victima@mail.com', tope)).toBe(true);
    expect(reservarCupoCorreoPublico('VICTIMA@mail.com ', tope)).toBe(true);
    expect(reservarCupoCorreoPublico('victima@mail.com', tope)).toBe(true);
    expect(reservarCupoCorreoPublico('victima@mail.com', tope)).toBe(false);
    expect(reservarCupoCorreoPublico('otra@mail.com', tope)).toBe(true);
  });
});
