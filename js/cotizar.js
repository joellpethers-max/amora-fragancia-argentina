// Cotización y ganancia de los precios automáticos. Se ve cómo quedan antes de guardar.
import { E } from './app.js';
import { $, $$, esc, gs, entero, ventana, aviso } from './util.js';
import { automatico, dudoso, delDia } from './cambio.js';
const fecha = s => s.split('-').reverse().join('/');
// Aviso para el panel: de cuándo es la cotización y si hay algo para mirar
export function estadoDia() {
  const a = E.t.auto, x = delDia(); if (a.mano) return 'La cotización está puesta a mano y no cambia sola.'; if (!x) return 'Ahora no pude leer la cotización del día: uso la última guardada.';
  const viejo = (Date.now() - new Date(x.visto + 'T12:00:00-03:00')) / 864e5 > 3;
  return x.duda ? `Maxicambios pasó a ${coma(x.duda.gs)} de golpe. Por las dudas espero a verlo otro día antes de mover tus precios.` : viejo ? `La cotización no se actualiza desde el ${fecha(x.visto)}. Revisala.` : `La cotización se actualiza sola: última revisión en Maxicambios, ${fecha(x.visto)}.`;
}
const decimal = s => { const x = String(s ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(x) ? +x : 0; };
const enGs = n => 'Gs. ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const coma = n => String(n).replace('.', ',');
export const alla = p => ({ seccion: p.seccion, precio: p.precioPY, precioAntes: p.antesPY }); // el perfume con sus precios de Paraguay

export function cotizar() {
  const a = E.t.auto, ps = E.t.productos.filter(p => p.enOrigen && p.precioPY > 0), fijos = ps.filter(p => p.fijo), resto = ps.filter(p => !p.fijo);
  const fila = p => `<label>${p.fijo ? `<input type="checkbox" value="${esc(p.id)}">` : ''}<span><b>${esc(p.nombre)}</b><small>${enGs(p.precioPY)} en Paraguay${p.fijo ? `, a mano ${gs(p.precio)}` : ''}</small>${dudoso(alla(p)) ? '<small class="pierde">Es muy bajo: corregilo en Paraguay y se publica solo</small>' : ''}</span><output data-de="${esc(p.id)}"></output></label>`;
  const d = ventana(`<h2>Cotización y ganancia</h2><p class="nota">Cada precio que cargás en Paraguay aparece acá solo, en pesos, con tu ganancia y un final casi redondo, como $ 99.999.</p>
    <label for="z-dia" style="display:flex;flex-direction:row;align-items:center;gap:12px;min-height:44px"><input id="z-dia" type="checkbox" ${a.mano ? '' : 'checked'}><span>Actualizar la cotización sola todos los días</span></label><p class="nota">${estadoDia()}</p>
    <div class="campos"><label for="z-gs"><span>Guaraníes por cada peso</span><input id="z-gs" inputmode="decimal" value="${coma(a.gs)}"></label>
    <label for="z-pct"><span>Tu ganancia, en %</span><input id="z-pct" inputmode="numeric" value="${a.pct}"></label></div>
    <p class="nota">Es el valor de <b>compra</b> del peso argentino en <a href="https://www.maxicambios.com.py/" target="_blank" rel="noopener">Maxicambios</a>: es lo que te dan al cambiar los pesos que cobrás.</p>
    ${fijos.length ? `<h3>Con precio puesto a mano</h3><p class="nota">No cambian solos. Tildá los que quieras pasar a automático.</p><div class="cotiza">${fijos.map(fila).join('')}</div>` : ''}
    ${resto.length ? `<h3>Automáticos</h3><div class="cotiza">${resto.map(fila).join('')}</div>` : ''}
    <div class="pegado"><p class="error" role="alert"></p><button class="btn" type="button" data-ok>Guardar</button></div>`);
  const cajas = $$('.cotiza input', d), bt = $('[data-ok]', d), err = $('.error', d), dia = $('#z-dia', d), val = () => ({ gs: decimal($('#z-gs', d).value), pct: entero($('#z-pct', d).value), ...(!dia.checked && { mano: true }) });
  const ver = () => {
    const v = val(), okGs = v.gs >= 0.5 && v.gs <= 50, bien = okGs && v.pct <= 300;
    err.textContent = bien ? '' : okGs ? 'La ganancia parece demasiado alta.' : 'Escribí la cotización como en Maxicambios. Por ejemplo, 3,00.'; bt.disabled = !bien;
    $$('[data-de]', d).forEach(o => { const n = bien ? automatico(alla(ps.find(p => p.id === o.dataset.de)), v).precio : 0; o.textContent = n ? gs(n) : ''; });
  };
  const modo = () => { const c = $('#z-gs', d); c.readOnly = dia.checked; if (dia.checked) c.value = coma(delDia()?.gs || a.gs); ver(); }; dia.onchange = modo;
  $('#z-gs', d).oninput = $('#z-pct', d).oninput = ver; modo();
  bt.onclick = async () => {
    const ids = cajas.filter(x => x.checked).map(x => x.value), v = val(); bt.disabled = true;
    try { await E.motor.cambiar(t => { t.auto = v; for (const p of t.productos) if (ids.includes(p.id)) p.fijo = false; }); d.close(); aviso('Guardado. Los precios ya se ven en la tienda.'); }
    catch (e) { console.error(e); ver(); err.textContent = 'No se pudo guardar. Revisá la conexión y probá de nuevo.'; }
  };
}
