// Precio argentino automático: guaraníes / cotización + ganancia, terminado en 999. Lo usa la tienda cada vez que cambia algo en Paraguay.
// Cotización de compra del peso argentino en Maxicambios del 24/12/2026. Lo que se guarda en el panel manda sobre esto.
export const AUTO = { gs: 3, pct: 10 }, DIA = '24/12/2026';
const DUDOSO = 100000; // un original más barato que esto en Paraguay casi seguro está mal cargado: no se publica solo
export const dudoso = p => p.seccion === 'originales' && p.precio > 0 && p.precio < DUDOSO;
export const costo = (guaranies, a) => Math.round(guaranies / a.gs);
// Siempre hacia arriba, así la ganancia nunca queda por debajo de lo pedido. 91.667 pasa a 91.999
export const redondo = n => Math.ceil((n + 1) / 1000) * 1000 - 1;
export const enPesos = (guaranies, a) => guaranies > 0 ? redondo(Math.round(costo(guaranies, a) * (100 + a.pct) / 100)) : 0;
// p es el perfume como está en Paraguay
export function automatico(p, a) {
  if (!p.precio || dudoso(p)) return { precio: 0, antes: 0 };
  const precio = enPesos(p.precio, a), antes = p.precioAntes > p.precio ? enPesos(p.precioAntes, a) : 0;
  return { precio, antes: antes > precio ? antes : 0 };
}
