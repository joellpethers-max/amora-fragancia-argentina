import { E, cajaFoto, activarFotos, girar } from './app.js';
import { cotizar, coma, alla, estadoDia } from './cotizar.js';
import { costo, dudoso, redondo } from './cambio.js';
import { porPrestigio } from './marcas.js';
import { $, $$, ANIMOS, MOMENTOS, SECCIONES, NIVELES, GENEROS, ESTADOS, ESTADO_CLIENTE, enlaceSeguir, esc, gs, entero, nuevoId, opciones, visible, enOferta, baja, buscar, packListo, sugerirPack, suma, conDescuento, resolver, nombreSeccion, ventana, confirmar, aviso, achicar, enlaceWa, enlaceMapa, telefono, telefonoValido } from './util.js';

let segListo = false; const intentados = new Set();
// Los pedidos que entraron sin seguimiento (antes de publicar las reglas) lo reciben al abrir el panel.
function completarSeg() {
  if (!segListo || !pedidos) return;
  for (const p of pedidos) if (!segs[p.codigo] && !intentados.has(p.id)) { intentados.add(p.id); E.motor.anotar(p, () => {}).catch(e => console.error('Seguimiento de', p.codigo, e)); }
}
let tab = 'pedidos', pedidos = null, cortar = null, cortarSeg = null, segs = {}, sinSeg = false, buscaPed = '', filtro = { sec: '', q: '' };
const panel = $('#panel'), secs = SECCIONES.map(s => [s.id, s.nombre]);
const guardar = async (fn, ok = 'Guardado') => {
  try { await E.motor.cambiar(fn); aviso(ok); return true; } catch (e) { console.error(e); aviso(E.motor.demo ? e.message : 'No se pudo guardar. Revisá tu conexión.'); return false; }
};
export function alVerTienda() { if (E.admin && !panel.hidden && tab !== 'ajustes') cuerpo(); }

export function pintarPanel() {
  panel.innerHTML = `<div class="fila" style="justify-content:space-between"><h2>Panel de Argentina</h2><button class="enlace" type="button" data-salir>Cerrar sesión</button></div><div class="tabs" role="tablist"></div><div id="cuerpo"></div>`;
  tabs(); cuerpo();
  if (!cortar) cortar = E.motor.verPedidos(ps => { pedidos = ps; completarSeg(); if (!panel.hidden) { tabs(); if (tab === 'pedidos') cuerpo(); } }, e => { console.error(e); aviso('No se pudieron leer los pedidos.'); });
  if (!cortarCostos) cortarCostos = E.motor.verCostos(c => { costos = c; if (tab === 'productos' && !panel.hidden && !panel.contains(document.activeElement)) cuerpo(); }, e => { console.error(e); cortarCostos = null; });
  if (!cortarSeg) cortarSeg = E.motor.verSeguimientos(s => { segs = s; sinSeg = false; segListo = true; completarSeg(); if (tab === 'pedidos' && pedidos && !panel.hidden) $$('[data-notas]', panel).forEach(x => { x.innerHTML = listaNotas(x.dataset.notas); }); }, e => { console.error(e); sinSeg = true; cortarSeg = null; if (tab === 'pedidos' && !panel.hidden) cuerpo(); });
}
function tabs() {
  const n = pedidos?.filter(p => p.estado === 'nuevo').length;
  if (E.motor.sinReglas && !$('.faltan', panel)) $('.tabs', panel).insertAdjacentHTML('beforebegin', '<p class="alerta faltan">Falta publicar las reglas nuevas en Firebase. Hasta entonces no se pueden guardar precios ni recibir pedidos.</p>');
  $('.tabs', panel).innerHTML = [['pedidos', 'Pedidos' + (n ? ` (${n} ${n === 1 ? 'nuevo' : 'nuevos'})` : '')], ['productos', 'Perfumes'], ['packs', 'Packs'], ['ajustes', 'Pagos y envíos']].map(([k, t]) => `<button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${t}</button>`).join('');
}
const cuerpo = () => { const c = $('#cuerpo'); c.innerHTML = { pedidos: vPedidos, productos: vProductos, packs: vPacks, ajustes: vAjustes }[tab](); if (tab === 'productos') pintarLista(); };

