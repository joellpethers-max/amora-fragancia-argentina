// Precio argentino automático: guaraníes / cotización + ganancia, terminado en 9.999. Lo usa la tienda cada vez que cambia algo en Paraguay.
// La cotización es la de compra del peso argentino en Maxicambios. GitHub la lee todos los días y la deja en cotizacion.json.
export const AUTO = { gs: 3, pct: 10 }; // por si todavía no hay nada guardado
let dia = null; // { gs, visto: '2026-12-27', duda? }
const bajar = async u => { const r = await fetch(u, { cache: 'no-cache', signal: AbortSignal.timeout(5000) }), x = r.ok && await r.json(); if (!(x?.gs >= .5 && x.gs <= 50)) throw new Error('sin cotización'); return x; };
// Primero la copia recién guardada en el repositorio; si no responde, la que está publicada con la página.
let yendo = null; // se pide una sola vez por visita
export const traerDia = () => yendo ||= bajar('https://raw.githubusercontent.com/joellpethers-max/amora-fragancia-argentina/main/cotizacion.json').catch(() => bajar('./cotizacion.json')).then(x => { dia = x; }, e => console.warn('Cotización:', e.message));
export const delDia = () => dia;
// Lo guardado en el panel, con la cotización de hoy, salvo que se haya elegido ponerla a mano. Si no se pudo leer, vale la última guardada.
export const conDia = a => ({ ...AUTO, ...a, ...(!a?.mano && dia && { gs: dia.gs }) });
const DUDOSO = 100000; // un original más barato que esto en Paraguay casi seguro está mal cargado: no se publica solo
export const dudoso = p => p.seccion === 'originales' && p.precio > 0 && p.precio < DUDOSO;
export const costo = (guaranies, a) => Math.round(guaranies / a.gs);
// Casi redondo y siempre hacia arriba, así la ganancia nunca queda por debajo de lo pedido: 91.667 pasa a 99.999.
// Los baratos suben de a mil: de a diez mil sería demasiado para ellos.
export const redondo = n => { const p = n < 30000 ? 1000 : 10000; return Math.ceil((n + 1) / p) * p - 1; };
export const enPesos = (guaranies, a) => guaranies > 0 ? redondo(Math.round(costo(guaranies, a) * (100 + a.pct) / 100)) : 0;
// p es el perfume como está en Paraguay
export function automatico(p, a) {
  if (!p.precio || dudoso(p)) return { precio: 0, antes: 0 };
  const precio = enPesos(p.precio, a), antes = p.precioAntes > p.precio ? enPesos(p.precioAntes, a) : 0;
  return { precio, antes: antes > precio ? antes : 0 };
}
