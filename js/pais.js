// Todo lo propio de la Argentina: celulares, provincias, documentos y mapa.
export { CONTORNO as contornos, CIUDADES } from './argentina.js';
export const AR = true;
const dig = s => String(s || '').replace(/\D/g, '');
// 11 2345-6789, 011 15 2345-6789, +54 9 11 2345 6789 -> 5491123456789
const telAR = s => { let n = dig(s).replace(/^0+/, ''); if (n.length > 10 && n.startsWith('54')) n = n.slice(2).replace(/^9(?=\d{10})/, '').replace(/^0/, ''); if (n.length === 11 && n.startsWith('9')) n = n.slice(1); if (n.length === 12) n = n.replace(/^(11|\d{3}|\d{4})15(\d{6,8})$/, '$1$2'); return '549' + n; };
export const P = {
  id: 'AR', nombre: 'Argentina', del: 'de la Argentina', al: 'a toda la Argentina', titulo: 'Tu perfume, a cualquier punto de la Argentina', reside: 'en Argentina',
  bajada: 'Elegí uno, llevá un pack o armá el tuyo. Pagás en pesos por transferencia y recibís en tu casa o por correo.',
  tel: telAR, telOk: s => /^549\d{10}$/.test(telAR(s)), telEj: '11 2345 6789', telMal: 'Escribí tu celular con código de área, sin 0 ni 15. Por ejemplo, 11 2345 6789.',
  documento: 'DNI o CUIT', division: 'Provincia', cual: 'la provincia', elegi: 'Elegí una', cuenta: 'CBU o CVU',
  divisiones: ['Buenos Aires', 'Ciudad Autónoma de Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'],
  trans: 'correo o transporte', transN: 'Correo o transporte', caja: [-55.3, -21.6, -73.8, -53.5], centro: [-38.5, -63], zoom: 4,
};
export const enPais = u => u.lat > P.caja[0] && u.lat < P.caja[1] && u.lng > P.caja[2] && u.lng < P.caja[3];
export const paginaDe = () => location.origin + location.pathname;
