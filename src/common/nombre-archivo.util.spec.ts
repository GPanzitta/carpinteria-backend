import { LARGO_NOMBRE_ARCHIVO, nombreDeArchivo } from './nombre-archivo.util';

const opciones = { extension: 'jpg', porDefecto: 'Archivo', quitar: /\.[A-Za-z0-9]{1,5}$/ };

describe('nombreDeArchivo', () => {
  it('se queda con lo que sigue a la última barra (\\ o /)', () => {
    expect(nombreDeArchivo('C:\\fotos\\a.png', opciones)).toBe('a.jpg');
    expect(nombreDeArchivo('../../etc/passwd', opciones)).toBe('passwd.jpg');
  });

  it('saca caracteres de control, cambia los que Windows no acepta por guiones y colapsa espacios', () => {
    expect(nombreDeArchivo(' a\u0000b:c*?  d  .png', opciones)).toBe('ab-c-- d.jpg');
  });

  it('sólo quita la extensión que indica `quitar` y pone la pedida', () => {
    expect(nombreDeArchivo('informe.docx', { ...opciones, extension: 'pdf', quitar: /\.pdf$/i })).toBe('informe.docx.pdf');
    expect(nombreDeArchivo('informe.PDF', { ...opciones, extension: 'pdf', quitar: /\.pdf$/i })).toBe('informe.pdf');
  });

  it('sin nada útil usa el nombre por defecto', () => {
    expect(nombreDeArchivo('', opciones)).toBe('Archivo.jpg');
    expect(nombreDeArchivo(undefined as unknown as string, opciones)).toBe('Archivo.jpg');
    expect(nombreDeArchivo('carpeta/.png', opciones)).toBe('Archivo.jpg');
  });

  it('corta en 160 caracteres contando la extensión', () => {
    expect(nombreDeArchivo('x'.repeat(300), opciones)).toHaveLength(LARGO_NOMBRE_ARCHIVO);
    expect(nombreDeArchivo('x'.repeat(300), { ...opciones, extension: 'webp' })).toHaveLength(LARGO_NOMBRE_ARCHIVO);
  });
});
