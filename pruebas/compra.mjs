// Compra completa en la tienda argentina, con los perfumes que llegan de la de Paraguay. Uso: node compra.mjs demo|fb
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const fb=process.argv[2]==='fb',U='http://localhost:8123/',b=await chromium.launch(),errs=[];const ck=(n,c)=>{console.log(c?'ok   ':'FALLA',n);if(!c)process.exitCode=1};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
// la tienda de Paraguay, escrita directo en el emulador
const val=v=>typeof v==='number'?{integerValue:v}:typeof v==='boolean'?{booleanValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(val)}}:v&&typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}}:{stringValue:v};
const D='http://127.0.0.1:8080/v1/projects/demo-amora/databases/(default)/documents/',H={Authorization:'Bearer owner','Content-Type':'application/json'};
const per=(id,nombre,mas={})=>({id,nombre,seccion:'originales',genero:'Mujer',ml:100,precio:777000,descripcion:'',foto:'',disponible:true,...mas});
const paraguay=async ps=>{const r=await fetch(D+'publico/tienda',{method:'PATCH',headers:H,body:JSON.stringify(val({productos:ps,packs:[],ajustes:{whatsapp:'595976461032',cuentas:[{banco:'Banco PY',numero:'999-PY'}]}}).mapValue)});if(!r.ok)throw new Error(await r.text())};
const leerPY=async()=>(await fetch(D+'publico/tienda',{headers:H})).text();
if(fb){for(const c of['publico','ar_pedidos','ar_privado'])await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-amora/databases/(default)/documents/'+c,{method:'DELETE'});await paraguay([per('z1','Zeta uno'),per('z2','Zeta dos'),per('z3','Zeta pausado',{disponible:false})]);}
const ctx=async correo=>{const c=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:800},geolocation:{latitude:-26.185,longitude:-58.175},permissions:['geolocation']});await c.route(/openstreetmap|fonts\./,r=>r.abort());await c.route('https://wa.me/**',r=>r.fulfill({status:204}));if(correo)await c.addInitScript(x=>{window.correoPrueba=x},correo);
 await c.route('**/js/config.js',r=>r.fulfill({contentType:'text/javascript',body:`export const CONFIG={firebase:${fb?"{apiKey:'x',projectId:'demo-amora',appId:'a',authDomain:'x'},emulador:true":'null'},admins:['joellpethers@gmail.com']}`}));c.on('page',p=>{p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()===404&&r.url().startsWith(U))errs.push('404 '+r.url())})});return c};