// ---------- pedidos ----------
const RAPIDAS = ['Confirmamos tu pago', 'Tu pedido ya está empaquetado', 'Entregado al correo, guía N.º ', 'Sale hoy a la tarde', 'Te escribimos por WhatsApp, revisá tus mensajes'];
const listaNotas = cod => (segs[cod]?.pasos || []).map((x, i) => [x, i]).reverse().map(([x, i]) => `<li><span><small>${new Date(x.fecha).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</small> ${x.nota ? esc(x.nota) : `<b>${esc(ESTADO_CLIENTE[x.estado]?.[0] || x.estado)}</b>`}</span>${x.nota ? `<button class="enlace" type="button" data-qnota="${i}" data-cod="${esc(cod)}">Borrar</button>` : ''}</li>`).join('');
const vNotas = p => `<div class="seg-adm"><h4>Notas para el cliente</h4><ul data-notas="${esc(p.codigo)}">${listaNotas(p.codigo)}</ul><form data-nota="${esc(p.id)}"><label for="n-${esc(p.id)}"><span>Nueva nota <small>(la ve quien tenga el código: no pongas datos personales)</small></span><textarea id="n-${esc(p.id)}" maxlength="400" rows="2" required></textarea></label><div class="fila rapidas">${RAPIDAS.map(r => `<button type="button" data-rap="${esc(r)}">${esc(r.trim())}</button>`).join('')}</div><div class="fila"><button class="btn chico" type="submit">Publicar nota</button><a class="btn chico claro" href="${esc(enlaceWa(p.telefono, `Hola ${p.nombre}, hay novedades de tu pedido ${p.codigo}. Miralas acá: ${enlaceSeguir(p.codigo)}`))}" target="_blank" rel="noopener">Avisarle por WhatsApp</a><a class="enlace" href="#seguimiento-${esc(p.codigo)}">Ver como cliente</a></div></form></div>`;
function vPedidos() {
  if (!pedidos) return '<p>Cargando pedidos…</p>';
  if (!pedidos.length) return '<p class="nada">Todavía no hay pedidos. Cuando alguien compre, aparece acá al instante.</p>';
  const q = buscaPed.toLowerCase(), ps = pedidos.filter(p => !q || `${p.codigo} ${p.nombre} ${p.apellido} ${p.telefono}`.toLowerCase().includes(q));
  return `${sinSeg ? '<p class="alerta" style="margin-bottom:14px">El seguimiento todavía no está activo: falta publicar las reglas nuevas en Firebase. Los pedidos entran igual.</p>' : ''}<div class="barra"><input type="search" id="f-ped" placeholder="Código, nombre o teléfono" aria-label="Buscar pedido" value="${esc(buscaPed)}"></div><div id="peds">` + (ps.map(p => {
    const items = Array.isArray(p.items) ? p.items : [];
    // El pedido lo arma el navegador del cliente: se vuelve a calcular con los precios de la tienda.
    const real = items.reduce((s, i) => { const r = resolver(E.t, i); return r && Number.isInteger(i.cant) && i.cant > 0 ? s + r.precio * i.cant : NaN; }, 0) + (p.entrega === 'ubicacion' ? E.t.ajustes.envio || 0 : 0);
    return `<article class="ped ${p.estado === 'nuevo' ? 'nuevo' : ''}"><div class="top"><h3>${esc(p.codigo)}: ${esc(p.nombre)} ${esc(p.apellido)}<br><small style="font-weight:400">${new Date(p.fecha).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })}</small></h3><span class="precio">${gs(p.total)}</span>
    <select data-estado="${esc(p.id)}" aria-label="Estado del pedido ${esc(p.codigo)}">${opciones(ESTADOS.map(e => [e, e[0].toUpperCase() + e.slice(1)]), p.estado)}</select></div>
    ${real === p.total ? '' : `<p class="alerta">${Number.isNaN(real) ? 'Algún artículo cambió o ya no está en la tienda. Revisá el precio antes de aceptar.' : `Con los precios actuales el total sería ${gs(real)}. Revisalo antes de aceptar.`}</p>`}
    <div>${items.map(i => `<p>${esc(i.cant)} x ${esc(i.nombre)} <small>${esc(i.detalle)}</small></p>`).join('')}${p.entrega === 'ubicacion' ? `<p>Envío: ${p.envio == null ? 'a coordinar' : gs(p.envio)}</p>` : ''}</div>
    <div><p>${p.entrega === 'ubicacion' ? `Entrega en su ubicación. <a href="${esc(enlaceMapa(p.ubicacion))}" target="_blank" rel="noopener">Abrir en el mapa</a>` : `Correo o transporte: <b>${esc(p.transportadora)}</b>`}</p><p>${esc(p.ciudad)}, ${esc(p.departamento)}${p.referencia ? '. ' + esc(p.referencia) : ''}</p>${p.documento ? `<p>DNI o CUIT: ${esc(p.documento)}</p>` : ''}${p.operacion ? `<p>Operación: ${esc(p.operacion)}</p>` : ''}
    <p class="fila" style="margin-top:10px"><a class="btn chico" href="${esc(enlaceWa(p.telefono, `Hola ${p.nombre}, te escribo por tu pedido ${p.codigo}.`))}" target="_blank" rel="noopener">WhatsApp</a>${p.conComprobante ? `<button class="btn chico claro" type="button" data-comp="${esc(p.id)}">Ver comprobante</button>` : 'Sin comprobante'}</p></div>${vNotas(p)}<p class="todo"><button class="enlace" type="button" data-qped="${esc(p.id)}">Borrar pedido</button></p></article>`;
  }).join('') || '<p class="nada">Ningún pedido coincide.</p>') + '</div>';
}
export async function verPedido(id) {
  tab = 'pedidos'; pintarPanel();
  for (let i = 0; i < 40 && !pedidos; i++) await new Promise(r => setTimeout(r, 250));
  const el = $$('[data-estado]', panel).find(x => x.dataset.estado === id)?.closest('.ped');
  if (!el) return aviso('No encontré ese pedido.');
  el.scrollIntoView({ block: 'center' }); verComprobante(id);
}
async function verComprobante(id) {
  try {
    const c = await E.motor.comprobante(id);
    if (c?.startsWith('data:image/')) { const d = ventana('<h2>Comprobante</h2><img alt="Comprobante del pago">'); $('img', d).src = c; }
    else if (c?.startsWith('data:application/pdf;base64,')) {
      const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(c.split(',')[1]), x => x.charCodeAt(0))], { type: 'application/pdf' }));
      ventana(`<h2>Comprobante</h2><a class="btn" href="${url}" target="_blank" rel="noopener">Abrir el PDF</a>`).addEventListener('close', () => URL.revokeObjectURL(url));
    } else aviso('El comprobante no se puede abrir.');
  } catch { aviso('No se pudo abrir el comprobante.'); }
}

