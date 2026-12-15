/**
 * Orígenes permitidos por CORS, compartidos entre el HTTP normal (main.ts)
 * y el gateway de WebSockets (events.gateway.ts) para que ambos usen
 * exactamente la misma política.
 *
 * Se arma con los dominios de desarrollo hardcodeados de siempre más los
 * que lleguen por la variable de entorno CORS_ORIGINS (lista separada por
 * comas), pensada para los dominios de producción/demo (Vercel, etc.) sin
 * tener que tocar código en cada deploy.
 *
 * SEG-12: los de desarrollo (localhost) sólo cuando STAGE no es `prod`. En
 * producción, con `credentials: true`, cualquier cosa que corra en el
 * localhost:4300 de la máquina de un empleado podía leer respuestas con la
 * sesión del ERP.
 */

const ORIGENES_DEV = [
  'http://localhost:4300', // Taller ERP (dev legacy)
  'http://localhost:4500', // Carpinteria ERP (dev)
  'http://localhost:3101', // Taller portal cliente (dev legacy)
  'http://localhost:3301', // Carpinteria portal cliente (dev)
];

/**
 * En modo local (STAGE !== 'prod'), permite que otras PCs, notebooks o tablets
 * dentro de la misma red privada LAN del taller (192.168.x.x, 10.x.x.x,
 * 172.16-31.x.x o hostname local) accedan al ERP (:4300/:4500) y al Portal (:3101/:3301).
 */
export const REGEX_ORIGEN_LAN_PRIVADA =
  /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|[a-zA-Z0-9_-]+(\.local)?):(4300|4500|3101|3301)$/i;

export function obtenerOrigenesCors(env: NodeJS.ProcessEnv = process.env): string[] {
  const extra = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  const dev = env.STAGE === 'prod' ? [] : ORIGENES_DEV;
  return [...dev, ...extra];
}

export function obtenerPoliticaCors(env: NodeJS.ProcessEnv = process.env): (string | RegExp)[] {
  const base = obtenerOrigenesCors(env);
  return env.STAGE === 'prod' ? base : [...base, REGEX_ORIGEN_LAN_PRIVADA];
}