const A=await ctx(),p=await A.newPage(),aviso=x=>p.waitForFunction(x=>document.querySelector('#aviso').textContent===x,x),n1=fb?'Zeta uno':'Mora Silvestre',n2=fb?'Zeta dos':'Azahar de Itá';
const fila=n=>p.locator('#regs .reg',{hasText:n});
await p.goto(U);await p.waitForSelector(fb?'#bajada:not(:empty)':'.colec');
if(fb){ck('sin precio nadie lo ve',await p.locator('.prod').count()===0&&/Muy pronto/.test(await p.textContent('#bajada')));ck('no se filtra el precio de Paraguay',!/777/.test(await p.evaluate(()=>document.body.innerText)));}
await p.click('#btn-admin');await p.waitForSelector('#panel:not([hidden]) .tabs');ck('panel propio',/Panel de Argentina/.test(await p.textContent('#panel')));
if(fb){const q=await(await ctx('angelesramirez09.fleitas@gmail.com')).newPage();await q.goto(U);await q.waitForSelector('#bajada:not(:empty)');await q.click('#btn-admin');await q.waitForFunction(()=>/no tiene acceso/.test(document.body.textContent));ck('la administradora de Paraguay no entra',await q.isHidden('#panel'));}
await p.click('[data-tab=productos]');await fila(n1).waitFor();ck('no se cargan perfumes desde aca',await p.locator('[data-nuevo],#varias,[data-editar]').count()===0);
if(fb){ck('avisa los que esperan precio',/2 perfumes esperan tu precio/.test(await p.textContent('#avisos')));ck('pausado en Paraguay',/pausado en la tienda de Paraguay/.test(await fila('Zeta pausado').textContent())&&await fila('Zeta pausado').locator('[data-disp]').isDisabled());}
// costo + ganancia = precio
await fila(n1).locator('[data-calc]').click();await p.fill('#g-cos','40.000');await p.fill('#g-gan','15.050');ck('ganancia en pesos',await p.inputValue('#g-pre')==='55100');
await p.click('[data-en="%"]');await p.fill('#g-gan','50');ck('ganancia en porcentaje',await p.inputValue('#g-pre')==='60000'&&/Ganás \$ 20\.000 por cada uno, un 50%/.test(await p.textContent('#g-res')));
await p.fill('#g-pre','30.000');ck('avisa si pierde',/Perdés \$ 10\.000/.test(await p.textContent('#g-res')));await p.fill('#g-pre','60.000');await p.click('dialog[open] [type=submit]');await p.waitForSelector('dialog[open]',{state:'detached'});await p.waitForTimeout(500);
await p.click('[data-tab=packs]');await p.click('[data-tab=productos]');ck('muestra la ganancia en la lista',/Ganás \$ 20\.000/.test(await fila(n1).textContent()));
await fila(n2).locator('[data-precio]').fill('25.500');await p.keyboard.press('Tab');await aviso('Guardado');
await p.click('[data-tab=ajustes]');ck('whatsapp argentino',await p.inputValue('#a-wa')==='5493704034731');await p.fill('#a-env','8000');await p.fill('#a-tra','Correo Uno');await p.locator('[data-c=numero]').first().fill('0000003100012345678901');await p.locator('[data-c=alias]').first().fill('mi.alias');await p.click('#f-aj [type=submit]');await p.waitForTimeout(700);
const C=fb?await ctx():A,c=await C.newPage();await c.goto(U);await c.waitForSelector('.colec');const precio=async n=>(await c.locator('#coleccion .prod',{hasText:n}).locator('.precio').textContent()).trim();
ck('precio puesto',await precio(n1)==='$ 60.000');ck('precio de la lista',await precio(n2)==='$ 25.500');if(fb)ck('el pausado no sale',await c.locator('.prod',{hasText:'Zeta pausado'}).count()===0);
const txt=await c.evaluate(()=>document.body.innerText);ck('todo argentino',!/Gs\.|guaran|Paraguay|999-PY|0976|595976/i.test(txt+await c.content()));ck('mapa desde Formosa',/desde Formosa/.test(await c.getAttribute('.viaja svg','aria-label')));ck('sin desborde',await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
if(fb)ck('el costo no se ve',(await fetch(D+'ar_privado/costos')).status===403);
await c.locator('#coleccion .prod',{hasText:n1}).locator('.suma').click();await c.click('#btn-carrito');await c.click('#ir-pago');
await c.fill('#p-nombre','Eva');await c.fill('#p-apellido','Prueba');await c.fill('#p-tel','0981555111');await c.click('#f-pago [type=submit]');ck('rechaza celular incompleto',/código de área/.test(await c.textContent('#f-pago .error')));
await c.fill('#p-tel','0370 15 412-3456');await c.click('#mi-ubi');await c.waitForSelector('.pin');await c.selectOption('#p-dep','Formosa');await c.fill('#p-ciu','Clorinda');ck('cbu a la vista',/CBU o CVU: 0000003100012345678901/.test(await c.textContent('.cuenta')));ck('total con envio',await c.textContent('#p-total')==='$ 68.000');
await c.setInputFiles('#p-comp',{name:'c.png',mimeType:'image/png',buffer:png});await c.waitForSelector('#p-prev:not([hidden])');await c.click('#f-pago [type=submit]');await c.waitForFunction(()=>/Falta un paso/.test(document.querySelector('dialog[open] h2')?.textContent));
const href=await c.getAttribute('dialog[open] a.btn','href'),h=decodeURIComponent(href);ck('mensaje al whatsapp argentino',/wa\.me\/5493704034731/.test(href)&&/Total transferido: \$ 68\.000/.test(h)&&/\+5493704123456/.test(h)&&!/Gs\.|Paraguay/.test(h)&&(!fb||/8123\/#pedido-/.test(h)));
const cod=(await c.textContent('.tu-codigo b')).trim();if(!fb){await p.reload();await p.waitForSelector('.colec');await p.click('#btn-admin');}await p.click('[data-tab=pedidos]');const ped=p.locator('.ped',{hasText:cod});await ped.waitFor();
ck('panel: pedido en pesos y sin alerta',/\$ 68\.000/.test(await ped.locator('.top .precio').textContent())&&await ped.locator('.alerta').count()===0);
await ped.locator('[data-comp]').click();await p.waitForSelector('dialog[open] img');ck('comprobante',true);await p.keyboard.press('Escape');
await ped.locator('[data-estado]').selectOption('enviado');await p.waitForFunction(()=>/Estado actualizado/.test(document.querySelector('#aviso').textContent));
await c.goto(U+'#seguimiento-'+cod);await c.reload();await c.waitForFunction(()=>/Enviado|En camino/i.test(document.body.innerText));ck('el cliente sigue su pedido',true);
if(fb){const an=x=>fetch(D+x).then(r=>r.status);ck('pedidos cerrados al publico',await an('ar_pedidos')===403);
 const antes=await leerPY();ck('la tienda de Paraguay queda igual',/777000/.test(antes)&&/999-PY/.test(antes)&&!/60000/.test(antes));
 await paraguay([per('z4','Zeta nuevo'),per('z1','Zeta uno renombrado'),per('z2','Zeta dos')]);await p.click('[data-tab=productos]');await fila('Zeta nuevo').waitFor();ck('perfume nuevo aparece solo y espera precio',/falta el precio/.test(await fila('Zeta nuevo').textContent()));
 await c.goto(U);await c.waitForSelector('.colec');ck('el nuevo no se vende sin precio',await c.locator('.prod',{hasText:'Zeta nuevo'}).count()===0);ck('conserva el precio si cambia el nombre',await precio('Zeta uno renombrado')==='$ 60.000');
 await fila('Zeta nuevo').locator('[data-precio]').fill('99.900');await p.keyboard.press('Tab');await c.waitForFunction(()=>/Zeta nuevo/.test(document.querySelector('#coleccion').textContent));ck('con precio sale en el momento',await precio('Zeta nuevo')==='$ 99.900');
 await p.waitForTimeout(400);await fila('Zeta dos').locator('[data-precio]').fill('');await p.keyboard.press('Tab');await c.waitForFunction(()=>!/Zeta dos/.test(document.querySelector('#coleccion').textContent));ck('sin precio deja de verse',true);
 await p.click('[data-tab=pedidos]');await ped.locator('[data-qped]').click();await p.locator('dialog[open] .btn',{hasText:'Borrar'}).click();await p.waitForFunction(()=>document.querySelector('#aviso').textContent==='Pedido borrado');ck('borra el pedido',true);}
ck('sin errores '+errs.join('|'),!errs.length);await b.close();