// ---------- perfumes: vienen solos de la tienda de Paraguay; acá se les pone el precio ----------
let costos = {}, cortarCostos = null;
const cuesta = p => p.fijo ? costos[p.id] || 0 : p.precio ? costo(p.precioPY, E.t.auto) : 0, ganancia = p => cuesta(p) && p.precio ? p.precio - cuesta(p) : null, falta = p => p.enOrigen && !p.precio;
const dice = g => g < 0 ? `Perdés ${gs(-g)}` : `Ganás ${gs(g)}`;
const vProductos = () => `<p class="nota">Los perfumes y sus fotos se cargan en la tienda de Paraguay y aparecen acá solos. El precio también: se pasa a pesos con tu ganancia. Solo podés escribirlo a mano cuando en Paraguay falta o es sospechoso, y pasa a automático apenas lo corregís allá. Sin precio se ven con “Consultar precio” y te escriben por WhatsApp. Para esconder uno, sacale “A la venta”. <a href="https://joellpethers-max.github.io/pagina-de-ventas-amora-fragancia/" target="_blank" rel="noopener">Agregar o editar perfumes en la tienda de Paraguay</a></p>
  <div class="barra"><select id="f-sec" aria-label="Sección">${opciones([['', 'Todas las secciones'], ...secs], filtro.sec)}</select><input id="f-q" type="search" placeholder="Buscar" aria-label="Buscar perfume" value="${esc(filtro.q)}"></div><div class="avisos" id="avisos"></div><div id="regs"></div>`;
