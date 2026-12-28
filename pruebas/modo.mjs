// Interruptor Femenino / Masculino: cada lado muestra solo lo suyo. Con los datos de demostración. Uso: node modo.mjs puerto
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const U=`http://localhost:${process.argv[2]||8123}/`,b=await chromium.launch(),errs=[],ck=(n,c)=>{console.log(c?'ok   ':'FALLA',n);if(!c)process.exitCode=1};
const AZUL='rgb(10, 26, 56)',BLANCO='rgb(255, 255, 255)';
await Promise.all([320,390,860,1280].map(async w=>{
  const c=await b.newContext({viewport:{width:w,height:w<800?640:800}}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(/fonts\./,r=>r.abort());await p.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const CONFIG={firebase:null,admins:[]}'}));
  // qué géneros aparecen en las tarjetas, estén a la vista o detrás de "Ver los n perfumes"
  const est=()=>p.evaluate(()=>{const g=[...new Set([...document.querySelectorAll('.prod small')].map(x=>/Mujer|Hombre|Unisex/.exec(x.textContent)?.[0]))].sort().join();return{g,fondo:getComputedStyle(document.querySelector('header')).backgroundColor,ancho:document.documentElement.scrollWidth-innerWidth,marcado:document.querySelector('[data-ir-modo][aria-pressed=true]')?.textContent,alto:Math.min(...[...document.querySelectorAll('.modo button')].map(x=>x.offsetHeight)),filtros:document.querySelectorAll('.col-f,[data-genero]').length}});
  const lado=x=>p.waitForFunction(x=>![...document.querySelectorAll('.prod small')].some(e=>e.textContent.includes(x)),x,{timeout:8000}).catch(()=>{});
  const entrada=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#entrada')).backgroundImage);
  const abierta=async()=>{await p.waitForSelector('.prod',{state:'attached'});await p.waitForSelector('#entrada',{state:'detached'})};
  await p.goto(U,{waitUntil:'commit'});await p.waitForSelector('#entrada',{state:'attached'});const e1=await entrada();await abierta();
  let e=await est();ck(w+' masculino: azul, sin perfumes de mujer ('+e.g+')',e.fondo===AZUL&&e.g==='Hombre,Unisex'&&e.marcado==='Masculino');ck(w+' solo queda el interruptor, y entra bien',!e.filtros&&e.ancho<=0&&e.alto>=44);
  await p.goto(U+'#originales');await abierta().catch(()=>{});await p.waitForSelector('.sec .prod');e=await est();ck(w+' masculino en Originales ('+e.g+')',e.g==='Hombre,Unisex'&&!e.filtros&&e.ancho<=0);
  await p.evaluate(()=>document.querySelector('[data-lupa]').click());await p.fill('#buscar','a');const h=[...new Set((await p.locator('#lupa-r .lu-p small').allTextContents()).map(x=>/Mujer|Hombre|Unisex/.exec(x)?.[0]))].sort().join();ck(w+' el buscador busca en todos ('+h+')',h==='Hombre,Mujer,Unisex');await p.evaluate(()=>document.querySelector('#lupa').close());
  await p.click('.modo [data-ir-modo=ella]');await p.waitForTimeout(700);await lado('Hombre');e=await est();ck(w+' femenino: rosa, sin perfumes de hombre ('+e.g+')',e.fondo===BLANCO&&e.g==='Mujer,Unisex'&&e.marcado==='Femenino'&&e.ancho<=0);
  await p.goto(U,{waitUntil:'commit'});await p.waitForSelector('#entrada',{state:'attached'});const e2=await entrada();await abierta();
  e=await est();ck(w+' se acuerda, y la colección es solo de mujer ('+e.g+')',e.fondo===BLANCO&&e.g==='Mujer,Unisex'&&!e.filtros);ck(w+' la entrada es azul de los dos lados',/10, 26, 56/.test(e1)&&e1===e2);
  await p.click('.modo [data-ir-modo=el]');await p.waitForTimeout(700);await lado('Mujer');e=await est();ck(w+' vuelve a masculino ('+e.g+')',e.fondo===AZUL&&e.g==='Hombre,Unisex');
  await c.close();
}));
ck('sin errores '+errs,!errs.length);await b.close();
