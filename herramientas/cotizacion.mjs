// Lee la cotización de compra del peso argentino en Maxicambios y la deja en cotizacion.json, que usa la tienda.
// La corre GitHub todos los días (.github/workflows/cotizacion.yml). A mano: node herramientas/cotizacion.mjs
import fs from 'fs';
import { pathToFileURL } from 'url';
const SITIO = 'https://www.maxicambios.com.py/', ARCHIVO = new URL('../cotizacion.json', import.meta.url);
const numero = s => { const x = s.trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(x) ? +x : NaN; };

// La tabla de monedas tiene las columnas Moneda, Compra y Venta. Si cambia de forma, falla en vez de adivinar.
export function leer(html) {
  for (const [tabla] of html.matchAll(/<table[\s\S]*?<\/table>/gi)) {
    const filas = [...tabla.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(([f]) => [...f.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => c[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()));
    const c = filas[0]?.findIndex(x => /^compra$/i.test(x)), v = filas[0]?.findIndex(x => /^venta$/i.test(x)), f = filas.find(x => /^peso ar$/i.test(x[0] || ''));
    if (!f || !(c > 0) || !(v > 0)) continue;
    const gs = numero(f[c] || ''), venta = numero(f[v] || '');
    if (!(gs >= .5 && gs <= 50 && venta >= gs && venta <= gs * 2)) throw new Error(`Valores raros: compra ${f[c]}, venta ${f[v]}`);
    return gs;
  }
  throw new Error('No encontré el peso argentino en la tabla de Maxicambios');
}
// Un salto de más del 20% puede ser un error de tipeo de ellos: se espera a verlo también otro día antes de mover los precios.
export function decidir(antes, gs, hoy) {
  const cerca = (a, b, t) => Math.abs(a - b) <= b * t;
  if (!antes?.gs || cerca(gs, antes.gs, .2) || antes.duda && antes.duda.dia < hoy && cerca(gs, antes.duda.gs, .1)) return { gs, visto: hoy };
  return { gs: antes.gs, visto: hoy, duda: antes.duda && cerca(gs, antes.duda.gs, .1) ? antes.duda : { gs, dia: hoy } };
}
async function bajar() {
  for (let i = 1; ; i++) try {
    const r = await fetch(SITIO, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('Maxicambios respondió ' + r.status); return await r.text();
  } catch (e) { if (i === 3) throw e; await new Promise(k => setTimeout(k, i * 15000)); }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  let antes = null; try { antes = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')); } catch {}
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(new Date()), leido = leer(await bajar()), x = decidir(antes, leido, hoy);
  fs.writeFileSync(ARCHIVO, JSON.stringify(x) + '\n'); console.log('Maxicambios:', leido, 'queda:', JSON.stringify(x));
}