function pintarLista() {
  const q = filtro.q.toLowerCase(), n = E.t.productos.filter(falta).length, ps = E.t.productos.filter(p => (!filtro.sec || p.seccion === filtro.sec) && (p.nombre + ' ' + p.marca).toLowerCase().includes(q)).sort((a, b) => falta(b) - falta(a) || porPrestigio(a.marca, b.marca) || a.nombre.localeCompare(b.nombre, 'es'));
  $('#avisos').innerHTML = n ? `<div><p><b>${n === 1 ? '1 perfume espera precio' : n + ' perfumes esperan precio'}.</b> ${n === 1 ? 'Está' : 'Están'} al principio de la lista. Ponéselo en Paraguay y aparece acá.</p></div>` : '';
  $('#avisos').insertAdjacentHTML('afterbegin', `<div><p><b>Los precios se cargan solos.</b> Salen de los de Paraguay: ${coma(E.t.auto.gs)} guaraníes por peso y ${E.t.auto.pct}% de ganancia. ${estadoDia()}</p><button class="btn chico" type="button" data-cotizar>Cotización y ganancia</button></div>`); $('[data-cotizar]').onclick = cotizar;
  $('#regs').innerHTML = ps.map(p => { const g = ganancia(p); return `<div class="reg">${cajaFoto(p, 'div')}<div><b>${esc(p.nombre)}</b><small>${esc(p.marca || nombreSeccion(p.seccion))}${p.ml ? `, ${p.ml} ml` : ''}${p.precio ? p.precioPY ? p.fijo ? ', precio a mano hasta que corrijas el de Paraguay' : ', precio automático' : '' : dudoso(alla(p)) ? ', revisá el precio en Paraguay, es muy bajo' : ', falta el precio'}${p.enOrigen ? '' : ', pausado en la tienda de Paraguay'}${enOferta(p) ? `<span class="era-p">En oferta, antes ${gs(p.precioAntes)}</span>` : ''}</small>${g === null ? '' : `<small class="${g < 0 ? 'pierde' : 'gana'}">${dice(g)}</small>`}</div>
    <input inputmode="numeric" data-precio="${esc(p.id)}" value="${p.precio ? gs(p.precio) : ''}" placeholder="Precio en pesos" aria-label="Precio de ${esc(p.nombre)}" ${p.solo ? 'readonly' : ''}><label><input type="checkbox" data-disp="${esc(p.id)}" ${p.oculto || !p.enOrigen ? '' : 'checked'} ${p.enOrigen ? '' : 'disabled'}>A la venta</label>${p.solo ? '' : `<button class="btn chico claro" type="button" data-calc="${esc(p.id)}">Calcular</button>`}</div>`; }).join('') || '<p class="nada">No hay perfumes acá todavía.</p>';
  activarFotos($('#regs'));
}
// Costo más lo que se quiere ganar = precio. El costo queda en un lugar que solo lee el administrador.
function fPrecio(id) {
  const p = buscar(E.t, id), d = ventana(`<h2>Precio de ${esc(p.nombre)}</h2><form class="campos">
  <label for="g-cos"><span>¿Cuánto te cuesta?</span><input id="g-cos" inputmode="numeric" placeholder="En pesos" value="${cuesta(p) || ''}"></label>
  <label for="g-gan"><span>¿Cuánto querés ganar?</span><input id="g-gan" inputmode="numeric" value="${ganancia(p) > 0 ? ganancia(p) : ''}"></label>
  <div class="todo fila modos" role="group" aria-label="La ganancia es"><button class="btn chico claro" type="button" data-en="$" aria-pressed="true">En pesos</button><button class="btn chico claro" type="button" data-en="%" aria-pressed="false">En porcentaje</button></div>
  <label class="todo" for="g-pre"><span>Precio de venta</span><input id="g-pre" inputmode="numeric" value="${p.precio || ''}"></label><p class="nota todo" id="g-res" role="status"></p>
  <label class="todo" for="g-ant"><span>Precio de antes <small>(opcional, para ofertas)</small></span><input id="g-ant" inputmode="numeric" value="${p.precioAntes || ''}" aria-describedby="g-ant-n"></label><p class="nota todo" id="g-ant-n" role="status"></p>
  <p class="error todo" role="alert"></p><button class="btn todo" type="submit">Guardar</button><p class="nota todo">El costo y la ganancia los ves solo vos.</p></form>`);
  let en = '$'; const n = i => entero($('#' + i, d).value), res = () => { const c = n('g-cos'), v = n('g-pre'); $('#g-res', d).textContent = c && v ? `${dice(v - c)} por cada uno${v >= c ? `, un ${Math.round((v - c) / c * 100)}% sobre lo que te cuesta` : ''}.` : ''; };
  const verOferta = () => { $('.error', d).textContent = ''; const q = { precio: n('g-pre'), precioAntes: n('g-ant') }; $('#g-ant-n', d).textContent = !q.precioAntes ? 'Usalo en Black Friday u otra promoción: se muestra tachado al lado del precio de venta. Vacío, se ve solo el precio normal.' : enOferta(q) ? `Se va a ver: antes ${gs(q.precioAntes)}, ahora ${gs(q.precio)}, ${baja(q)}% menos.` : 'El precio de antes tiene que ser mayor que el de venta.'; }; $('#g-ant', d).oninput = verOferta;
  const calcular = () => { const c = n('g-cos'), g = n('g-gan'); if (c && g) $('#g-pre', d).value = redondo(en === '%' ? Math.round(c * (100 + g) / 100) : c + g); res(); verOferta(); };
  $('#g-cos', d).oninput = $('#g-gan', d).oninput = calcular; $('#g-pre', d).oninput = () => { res(); verOferta(); }; res(); verOferta();
  $$('[data-en]', d).forEach(b => { b.onclick = () => { en = b.dataset.en; $$('[data-en]', d).forEach(x => x.setAttribute('aria-pressed', x === b)); calcular(); }; });
  $('form', d).onsubmit = async e => { e.preventDefault(); if (!n('g-pre')) { $('.error', d).textContent = 'Escribí el precio.'; return; } if (n('g-ant') && n('g-ant') <= n('g-pre')) { $('.error', d).textContent = 'El precio de antes tiene que ser mayor que el de venta. Si no hay oferta, dejalo vacío.'; return; } const bt = $('[type=submit]', d), c = n('g-cos'), v = n('g-pre'), an = n('g-ant'); bt.disabled = true;
    try { if (c !== (costos[id] || 0)) await E.motor.guardarCosto(id, c); if (await guardar(t => { const y = buscar(t, id); if (y) { y.precio = v; y.precioAntes = an; if (v !== p.precio || an !== (p.precioAntes || 0)) y.fijo = true; } })) d.close(); } catch (x) { console.error(x); $('.error', d).textContent = 'No se pudo guardar. Revisá la conexión.'; } bt.disabled = false; };
}

