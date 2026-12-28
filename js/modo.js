// El interruptor de arriba. Femenino: la tienda rosa, igual a la de Paraguay, con los perfumes de mujer primero.
// Masculino: la azul y dorada (css/noche.css), con los de hombre primero. Se recuerda en el equipo de cada persona.
import { $, $$ } from './util.js';
const LLAVE = 'amoraAR.modo', raiz = document.documentElement;
export const ella = () => raiz.dataset.modo === 'ella';
export const genero = () => ella() ? 'Mujer' : 'Hombre';
export const elegido = () => { try { return !!localStorage.getItem(LLAVE); } catch { return false; } };
export const rango = p => p.genero === genero() ? 0 : p.genero === 'Unisex' ? 1 : 2; // primero los de ese lado, después los unisex
export const primero = ps => [...ps].sort((a, b) => rango(a) - rango(b));
export function poner(m, recordar = true) {
  raiz.dataset.modo = m; if (recordar) try { localStorage.setItem(LLAVE, m); } catch {}
  $('#noche').media = ella() ? 'not all' : 'all'; $('meta[name=theme-color]').content = ella() ? '#ffffff' : '#0a1a38';
  $$('[data-ir-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.irModo === m));
}
