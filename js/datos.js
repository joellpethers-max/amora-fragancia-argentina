// Guarda y lee los datos. Dos motores con la misma forma: demostración (navegador) y Firebase.
import { CONFIG } from './config.js';
import { TIENDA_VACIA, nuevoId } from './util.js';
import { EJEMPLO } from './ejemplo.js';
import { documento, conAtajo } from './rapido.js';
import { automatico, conDia, traerDia } from './cambio.js';

// Copia pública del pedido: sin nombre, teléfono, dirección ni montos.
const publica = (p, id) => ({ pedido: id, estado: p.estado || 'nuevo', items: p.items.map(i => `${i.cant} x ${i.nombre}`.slice(0, 160)), pasos: [] });

// La tienda argentina se arma con lo de Paraguay (solo se lee, nunca se escribe) más lo propio de acá, que se guarda en publico/argentina:
// - cambios: por perfume de Paraguay, solo los datos que se editaron acá. Lo demás sigue copiándose de allá.
// - propios: perfumes que existen solo en Argentina, con su precio en pesos.
// - precios: el precio elegido acá, o el puesto a mano mientras en Paraguay falte o sea sospechoso; y si está oculto. El resto sale solo.
// - notas, packs, cuentas y envíos.
const CAMPOS = ['nombre', 'marca', 'seccion', 'genero', 'ml', 'descripcion', 'volumen', 'estrella', 'salida', 'corazon', 'fondo', 'dura', 'siente', 'momento', 'familia', 'corte', 'fuente', 'foto', 'hd', 'atras', 'atrasHd'];
export const igual = (a, b) => (a || '') === (b || '');
const unir = (base, ar) => {
  const p = ar?.precios || {}, auto = conDia(ar?.auto);
  const deAca = (ar?.propios || []).map(x => ({ ...x, propio: true, fijo: true, solo: false, precio: x.precio || 0, precioAntes: x.precioAntes || 0, precioPY: 0, antesPY: 0, oculto: !!x.oculto, enOrigen: true, disponible: !x.oculto }));
  const deAlla = (base?.productos || []).map(x => {
    const m = p[x.id] || {}, c = ar?.cambios?.[x.id] || {}, au = automatico(x, auto), elegido = !!m.elegido && m.precio > 0, fijo = m.precio > 0 && (elegido || !au.precio), a = fijo ? m : au;
    return { ...x, ...c, cambiado: Object.keys(c).length > 0, elegido, fijo, solo: au.precio > 0 && !fijo, autoPrecio: au.precio, precio: a.precio, precioAntes: a.antes || 0, precioPY: x.precio || 0, antesPY: x.precioAntes || 0, estrellaPY: !!x.estrella, oculto: !!m.oculto, enOrigen: !!x.disponible, disponible: !!x.disponible && !m.oculto };
  });
  return { ...completar(ar), notas: { ...base?.notas, ...ar?.notas }, productos: [...deAca, ...deAlla] };
};
const propio = (t, ar, base) => {
  const precios = { ...ar?.precios }, cambios = { ...ar?.cambios }, propios = [], alla = new Map((base?.productos || []).map(x => [x.id, x])); // queda también lo de un perfume que hoy no está en la lista
  for (const p of t.productos) {
    const x = alla.get(p.id);
    if (!x) { propios.push({ id: p.id, ...Object.fromEntries(CAMPOS.filter(k => p[k]).map(k => [k, p[k]])), nombre: p.nombre, seccion: p.seccion, genero: p.genero, precio: p.precio || 0, precioAntes: p.precioAntes || 0, oculto: !!p.oculto }); continue; }
    const fijo = p.fijo && !p.restaurar, c = p.restaurar ? {} : Object.fromEntries(CAMPOS.filter(k => !igual(p[k], x[k])).map(k => [k, p[k] ?? '']));
    if (fijo || p.oculto) precios[p.id] = { precio: fijo ? p.precio || 0 : 0, oculto: !!p.oculto, ...(fijo && { fijo: true }), ...(fijo && p.elegido && { elegido: true }), ...(fijo && p.precioAntes && { antes: p.precioAntes }) }; else delete precios[p.id];
    if (Object.keys(c).length) cambios[p.id] = c; else delete cambios[p.id];
  }
  const notas = Object.fromEntries(Object.entries(t.notas || {}).filter(([k, v]) => v?.foto !== base?.notas?.[k]?.foto));
  return { precios, cambios, propios, notas, auto: t.auto, packs: t.packs, perso: t.perso, ajustes: t.ajustes };
};
// Las fotos de acá llevan su propia marca. Es lo único que este panel puede subir o borrar: las de Paraguay no las toca.
const MIA = 'ar-', esMia = id => String(id || '').startsWith(MIA);
const completar = t => {
  const v = TIENDA_VACIA();
  const ajustes = { ...v.ajustes, ...t?.ajustes };
  ajustes.whatsapp ||= v.ajustes.whatsapp; // sin número no llegarían los pedidos
  return { ...v, auto: conDia(t?.auto), packs: t?.packs || [], perso: { ...v.perso, ...t?.perso }, ajustes };
};

