// Pasa los precios de Paraguay a pesos argentinos: guaraníes / cotización + ganancia. Se ve todo antes de guardar.
import { E } from './app.js';
import { $, $$, esc, gs, entero, ventana, aviso } from './util.js';
// Compra del peso argentino en Maxicambios (lo que te dan en guaraníes por cada peso). La página de ellos no deja leerla desde acá: se escribe a mano.
const INICIAL = { gs: 3, dia: '24/12/2026' }, DUDOSO = 100000;
const decimal = s => { const x = String(s ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(x) ? +x : 0; };
const enGs = n => 'Gs. ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const aPesos = (guaranies, cotiz) => Math.round(guaranies / cotiz);
export const conGanancia = (costo, pct) => Math.ceil(Math.round(costo * (100 + pct) / 100) / 100) * 100; // hacia arriba, a la centena
export const cotizables = () => E.t.productos.filter(p => p.enOrigen && p.precioPY > 0);
const dudoso = p => p.seccion === 'originales' && p.precioPY < DUDOSO;

export function cotizar({ costos, alTerminar }) {
  const ps = cotizables(), sin = E.t.productos.filter(p => p.enOrigen && !p.precioPY).length, antes = costos._gs;
  const d = ventana(`<h2>Pasar precios a pesos</h2><p class="nota">Toma el precio de cada perfume en la tienda de Paraguay, lo pasa a pesos y le suma tu ganancia. Nada cambia hasta que toques el botón de abajo.</p>
    <div class="campos"><label for="z-gs"><span>Guaraníes por cada peso</span><input id="z-gs" inputmode="decimal" value="${String(antes || INICIAL.gs).replace('.', ',')}"></label>
    <label for="z-pct"><span>Tu ganancia, en %</span><input id="z-pct" inputmode="numeric" value="${costos._pct ?? 10}"></label></div>
    <p class="nota">Usá el valor de <b>compra</b> del peso argentino en <a href="https://www.maxicambios.com.py/" target="_blank" rel="noopener">Maxicambios</a>: es lo que te dan al cambiar los pesos que cobrás. ${antes ? 'Aparece la última que usaste.' : `Aparece la del ${INICIAL.dia}.`} Fijate si cambió.</p>
    <div class="cotiza">${ps.map(p => `<label><input type="checkbox" value="${esc(p.id)}" ${dudoso(p) ? '' : 'checked'}><span><b>${esc(p.nombre)}</b><small>${enGs(p.precioPY)} en Paraguay${p.precio ? `, acá hoy ${gs(p.precio)}` : ''}</small>${dudoso(p) ? '<small class="pierde">Es muy bajo: revisá el precio en Paraguay</small>' : ''}</span><output></output></label>`).join('')}</div>
    ${sin ? `<p class="nota">${sin === 1 ? 'Hay 1 perfume que no tiene' : `Hay ${sin} perfumes que no tienen`} precio en Paraguay. Cuando se lo pongas allá, volvé a tocar “Pasar precios a pesos”.</p>` : ''}
    <div class="pegado"><p class="error" role="alert"></p><button class="btn" type="button" data-ok></button></div>`);
  const cajas = $$('.cotiza input', d), bt = $('[data-ok]', d), err = $('.error', d), val = () => ({ c: decimal($('#z-gs', d).value), g: entero($('#z-pct', d).value) });
  const cuenta = p => { const { c, g } = val(), costo = aPesos(p.precioPY, c), precio = conGanancia(costo, g); return { id: p.id, costo, precio, antes: p.antesPY > p.precioPY ? conGanancia(aPesos(p.antesPY, c), g) : 0 }; };
  const ver = () => {
    const { c, g } = val(), bien = c >= 0.5 && c <= 50 && g <= 300, n = cajas.filter(x => x.checked).length;
    err.textContent = bien ? '' : c >= 0.5 && c <= 50 ? 'La ganancia parece demasiado alta.' : 'Escribí la cotización como en Maxicambios. Por ejemplo, 3,00.';
    ps.forEach((p, i) => { $$('.cotiza output', d)[i].textContent = bien ? gs(cuenta(p).precio) : ''; });
    bt.disabled = !bien || !n; bt.textContent = n === 1 ? 'Guardar 1 precio' : `Guardar ${n} precios`;
  };
  $('#z-gs', d).oninput = $('#z-pct', d).oninput = ver; cajas.forEach(x => { x.onchange = ver; }); ver();
  bt.onclick = async () => {
    const van = ps.filter(p => cajas.some(x => x.checked && x.value === p.id)).map(cuenta), { c, g } = val(); bt.disabled = true; bt.textContent = 'Guardando';
    try {
      await E.motor.guardarCostos({ ...Object.fromEntries(van.map(v => [v.id, v.costo])), _gs: c, _pct: g });
      await E.motor.cambiar(t => { for (const v of van) { const p = t.productos.find(p => p.id === v.id); if (p) { p.precio = v.precio; p.precioAntes = v.antes; } } });
      d.close(); aviso(van.length === 1 ? '1 precio guardado. Ya se ve en la tienda.' : `${van.length} precios guardados. Ya se ven en la tienda.`); alTerminar();
    } catch (e) { console.error(e); ver(); err.textContent = 'No se pudo guardar. Revisá la conexión y probá de nuevo.'; }
  };
}
