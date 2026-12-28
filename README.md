# Amora Fragancia Argentina

Tienda argentina de Amora Fragancia: página estática (sin compilar) con su propio panel, precios en pesos, cuentas, WhatsApp y pedidos.

- **Perfumes:** los de Paraguay (`publico/tienda` en Firebase) aparecen solos; acá solo se leen. Lo que se edita en este panel se guarda como diferencia (`cambios`) y los perfumes agregados acá, en `propios`, los dos dentro de `publico/argentina`: nunca se escribe en la tienda de Paraguay. Un dato sin tocar sigue actualizándose desde allá. Las fotos subidas acá llevan un id que empieza con `ar-`, y el panel solo puede borrar esas.
- **Precios:** salen solos de los de Paraguay (`js/cambio.js`): guaraníes / cotización de compra de Maxicambios + ganancia, terminados en 9.999 (en 999 los de menos de $ 30.000). La cotización se actualiza sola: `.github/workflows/cotizacion.yml` corre `herramientas/cotizacion.mjs` dos veces por día y guarda `cotizacion.json`; un salto de más del 20% se aplica recién si se repite otro día. El porcentaje, y la cotización si se prefiere a mano, se cambian en el panel (`js/cotizar.js`). El automático manda siempre: un precio a mano vale solo mientras en Paraguay falte o sea sospechoso. Un original de menos de Gs. 100.000 no se publica solo. Sin precio se ve "Consultar precio"; para esconderlo hay que sacarle "A la venta". Precios, packs, cuentas y envíos se guardan en `publico/argentina`; el costo de cada perfume, en `ar_privado/costos`, que solo lee el administrador.
- **Pedidos:** `ar_pedidos`, `ar_comprobantes` y `ar_seguimiento`, separados de los de Paraguay. Los administradores de Paraguay no los pueden leer.
- **Administrador:** está en `js/config.js` y en `firestore.rules` (`adminAR`). El que protege de verdad es el de las reglas.

## Reglas de Firebase
Las dos tiendas usan el mismo proyecto de Firebase, así que comparten un solo archivo `firestore.rules`. Es el mismo en los dos repositorios: si cambia en uno, hay que copiarlo en el otro y publicarlo a mano en la consola de Firebase.

## Pruebas (solo para desarrollo)
En `pruebas/`: `npm install`, después, desde la raíz y en terminales separadas:
- `python3 -m http.server 8123`
- `pruebas/node_modules/.bin/firebase emulators:start --project demo-amora --only auth,firestore` (necesita Java)
- `node pruebas/reglas.mjs` prueba las reglas; `node pruebas/compra.mjs demo` y `node pruebas/compra.mjs fb` hacen una compra completa.
- **Diseñadores** (`js/marcas.js`): cada perfume original va solo a su marca (campo Diseñador del panel de Paraguay, o su descripción). La lista `ORDEN` decide qué marcas van arriba. Las réplicas no llevan marca.
- **Fotos rápidas** (`js/taller.js`, `js/obrero.js`, `js/silueta.js`): el recorte se hace en segundo plano y queda guardado en el equipo; la ficha abre con la foto liviana y pasa sola a la de alta definición.
- **Volver** (`js/volver.js`): cada ficha abierta es un paso del historial y cada pantalla recuerda la tarjeta donde quedó la persona.