async function motorDemo() {
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('amoraAR.' + k)) ?? d; } catch { return d; } };
  const poner = (k, v) => { try { localStorage.setItem('amoraAR.' + k, JSON.stringify(v)); } catch { throw new Error('El navegador no tiene más espacio para la demostración.'); } };
  // Las fotos HD no entran en localStorage: van a IndexedDB.
  const caja = new Promise((ok, mal) => { const r = indexedDB.open('amoraAR', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); caja.catch(() => {});
  const fotos = async (modo, fn) => { const tx = (await caja).transaction('fotos', modo), r = fn(tx.objectStore('fotos')); return new Promise((ok, mal) => { tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => mal(new Error('El navegador no tiene más espacio para la demostración.')); }); };
  const leerFoto = id => fotos('readonly', s => s.get(id)).catch(() => null);
  const [base, inicial] = EJEMPLO(); await traerDia(); let t = unir(base, leer('tienda', null) || inicial), admin = false, alCosto;
  let alTienda, alAdmin, alPedidos;
  const oyentes = new Set(), cambiarSeg = (cod, fn, base) => { const t = leer('seg', {}); t[cod] ||= base; fn(t[cod]); poner('seg', t); oyentes.forEach(o => o.f(o.cod ? t[o.cod] || null : t)); };
  return {
    demo: true,
    async iniciar(fT, fA) { alTienda = fT; alAdmin = fA; fT(t); fA(false); },
    async entrar() { admin = true; alAdmin(true); },
    async salir() { admin = false; alAdmin(false); },
    async cambiar(fn) { const c = structuredClone(t); fn(c); const ar = propio(c, leer('tienda', null) || inicial, base); poner('tienda', ar); t = unir(base, ar); alTienda(t); },
    verCostos(f) { alCosto = f; f(leer('costos', {})); return () => { alCosto = null; }; },
    async guardarCosto(id, n) { const c = { ...leer('costos', {}), [id]: n }; poner('costos', c); alCosto?.(c); },
    async subirFoto(data, silueta) { const id = MIA + nuevoId(); await fotos('readwrite', s => s.put({ data, silueta }, id)); return id; },
    async borrarFoto(id) { if (esMia(id)) await fotos('readwrite', s => s.delete(id)); },
    async clave() { return leer('ia', ''); },
    async guardarClave(k) { poner('ia', k); return true; },
    async silueta(id) { return (await leerFoto(id))?.silueta ?? leer('sil.' + id, null); },
    async foto(id) { return (await leerFoto(id))?.data ?? leer('foto.' + id, null); },
    async crearPedido(p, comp) {
      const id = nuevoId(20), ps = leer('pedidos', []);
      poner('comp.' + id, comp);
      ps.unshift({ ...p, id, estado: 'nuevo', fecha: Date.now() }); poner('pedidos', ps); alPedidos?.(ps);
      cambiarSeg(p.codigo, () => {}, { ...publica(p, id), fecha: Date.now() });
      return id;
    },
    verPedidos(f) { alPedidos = f; f(leer('pedidos', [])); return () => { alPedidos = null; }; },
    async estadoPedido(p, estado) { const ps = leer('pedidos', []); ps.find(x => x.id === p.id).estado = estado; poner('pedidos', ps); alPedidos?.(ps); cambiarSeg(p.codigo, s => { s.estado = estado; s.pasos.push({ estado, fecha: Date.now() }); }, { ...publica(p, p.id), fecha: p.fecha }); return true; },
    async anotar(p, fn) { cambiarSeg(p.codigo, fn, { ...publica(p, p.id), fecha: p.fecha }); },
    seguir(cod, f) { const x = { cod, f }; oyentes.add(x); f(leer('seg', {})[cod] || null); return () => oyentes.delete(x); },
    verSeguimientos(f) { const x = { f }; oyentes.add(x); f(leer('seg', {})); return () => oyentes.delete(x); },
    async comprobante(id) { return leer('comp.' + id, null); },
    async borrarPedido(p) {
      const t = leer('seg', {}); delete t[p.codigo]; poner('seg', t); localStorage.removeItem(Object.keys(localStorage).find(k => k.endsWith('amoraAR.comp.' + p.id)) || '');
      const ps = leer('pedidos', []).filter(x => x.id !== p.id); poner('pedidos', ps); alPedidos?.(ps); oyentes.forEach(o => o.f(o.cod ? t[o.cod] || null : t));
    },
  };
}

async function motorFirebase() {
  const F = await import('../lib/firebase.js');
  const app = F.initializeApp(CONFIG.firebase, 'argentina'), auth = F.getAuth(app); // con nombre propio: la sesión de este panel es aparte de la de Paraguay
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  const emulador = CONFIG.emulador && location.hostname === 'localhost'; // solo para pruebas en la compu
  if (emulador) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  const ref = F.doc(db, 'publico', 'argentina'), origen = F.doc(db, 'publico', 'tienda'), costos = F.doc(db, 'ar_privado', 'costos');
  const enCamino = new Map(); // la foto y su silueta vienen juntas: se bajan una sola vez aunque las pidan dos
  const leerFoto = id => { // una foto nunca cambia de contenido: si ya está guardada en el equipo no se vuelve a bajar
    if (!enCamino.has(id)) { const r = F.doc(db, 'fotos', id), q = F.getDocFromCache(r).catch(() => null).then(async s => (s?.exists() ? s : await F.getDoc(r)).data()); enCamino.set(id, q); const fin = () => setTimeout(() => enCamino.delete(id), 4000); q.then(fin, () => enCamino.delete(id)); }
    return enCamino.get(id);
  };
  const esAdmin = u => !!u && u.emailVerified && CONFIG.admins.includes(u.email?.toLowerCase());
  return {
    demo: false,
    async iniciar(fT, fA, fE) {
      let base, ar, sigue = false; const deCaja = {}, listo = () => { if (base && ar && sigue) fT(unir(base, ar), deCaja.base || deCaja.ar); }, seguir = () => { sigue = true; listo(); };
      traerDia().then(seguir); setTimeout(() => { if (!sigue) seguir(); }, 2500); // si la cotización tarda, la tienda abre con la última guardada y después se acomoda
      F.onSnapshot(origen, s => { if (s.exists() || !s.metadata.fromCache) { base = s.data() || {}; deCaja.base = s.metadata.fromCache; listo(); } }, fE);
      F.onSnapshot(ref, s => { if (s.exists() || !s.metadata.fromCache) { ar = s.data() || {}; deCaja.ar = s.metadata.fromCache; listo(); } }, e => { console.warn('Tienda argentina:', e.code); this.sinReglas = true; ar = {}; listo(); }); // sin las reglas nuevas se ve, pero sin precios
      F.onAuthStateChanged(auth, u => fA(esAdmin(u)));
    },
    async entrar() {
      const prov = new F.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
      const r = emulador
        ? await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(JSON.stringify({ sub: window.correoPrueba || 'admin', email: window.correoPrueba || CONFIG.admins[0], email_verified: true })))
        : await F.signInWithPopup(auth, prov);
      if (!esAdmin(r.user)) { await F.signOut(auth); throw new Error('Esa cuenta no tiene acceso al panel.'); }
    },
    salir: () => F.signOut(auth),
    // Transacción: dos pestañas abiertas del panel no se pisan los cambios.
    cambiar: fn => F.runTransaction(db, async tx => { const [b, a] = [(await tx.get(origen)).data(), (await tx.get(ref)).data()]; if (!b) throw new Error('No se pudieron leer los perfumes.'); const t = unir(b, a); fn(t); tx.set(ref, JSON.parse(JSON.stringify(propio(t, a, b)))); }),
    verCostos: (f, fE) => F.onSnapshot(costos, s => f(s.data() || {}), fE),
    guardarCosto: (id, n) => F.setDoc(costos, { [id]: n }, { merge: true }),
    async subirFoto(data, silueta) { const id = MIA + nuevoId(); await F.setDoc(F.doc(db, 'fotos', id), { data, silueta: silueta || null }); return id; },
    borrarFoto: async id => { if (esMia(id)) await F.deleteDoc(F.doc(db, 'fotos', id)); },
    // La clave de la IA propia de esta tienda; si no hay, sirve la que ya estaba (solo se lee).
    async clave() { for (const r of [['ar_privado', 'ia'], ['privado', 'ia']]) try { const k = (await F.getDoc(F.doc(db, ...r))).data()?.clave; if (k) return k; } catch (e) { console.warn('Clave:', e.code); } return ''; },
    async guardarClave(k) { await F.setDoc(F.doc(db, 'ar_privado', 'ia'), { clave: k }); return true; },
    async foto(id) { return (await leerFoto(id))?.data ?? null; },
    async silueta(id) { return (await leerFoto(id))?.silueta ?? null; },
    crearPedido(p, comp) {
      const id = nuevoId(20), guardar = conSeg => F.runTransaction(db, async tx => {
        tx.set(F.doc(db, 'ar_pedidos', id), { ...p, estado: 'nuevo', fecha: F.serverTimestamp() });
        tx.set(F.doc(db, 'ar_comprobantes', id), { data: comp });
        if (conSeg) tx.set(F.doc(db, 'ar_seguimiento', p.codigo), { ...publica(p, id), fecha: F.serverTimestamp() });
        return id;
      });
      // si las reglas publicadas todavía no conocen el seguimiento, el pedido se guarda igual
      return guardar(true).catch(e => { if (e.code !== 'permission-denied') throw e; console.warn('Pedido sin seguimiento: faltan publicar las reglas.'); return guardar(false); });
    },
    verPedidos: (f, fE) => F.onSnapshot(F.query(F.collection(db, 'ar_pedidos'), F.orderBy('fecha', 'desc'), F.limit(200)),
      s => f(s.docs.map(d => ({ ...d.data(), id: d.id, fecha: d.data().fecha?.toMillis?.() ?? Date.now() }))), fE),
    async estadoPedido(p, estado) { // devuelve false si el estado cambió pero el cliente no lo puede ver
      await F.updateDoc(F.doc(db, 'ar_pedidos', p.id), { estado });
      return this.anotar(p, s => { s.estado = estado; s.pasos.push({ estado, fecha: Date.now() }); }).then(() => true, e => { console.error(e); return false; });
    },
    // el pedido, su comprobante y su seguimiento se van juntos
    borrarPedido: p => F.runTransaction(db, async tx => { tx.delete(F.doc(db, 'ar_pedidos', p.id)); tx.delete(F.doc(db, 'ar_comprobantes', p.id)); tx.delete(F.doc(db, 'ar_seguimiento', p.codigo)); }),
    anotar: (p, fn) => F.runTransaction(db, async tx => { if (!(await tx.get(F.doc(db, 'ar_pedidos', p.id))).exists()) throw new Error('Ese pedido ya no existe.'); const r = F.doc(db, 'ar_seguimiento', p.codigo), s = (await tx.get(r)).data() || { ...publica(p, p.id), fecha: F.Timestamp ? F.Timestamp.fromMillis(p.fecha) : new Date(p.fecha) }; fn(s); s.pasos = s.pasos.slice(-60); tx.set(r, s); }),
    seguir: (cod, f, fE) => F.onSnapshot(F.doc(db, 'ar_seguimiento', cod), s => { const d = s.data({ serverTimestamps: 'estimate' }); if (d || !s.metadata.fromCache) f(d ? { ...d, fecha: d.fecha?.toMillis?.() ?? Date.now() } : null); }, fE),
    verSeguimientos: (f, fE) => F.onSnapshot(F.query(F.collection(db, 'ar_seguimiento'), F.orderBy('fecha', 'desc'), F.limit(200)), s => f(Object.fromEntries(s.docs.map(d => [d.id, d.data()]))), fE),
    async comprobante(id) { return (await F.getDoc(F.doc(db, 'ar_comprobantes', id))).data()?.data ?? null; },
  };
}
export const crearMotor = () => CONFIG.firebase ? conAtajo({ llave: 'amoraAR.vista', completo: motorFirebase, leer: async () => { const [base, ar] = await Promise.all([documento('publico/tienda'), documento('publico/argentina').catch(() => null), Promise.race([traerDia(), new Promise(ok => setTimeout(ok, 2500))])]); if (!base) throw new Error('sin tienda'); return unir(base, ar || {}); }, acciones: ['clave', 'guardarClave', 'entrar', 'salir', 'cambiar', 'subirFoto', 'borrarFoto', 'crearPedido', 'verPedidos', 'estadoPedido', 'borrarPedido', 'anotar', 'seguir', 'verSeguimientos', 'comprobante', 'verCostos', 'guardarCosto'] }) : motorDemo();
