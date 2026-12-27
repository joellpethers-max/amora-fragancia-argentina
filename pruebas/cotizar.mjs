// Pasar los precios de Paraguay a pesos: cuenta, vista previa, precios dudosos y lo que queda guardado. Uso: node cotizar.mjs [puerto]
import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire(import.meta.url)('playwright');fs.mkdirSync('shots',{recursive:true});
const pu=process.argv[2]||'8123',ck=(n,c)=>{console.log(c?'ok   ':'FALLA',n);if(!c)process.exitCode=1},b=await chromium.launch(),c=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:800}}),p=await c.newPage(),errs=[];p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\./,r=>r.abort());await p.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const CONFIG={firebase:null,admins:[]}'}));
await p.route('**/js/ejemplo.js',async r=>{const t=await(await r.fetch()).text();r.fulfill({contentType:'text/javascript',body:t.replace('Object.assign(t.ajustes',"const o=t.productos;o[0].precio=250000;o[1].precio=25555;o[2].precio=0;o[3].precio=200000;o[3].precioAntes=250000;o[4].disponible=false;Object.assign(t.ajustes")})});
const num=s=>s.replace(/\D/g,''),ls=k=>p.evaluate(k=>JSON.parse(localStorage['amoraAR.'+k]||'{}'),k),ir=async()=>{await p.goto(`http://localhost:${pu}/`);await p.waitForSelector('.colec');await p.evaluate(()=>document.querySelector('#btn-admin').click());await p.click('[data-tab=productos]');await p.click('[data-cotizar]');await p.waitForSelector('.cotiza')};
const fila=id=>p.locator(`.cotiza label:has(input[value=${id}])`),sale=async id=>num(await fila(id).locator('output').textContent());
await ir();ck('arranca con 3 y 10%',await p.inputValue('#z-gs')==='3'&&await p.inputValue('#z-pct')==='10');
ck('250.000 Gs. son $ 91.700',await sale('originales0')==='91700');ck('sin precio o pausado no entra',!(await fila('originales2').count())&&!(await fila('originales4').count())&&/1 perfume que no tiene/.test(await p.textContent('dialog[open]')));
ck('precio dudoso queda destildado',!(await fila('originales1').locator('input').isChecked())&&/revisá/.test(await fila('originales1').textContent()));
for(const w of[320,390,1280]){await p.setViewportSize({width:w,height:800});ck(w+' entra',await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollWidth<=d.clientWidth+1}));await p.waitForTimeout(300);await p.screenshot({path:`shots/cz${w}.png`})}await p.setViewportSize({width:390,height:800});
for(const m of['','0','abc','300','3.0.0']){await p.fill('#z-gs',m);ck('rechaza "'+m+'"',await p.isDisabled('[data-ok]'))}
await p.fill('#z-gs','3,20');ck('acepta coma',await sale('originales0')==='86000');await p.fill('#z-gs','3.00');
const a=await ls('tienda');await p.click('[data-ok]');await p.waitForSelector('dialog[open]',{state:'detached'});const z=(await ls('tienda')).precios,co=await ls('costos');
ck('guarda precio y costo',z.originales0.precio===91700&&co.originales0===83333&&co._gs===3&&co._pct===10);ck('la oferta de Paraguay tambien pasa',z.originales3.precio===73400&&z.originales3.antes===91700);
ck('no toca el dudoso ni el que no tiene precio',!co.originales1&&!co.originales2&&!!a);ck('el panel muestra la ganancia',/Ganás/.test(await p.locator('#regs .reg',{hasText:'Mora Silvestre'}).textContent()));
await p.click('[data-salir]').catch(()=>{});await p.goto(`http://localhost:${pu}/`);await p.waitForSelector('.colec');ck('se ve en la tienda',num(await p.locator('.colec .prod',{hasText:'Mora Silvestre'}).first().locator('.precio').textContent())==='91700');
ck('sin errores '+errs.join(' | '),!errs.length);await b.close();
