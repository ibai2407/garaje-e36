# Garaje E36 · 2.2 Compact

Aplicación de mantenimiento en español para uso personal. El modelo inicial representa el E36 Compact de tres puertas de la foto. El plan de mantenimiento sigue tomando como referencia el 316i E36 de 1997 con motor M43B16. Tanto la geometría como los intervalos iniciales son orientativos. Contrasta los datos con el manual y la versión de tu vehículo.

## Abrir la aplicación

- **Prueba rápida**. Abre `dist/Garaje-E36.html` en un navegador moderno con JavaScript habilitado. Es un archivo autónomo. Algunos móviles abren un visor de documentos que no ejecuta JavaScript. En ese caso usa la versión web. Al abrir archivos locales, el comportamiento de almacenamiento y los permisos dependen del navegador y pueden cambiar al mover o renombrar el archivo.
- **Uso habitual**. Sirve la carpeta del proyecto desde un alojamiento HTTPS de confianza. También puedes iniciar `python3 -m http.server 3000 --bind 127.0.0.1` en la carpeta y abrir http://127.0.0.1:3000/ en el mismo ordenador. En Windows puedes sustituir `python3` por `py`. El `index.html` usa módulos y necesita HTTP o HTTPS.
- **Instalación móvil**. Abre el sitio HTTPS en Safari o Chrome y elige «Añadir a pantalla de inicio» o «Instalar aplicación». Tras completarse la primera carga, el modelo, las fuentes y las funciones locales quedan disponibles sin conexión. Cierra las pestañas antiguas para activar una actualización de la caché.

## Antes de cambiar de versión

1. En tu aplicación anterior abre **Ajustes → Exportar** y conserva el JSON original.
2. En la nueva app entra en **Ajustes → Copia de seguridad → Importar** si no ves tus datos. Distintos navegadores, dispositivos, archivos y dominios utilizan almacenes diferentes. Si mantienes el origen de la web anterior, se lee la misma clave `garaje-e36-v1`. La versión 2.2 conserva el esquema 3 de la 2.1. Si una copia antigua carece de tarifa, se asignan 55 €/h al leerla. Las versiones previas a la 2.0 pueden no entender este esquema.
3. Revisa el coche, el kilometraje, el historial y los pendientes. Si una pieza antigua ya tenía un nombre personalizado sin historial identificable, entra en **Plan → Editar → Vínculo con el modelo** para asociarla manualmente.
4. Si necesitas revertir una importación, utiliza **Deshacer importación** antes de recargar. Una importación reemplaza todo el garaje, incluidas las fotos. Exporta una copia de lo que ya hay en el dispositivo antes de importar.

## Averías y precios de reparación

Entra en **Averías** y busca por lo que notas, por ejemplo «pierde aceite», «se calienta en un atasco» o «ventanilla torcida». Puedes combinar sistema, dificultad y urgencia. Las 34 fichas se refieren al 316i Compact M43B16 de 1997, aunque elijas otro vehículo. Son causas posibles y no predicen la frecuencia de los fallos. Confirma la versión y los recambios por bastidor.

- Cada ficha explica cómo reconocer el problema, qué comprobar, cuándo parar y qué pasos y herramientas requiere la intervención. Consulta el manual de taller de tu variante para los procedimientos completos y los pares de apriete.
- **En casa** suma materiales y trabajos externos indicados. Quedan fuera tu tiempo y las herramientas. El filtro «En casa» incluye trabajos avanzados, así que revisa el nivel y las precauciones. En las 18 intervenciones **Solo taller**, la primera cifra cubre únicamente los materiales.
- **En taller** suma a los materiales la mano de obra de comprobación y reparación y, donde se indica, la alineación. Las horquillas presuponen una avería aislada. El precio real depende de la zona, el proveedor, el diagnóstico y el estado del coche. Los trabajos adicionales, los portes y pruebas especiales se valoran aparte.
- **Costes y tarifa** permite ajustar el precio por hora con IVA, de 1 a 300 €. Se conserva por coche y viaja en las copias JSON. El valor inicial de 55 €/h es un ejemplo para España. Las horas y los importes son estimaciones, sin precios en directo ni baremos oficiales. Los extremos del coste de mano de obra se redondean al euro hacia fuera. Por ejemplo, el manguito de admisión con abrazaderas se estima en 18–60 € y 0,4–0,9 horas. Con 55 €/h, el total del taller es 40–110 €.
- **Añadir a pendientes** guarda una tarea con prioridad y enlace a la ficha. **Registrar reparación** abre un borrador para introducir el coste real. Por defecto es un trabajo independiente. Selecciona una pieza del plan solo si el trabajo realizado justifica renovar ese intervalo. Cuando hay un componente asociado, **Ver en 3D** señala la pieza o el sistema relacionado en el esquema.
- El ZIP incluye la guía imprimible en `dist/Guia-averias-E36.pdf`. Utiliza la tarifa inicial de ejemplo. El índice de la página 2 enlaza a cada ficha. Los cambios de tarifa en la app solo se aplican a los cálculos de la app.

