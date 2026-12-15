/**
 * Las dos URLs públicas del sistema, en un solo lugar.
 *
 * Estaban copiadas en cinco archivos (`mensajes`, `portal`, `repair-orders`,
 * `ventas-tienda` y `mercado-libre`): cada enlace que se le manda a un
 * cliente dependía de que esa copia tuviera el mismo respaldo. Se leen en
 * cada llamada y no en una constante de módulo porque el entorno se termina
 * de armar después de los imports.
 */
const sinBarraFinal = (url: string) => url.replace(/\/+$/, '');
const esLocalhost = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
const enTest = () => !!process.env.JEST_WORKER_ID || process.env.NODE_ENV === 'test';

/** De dónde cuelgan los enlaces que ve el cliente: `/o/<token>` de una orden, `/v/<token>` de una venta. */
export function urlPublicaDelPortal(): string {
  return sinBarraFinal(process.env.PORTAL_URL || 'http://localhost:3101');
}

/**
 * URL del portal para enlaces que viajan afuera (correo / WhatsApp al cliente).
 * Si el backend corre en localhost pero sincronizado con Neon, usa la URL online
 * del portal para que el cliente pueda abrir el link desde su celular o PC.
 */
export function urlPublicaDelPortalParaCliente(): string {
  const explicita = (process.env.PORTAL_PUBLIC_URL ?? '').trim();
  if (explicita) return sinBarraFinal(explicita);
  const base = urlPublicaDelPortal();
  if (!enTest() && esLocalhost(base)) {
    return sinBarraFinal('https://taller-portal.vercel.app');
  }
  return base;
}

/** La API vista desde afuera: webhooks de Mercado Pago, callbacks de OAuth, fotos públicas. */
export function urlPublicaDeLaApi(): string {
  return sinBarraFinal(process.env.API_PUBLIC_URL || 'http://localhost:3100/api');
}

/**
 * URL pública de la API para recursos incrustados en correos al cliente (logo, fotos).
 * En localhost usa el backend online en Render para que las imágenes carguen en Gmail.
 */
export function urlPublicaDeLaApiParaCliente(): string {
  const explicita = (process.env.API_PUBLIC_ONLINE_URL ?? '').trim();
  if (explicita) return sinBarraFinal(explicita);
  const base = urlPublicaDeLaApi();
  if (!enTest() && esLocalhost(base)) {
    return sinBarraFinal('https://gusmat-taller-backend-demo.onrender.com/api');
  }
  return base;
}

/** El ERP del taller: el QR del remito lleva a la OS ahí (`/home/ordenes/os/<número>`), como el del papel. */
export function urlDelErp(): string {
  return sinBarraFinal(process.env.ERP_URL || 'http://localhost:4300');
}