// ---------- packs ----------
const vPacks = () => SECCIONES.map(s => {
  const c = E.t.perso[s.id];
  return `<section class="bloque"><div class="barra"><h3 style="font-size:22px;margin-right:auto">${s.nombre}</h3><button class="btn chico" type="button" data-npack="${s.id}">Crear pack</button></div>
  ${NIVELES.flatMap(n => E.t.packs.filter(k => k.seccion === s.id && k.nivel === n.id)).map(k => `<div class="reg"><span class="${k.nivel}" style="width:44px;height:44px;border-radius:50%"></span><div><b>${esc(k.nombre)}</b><small>${esc(k.productos.map(i => buscar(E.t, i)?.nombre).filter(Boolean).join(', '))}</small>${k.activo && !packListo(E.t, k) ? '<small style="color:#a80030">No se ve en la tienda: un perfume no está a la venta</small>' : ''}</div><span class="precio">${gs(k.precio)}</span><label><input type="checkbox" data-pact="${esc(k.id)}" ${k.activo ? 'checked' : ''}>A la venta</label><button class="btn chico claro" type="button" data-epack="${esc(k.id)}">Editar</button></div>`).join('') || '<p class="nada">No hay packs en esta sección.</p>'}
  <form class="barra" data-perso="${s.id}" style="margin-top:16px;align-items:end"><label style="padding-bottom:12px"><input type="checkbox" name="activo" ${c.activo ? 'checked' : ''}>Pack personalizable</label>${[['min', 'Mínimo'], ['max', 'Máximo'], ['descuento', 'Descuento %']].map(([k, n]) => `<label style="width:110px"><span>${n}</span><input name="${k}" id="pz-${s.id}-${k}" inputmode="numeric" value="${c[k]}"></label>`).join('')}<button class="btn claro" type="submit">Guardar</button></form></section>`;
}).join('');
function fPack(sec, id) {
  const k = id ? E.t.packs.find(x => x.id === id) : { nivel: 'bronce', nombre: '', productos: [], precio: '', activo: true };
  const ps = E.t.productos.filter(p => p.seccion === sec && p.precio > 0).sort((a, b) => a.precio - b.precio);
  const nom = n => `Pack ${NIVELES.find(x => x.id === n).nombre} ${nombreSeccion(sec)}`;
  const d = ventana(`<h2>${id ? 'Editar' : 'Crear'} pack de ${nombreSeccion(sec)}</h2><form><div class="campos"><label for="k-niv"><span>Nivel</span><select id="k-niv">${opciones(NIVELES.map(n => [n.id, n.nombre]), k.nivel)}</select></label><label for="k-nom"><span>Nombre</span><input id="k-nom" maxlength="80" required value="${esc(k.nombre || nom(k.nivel))}"></label>
  <label for="k-n"><span>Cantidad de perfumes</span><input id="k-n" inputmode="numeric" value="${k.productos.length || 3}"></label><label for="k-des"><span>Descuento %</span><input id="k-des" inputmode="numeric" value="10"></label></div>
  <p class="nota">Bronce toma los más baratos, Plata los del medio y Oro los más caros. Después podés cambiar cualquiera a mano.</p><button class="btn claro" type="button" id="k-auto">Armar automáticamente</button>
  <h3>Perfumes, de menor a mayor precio</h3><div class="lista">${ps.map(p => `<label><input type="checkbox" value="${esc(p.id)}" ${k.productos.includes(p.id) ? 'checked' : ''}><b>${esc(p.nombre)}</b><small>${gs(p.precio)}${visible(p) ? '' : ', no está a la venta'}</small></label>`).join('') || 'Primero poneles precio a los perfumes de esta sección.'}</div>
  <div class="campos" style="margin-top:16px"><label for="k-pre"><span>Precio del pack en pesos</span><input id="k-pre" inputmode="numeric" required value="${k.precio}"></label><p id="k-sum" style="align-self:end;padding-bottom:12px"></p></div>
  <p class="error" role="alert"></p><div class="fila"><button class="btn" type="submit">Guardar</button>${id ? '<button class="enlace" type="button" data-borrar>Eliminar pack</button>' : ''}</div></form>`, 'ancha');
  const el = () => $$('.lista input:checked', d).map(i => buscar(E.t, i.value)).filter(Boolean), v = i => $('#' + i, d).value.trim();
  const sumar = () => { const e = el(); $('#k-sum', d).textContent = `${e.length} elegidos. Por separado: ${gs(suma(e))}`; };
  const precio = () => { $('#k-pre', d).value = conDescuento(suma(el()), Math.min(90, entero(v('k-des')))); };
  $('.lista', d).onchange = () => { sumar(); precio(); }; $('#k-des', d).oninput = precio; sumar();
  $('#k-niv', d).onchange = e => { if (NIVELES.some(n => nom(n.id) === v('k-nom'))) $('#k-nom', d).value = nom(e.target.value); };
  $('#k-auto', d).onclick = () => { const ids = sugerirPack(E.t, sec, v('k-niv'), entero(v('k-n')) || 3).map(p => p.id); $$('.lista input', d).forEach(i => { i.checked = ids.includes(i.value); }); sumar(); precio(); };
  $('form', d).onsubmit = async e => {
    e.preventDefault(); const productos = el().map(p => p.id);
    if (!productos.length || !entero(v('k-pre')) || !v('k-nom')) { $('.error', d).textContent = 'Elegí los perfumes, el nombre y el precio.'; return; }
    const n = { id: id || nuevoId(), seccion: sec, nivel: v('k-niv'), nombre: v('k-nom'), productos, precio: entero(v('k-pre')) };
    if (await guardar(t => { const y = t.packs.find(x => x.id === n.id); if (y) Object.assign(y, n); else t.packs.push({ ...n, activo: true }); })) d.close();
  };
  const b = $('[data-borrar]', d); if (b) b.onclick = async () => { if (await confirmar(`¿Eliminar ${k.nombre}?`, 'Eliminar') && await guardar(t => { t.packs = t.packs.filter(x => x.id !== id); }, 'Pack eliminado')) d.close(); };
}