### Referencias y límites

El [despiece del 316i Compact europeo M43 de mayo de 1997 en RealOEM](https://www.realoem.com/bmw/es/partgrp?id=CG11-EUR-05-1997-E36-BMW-316i_16) sirve como referencia de componentes. La fecha exacta de fabricación y el equipamiento de la unidad fotografiada quedan por confirmar.

Como contraste de precios de recambio se consultó el catálogo español de AUTODOC para el 316i Compact 102 CV en [termostatos](https://www.autodoc.es/repuestos/termostato-10195/bmw/3er-reihe/3-compact-e36/3811-316-i), [bombas de agua](https://www.autodoc.es/repuestos/bomba-de-agua-10191/bmw/3er-reihe/3-compact-e36/3811-316-i), [radiadores](https://www.autodoc.es/repuestos/radiador-piezas-10203/bmw/3er-reihe/3-compact-e36/3811-316-i), [bobinas](https://www.autodoc.es/repuestos/bobina-de-encendido-10250/bmw/3er-reihe/3-compact-e36/3811-316-i), [bujías](https://www.autodoc.es/repuestos/bujia-de-encendido-10251/bmw/3er-reihe/3-compact-e36/3811-316-i) y [juntas de tapa](https://www.autodoc.es/repuestos/juntas-de-tapas-de-valvulas-10327/bmw/3er-reihe/3-compact-e36/3811-316-i). Las fichas incluyen consumibles según la intervención. Pide un presupuesto desglosado para tu coche antes de decidir.

## El Compact de la foto

La configuración inicial utiliza verde petróleo metalizado (aproximación visual #005057), llantas radiales plateadas de 15 radios, riñones negros, intermitentes ámbar y paragolpes con faldón de grafito. La vista web con WebGL 2 muestra la ventanilla delantera bajada en el lado de la foto y permite abrir las puertas y el capó. Se mantiene la altura de serie como punto de partida. La trasera, el interior y las medidas de las ruedas son aproximaciones. Se usa una placa ficticia E36 y el paquete no contiene la foto original.

Si ya tienes un coche con otro aspecto, entra en **Mi coche → Personalizar → Aplicar estilo de mi Compact → Guardar**. Esto cambia carrocería, pintura, llantas y altura sin tocar tus registros, el nombre, el motor o los kilómetros. Las copias anteriores con aspecto personalizado lo conservan al importar. Las antiguas sin esos campos usan el nuevo aspecto inicial.

## Personaliza el E36

- En **Mi coche → Personalizar** elige Berlina, Coupé, Compact, Touring o Cabrio, selecciona las llantas y ajusta la altura y la pintura.
- Para aproximar el tono de tu coche, abre **Tomar el color de una foto** y toca una zona sin reflejos ni sombras fuertes. Solo se conserva el color elegido. La iluminación de la foto influye en el resultado. La foto no reconstruye automáticamente la carrocería.
- Arrastra el coche para girar en dos ejes. Pellizca con dos dedos o usa la rueda del ratón para ampliar. El botón de giro activa la rotación. La flecha circular restaura la vista.
- **Abrir** despliega el capó y las puertas delanteras. **Por dentro** muestra el conjunto mecánico. **Más** en el visor permite elegir una capa o enfocar una pieza. Toca una pieza para abrir su ficha y registrar un cambio. En el modelo interior el color azul identifica la selección.
- **Ajustes → Modelo .glb** descarga el exterior según tu configuración. Las animaciones, el esquema mecánico y las fichas pertenecen al visor web. En dispositivos sin WebGL 2 se utiliza un modelo ligero de Canvas 2D con menos detalle y sin apertura de paneles.

## Guía de uso

- **Mis coches** se abre pulsando el nombre del vehículo o desde Más. Cada coche tiene su propio historial, plan, tareas, gastos, combustible, recambios, galería y conversación. Todos parten de un plan de E36 editable.
- **Kilometraje**. Pulsa el contador para registrar una lectura. Las estimaciones por kilometraje usan la distancia media entre lecturas de días distintos, incluidos trabajos y repostajes. Un dato a la baja puede reiniciar el tramo útil para la proyección.
- **Plan**. Busca por nombre o referencia OEM, filtra por estado y registra trabajos. Puedes introducir una referencia inicial sin factura. Si también hay registros vinculados, manda el trabajo más reciente. Al eliminar un registro se recalcula el plazo sin reducir el contador del coche. Los avisos de proximidad se activan al quedar 1000 km o 30 días. Los plazos por meses respetan los fines de mes.
- **Historial**. Adjunta fotografías de facturas. Para exportar el informe, pulsa **PDF** y elige «Guardar como PDF» en el diálogo de impresión del sistema.
- **Más → Gastos y Repostajes**. La gráfica suma trabajos y combustible. El consumo requiere dos llenados completos y cuenta los repostajes intermedios. El primer llenado sirve de referencia.
- **Calendario**. Exporta próximas fechas como `.ics` e impórtalas en tu calendario personal. Es una instantánea. Revisa los recordatorios del calendario y actualízalos al cambiar el plan. La app comprueba los avisos al abrirse y al cambiar los km, hasta una notificación diaria por coche. No necesita un servicio de envío en segundo plano.
- **Recambios**. Guarda referencias OEM, cantidades y costes. Las referencias las aporta el usuario. Comprueba la compatibilidad con el vehículo antes de hacer un pedido.
- **Galería**. Las fotos y miniaturas se guardan en IndexedDB. Se admiten hasta 12 fotos por lote y 25 MB por imagen. Se comprimen a JPEG con un lado máximo de 1920 píxeles. Conserva los originales aparte. Al eliminar un trabajo, sus fotos permanecen en la galería.

## Privacidad y servicios opcionales

El plan, los datos de uso y el historial de texto del chat están en el almacenamiento local del navegador. La limpieza de datos del sitio puede borrarlos. Las copias JSON incluyen los coches y las fotos, hasta 128 MB por archivo. No incluyen el chat ni credenciales. Trátalas como información privada. Si trabajas en dos pestañas y cambia el garaje, recarga antes de guardar en la otra.

**WebDAV**. Desde Ajustes puedes subir y restaurar una copia manualmente mediante un servidor privado HTTPS. Usa una URL de archivo y una contraseña de aplicación. Se necesitan permisos CORS para GET/PUT, Authorization, Content-Type, If-Match, If-None-Match y lectura de ETag. El servidor debe emitir un ETag fuerte y respetar las condiciones. La sincronización reemplaza el conjunto de datos y no combina cambios entre dispositivos. No se aplica cifrado adicional al JSON. Las credenciales no se guardan.

**Mecánico**. Para usar la IA se necesita internet y saldo de API de Anthropic, o el [servidor privado opcional](backend/README.md). La clave se mantiene en memoria, desaparece al recargar y se elimina cualquier clave local heredada. Elige qué contexto compartir. Se envían las fotos elegidas para el mensaje actual. El coste es una estimación a partir del uso de tokens y las tarifas configurables. Revisa los precios y modelos disponibles en tu cuenta. Oculta matrículas y datos personales antes de enviar documentos. El lector de facturas genera un borrador editable, y la orientación mecánica no sustituye una inspección profesional.

**OBD**. Puedes escribir los códigos a mano. La conexión de solo lectura necesita un navegador con Web Bluetooth, un adaptador ELM327 BLE con servicio FFF0 y características FFF1/FFF2 y una centralita compatible. Solo cubre respuestas simples de modo 03. Algunos E36 requieren diagnosis específica de BMW. No manipules el teléfono al conducir.

## Proyecto

- `js/app.js` coordina las vistas, las acciones y la escritura de borradores.
- `js/maintenance.js` y `js/storage.js` contienen los cálculos, las validaciones y la migración.
- `js/fault-guide.js` calcula precios y filtra las fichas de `js/faults-*.js`. La interfaz está en `js/faults.js`.
- `js/model.js`, `js/parts.js`, `js/viewer.js`, `js/studio.js` y `js/lite.js` forman el visor.
- `js/forms.js`, `js/views.js`, `js/paint.js` y `js/ui.js` contienen la interfaz.
- `js/extras.js`, `js/media.js` y `js/chat.js` aíslan las herramientas, la galería y el asistente.
- `vendor/` incluye Three.js, los controles de cámara, el exportador GLB y las licencias. Los iconos son de Lucide y las fuentes son Inter y Barlow Condensed.
- `backend/` es opcional. No requiere configuración para usar el garaje local.

### Desarrollo y pruebas

Con Node.js 22 o superior, npm y Python 3, desde la raíz del proyecto:

```sh
npm ci
npm test
npm run build
npm start
```

El proyecto ya incluye los recursos para servirlo como web estática. Regenera el archivo autónomo y la caché con `npm run build` al modificar el código. Si solo quieres regenerar la caché, usa `node scripts/sw.mjs`. Ejecuta las pruebas de navegador en otra terminal con Playwright para Python y Chromium instalados.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
python3 tests/browser.py http://127.0.0.1:3000/dist/Garaje-E36.html
python3 tests/browser-faults.py
python3 tests/browser-faults.py http://127.0.0.1:3000/
```

Las pruebas de integración usan un perfil temporal vacío. La comprobación de GitHub Actions ejecuta las pruebas de Node, reconstruye el HTML y verifica la caché. No publica la aplicación ni necesita claves de acceso.

Para regenerar el PDF de las averías desde las fichas de la app, instala también PyMuPDF y ejecuta el generador con el archivo de portada `ejemplos/Vista-E36-Compact.png` en su carpeta original.

```sh
python3 -m pip install pymupdf
python3 scripts/guia.py
```
