import pdfmake from 'pdfmake';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { join, resolve, sep } from 'path';

/**
 * Renderiza una definición de pdfmake a bytes. Sin Chrome ni red de por medio
 * (spec §1: 512 MB del plan Starter de Render).
 *
 * Tipografías de la opción B (13/10/2026): Montserrat para los títulos y
 * Figtree para el texto, estáticas (pdfkit no instancia bien las variables),
 * con su licencia OFL al lado, en `fuentes/` — `nest-cli.json` las copia al
 * build. Las familias de pdfmake tienen cuatro variantes: cada peso que usa
 * el papel es una familia propia (`FigtreeSemi` = SemiBold).
 *
 * pdfmake es un singleton de módulo: se configura una sola vez. Las URLs
 * remotas quedan prohibidas (el logo llega ya bajado, como data URL) y del
 * disco sólo se pueden leer las fuentes de esa carpeta.
 */
export const CARPETA_FUENTES = join(__dirname, 'fuentes');
let configurado = false;

/** Sólo se leen las fuentes: dentro de la carpeta (con el separador, para que `fuentes-otra/` no valga). */
export const esFuentePermitida = (ruta: string): boolean => resolve(ruta).startsWith(resolve(CARPETA_FUENTES) + sep);

const fuente = (archivo: string) => join(CARPETA_FUENTES, archivo);

function configurar(): void {
  if (configurado) return;
  pdfmake.setFonts({
    Figtree: {
      normal: fuente('Figtree-Regular.ttf'),
      bold: fuente('Figtree-Bold.ttf'),
      italics: fuente('Figtree-Italic.ttf'),
      bolditalics: fuente('Figtree-Bold.ttf'),
    },
    FigtreeSemi: {
      normal: fuente('Figtree-SemiBold.ttf'),
      bold: fuente('Figtree-Bold.ttf'),
      italics: fuente('Figtree-SemiBold.ttf'),
      bolditalics: fuente('Figtree-Bold.ttf'),
    },
    Montserrat: {
      normal: fuente('Montserrat-Bold.ttf'),
      bold: fuente('Montserrat-ExtraBold.ttf'),
      italics: fuente('Montserrat-Bold.ttf'),
      bolditalics: fuente('Montserrat-ExtraBold.ttf'),
    },
  });
  pdfmake.setUrlAccessPolicy(() => false);
  pdfmake.setLocalAccessPolicy(esFuentePermitida);
  configurado = true;
}

export async function renderizarPdf(definicion: TDocumentDefinitions): Promise<Buffer> {
  configurar();
  return pdfmake.createPdf(definicion).getBuffer();
}