// ---------- ajustes ----------
const CUENTA = [['banco', 'Banco o billetera'], ['titular', 'Titular'], ['numero', 'CBU o CVU'], ['documento', 'DNI o CUIT'], ['alias', 'Alias']];
const fCuenta = (c = {}) => `<fieldset class="campos" style="border:1px solid var(--linea);border-radius:8px;padding:16px;margin:0 0 12px">${CUENTA.map(([k, n]) => `<label><span>${n}</span><input data-c="${k}" maxlength="80" value="${esc(c[k])}"></label>`).join('')}<button class="enlace" type="button" data-qcuenta style="align-self:end">Quitar cuenta</button></fieldset>`;
function vAjustes() {
  const a = E.t.ajustes;
  return `<form id="f-aj" style="max-width:760px"><h3 style="margin-bottom:12px">Cuentas para recibir transferencias</h3><div id="cuentas">${(a.cuentas.length ? a.cuentas : [{}]).map(fCuenta).join('')}</div><button class="btn claro" type="button" data-mcuenta>Agregar otra cuenta</button>
  <div class="campos" style="margin:26px 0"><label for="a-wa"><span>WhatsApp de la tienda</span><input id="a-wa" type="tel" placeholder="370 400 0000" value="${esc(a.whatsapp)}"></label><label for="a-ig"><span>Usuario de Instagram</span><input id="a-ig" value="${esc(a.instagram)}"></label>
  <label for="a-nom"><span>Nombre de la tienda</span><input id="a-nom" maxlength="60" required value="${esc(a.nombre)}"></label><label for="a-env"><span>Envío a ubicación en pesos <small>(0 es gratis, vacío es a coordinar)</small></span><input id="a-env" inputmode="numeric" value="${a.envio ?? ''}"></label>
  <label class="todo" for="a-tra"><span>Correos o transportes, uno por renglón</span><textarea id="a-tra" rows="5">${esc(a.transportadoras.join('\n'))}</textarea></label></div><p class="error" role="alert"></p><button class="btn" type="submit">Guardar cambios</button></form>`;
}

panel.addEventListener('click', async e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
  if (d.tab) { tab = d.tab; tabs(); cuerpo(); }
  else if (d.rap) { const x = $('textarea', b.closest('form')); x.value = d.rap; x.focus(); }
  else if (d.qped) {
    const p = pedidos.find(x => x.id === d.qped), listo = ['entregado', 'cancelado'].includes(p.estado);
    if (!await confirmar(`${listo ? '' : 'Este pedido todavía no está entregado. '}¿Borrar el pedido ${p.codigo} de ${p.nombre} ${p.apellido}? Se borran también el comprobante y el seguimiento, y no se puede recuperar.`, 'Borrar pedido')) return;
    b.disabled = true; intentados.add(p.id);
    try { await E.motor.borrarPedido(p); aviso('Pedido borrado'); } catch (x) { console.error(x); b.disabled = false; aviso('No se pudo borrar el pedido. Revisá la conexión.'); }
  }
  else if (d.qnota) { const p = pedidos.find(x => x.codigo === d.cod); b.disabled = true; try { await E.motor.anotar(p, s => { s.pasos.splice(+d.qnota, 1); }); aviso('Nota borrada'); } catch (x) { console.error(x); b.disabled = false; aviso('No se pudo borrar.'); } }
  else if ('salir' in d) { cortar?.(); cortarSeg?.(); cortarCostos?.(); cortar = cortarSeg = cortarCostos = null; costos = {}; segs = {}; segListo = false; intentados.clear(); pedidos = null; await E.motor.salir(); }
  else if (d.comp) verComprobante(d.comp);
  else if (d.calc) fPrecio(d.calc);
  else if (d.npack) fPack(d.npack); else if (d.epack) fPack(E.t.packs.find(k => k.id === d.epack).seccion, d.epack);
  else if ('mcuenta' in d) $('#cuentas').insertAdjacentHTML('beforeend', fCuenta());
  else if ('qcuenta' in d) b.closest('fieldset').remove();
});
panel.addEventListener('input', e => { if (e.target.id === 'f-q') { filtro.q = e.target.value; pintarLista(); } if (e.target.id === 'f-ped') { buscaPed = e.target.value; const a = document.createElement('div'); a.innerHTML = vPedidos(); $('#peds').replaceWith($('#peds', a)); } });
panel.addEventListener('change', async e => {
  const x = e.target, d = x.dataset;
  if (x.id === 'f-sec') { filtro.sec = x.value; pintarLista(); }
  else if (d.precio) guardar(t => { const p = buscar(t, d.precio); if (p) { p.precio = entero(x.value); p.fijo = p.precio > 0; } });
  else if (d.disp) guardar(t => { const p = buscar(t, d.disp); if (p) p.oculto = !x.checked; });
  else if (d.pact) guardar(t => { const k = t.packs.find(y => y.id === d.pact); if (k) k.activo = x.checked; });
  else if (d.estado) try { const v = await E.motor.estadoPedido(pedidos.find(p => p.id === d.estado), x.value); aviso(v ? 'Estado actualizado: el cliente ya lo ve' : 'Estado actualizado, pero el seguimiento no está activo'); } catch { aviso('No se pudo cambiar el estado.'); }
});
panel.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.nota) {
    const p = pedidos.find(x => x.id === f.dataset.nota), x = $('textarea', f), nota = x.value.trim(), bt = $('[type=submit]', f); if (!nota) return; bt.disabled = true;
    try { await E.motor.anotar(p, s => { s.pasos.push({ nota, estado: s.estado, fecha: Date.now() }); }); x.value = ''; aviso('Nota publicada: el cliente ya la ve'); } catch (er) { console.error(er); aviso('No se pudo publicar la nota. Revisá que las reglas nuevas estén publicadas en Firebase.'); }
    bt.disabled = false; return;
  }
  if (f.dataset.perso) {
    const n = k => entero(f.elements[k].value), min = Math.max(2, n('min')), max = Math.min(50, Math.max(min, n('max')));
    return guardar(t => { t.perso[f.dataset.perso] = { activo: f.elements.activo.checked, min, max, descuento: Math.min(90, n('descuento')) }; });
  }
  const v = i => $('#' + i).value.trim(), er = $('.error', f); er.textContent = '';
  if (v('a-wa') && !telefonoValido(v('a-wa'))) { er.textContent = 'Escribí el WhatsApp con código de área, sin 0 ni 15. Por ejemplo, 370 400 0000.'; return; }
  const cuentas = $$('#cuentas fieldset').map(s => Object.fromEntries($$('[data-c]', s).map(i => [i.dataset.c, i.value.trim()]))).filter(c => c.numero || c.alias);
  guardar(t => { Object.assign(t.ajustes, { nombre: v('a-nom') || 'Amora Fragancia', whatsapp: telefono(v('a-wa')), instagram: v('a-ig').replace(/^@/, ''), envio: v('a-env') === '' ? null : entero(v('a-env')), transportadoras: [...new Set(v('a-tra').split('\n').map(s => s.trim().slice(0, 80)).filter(Boolean))], cuentas }); });
});
