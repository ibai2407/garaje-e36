// Circuito de refrigeración. Referencias de despiece M43 para CG11 europeo,
// diagramas RealOEM 11_6052, 11_6057, 11_6084, 11_6016 y transmisión auxiliar.
export const coolingFaults = [
  {
    id: 'termostato-abierto',
    group: 'cooling',
    title: 'Termostato bloqueado en posición abierta',
    symptom:
      'El motor tarda mucho en calentarse, la aguja baja en carretera y la calefacción apenas da calor.',
    terms: 'frio temperatura azul no calienta aire frio anticongelante refrigerante radiador agua',
    risk: 'soon',
    level: 'advanced',
    cause:
      'Si el termostato no cierra, el refrigerante circula por el radiador antes de tiempo. Una lectura incorrecta del sensor o aire en el circuito pueden confundirte.',
    checks: [
      'Con el motor completamente frío, comprueba el nivel y busca restos de refrigerante. Si falta líquido, resuelve primero la fuga.',
      'Recuerda si la aguja bajaba al circular por carretera. Pide contrastar la temperatura real con la lectura del cuadro antes de comprar piezas.',
    ],
    steps: [
      'Confirma por bastidor la carcasa, el termostato y la junta del M43. Prepara el procedimiento de purga y los pares de apriete de tu versión.',
      'Con el motor apagado y totalmente frío, aísla el ventilador según el manual y recoge el refrigerante en una bandeja.',
      'Suelta los manguitos de la carcasa sin forzar las bocas. Retira el conjunto, limpia el asiento sin rayarlo y monta el nuevo con su junta al par indicado.',
      'Reconecta todo, rellena con refrigerante compatible y purga según el procedimiento BMW. Recicla el líquido usado. Verifica estanqueidad y nivel de nuevo en frío.',
    ],
    warning:
      'Si la aguja sube por encima de lo normal o sale vapor, detente, apaga el motor y pide asistencia. Nunca abras el vaso en caliente. Si desconoces la purga, encárgala al taller.',
    materials:
      'Carcasa con termostato, junta y refrigerante compatible. No incluye sensor ni manguitos.',
    tools: 'Vasos, dinamométrica, alicates de abrazaderas, bandeja, guantes y gafas.',
    parts: [40, 115],
    hours: [1, 1.8],
    partId: 'pump',
  },
  {
    id: 'bomba-agua',
    group: 'cooling',
    title: 'Fuga en la bomba de agua',
    symptom:
      'Aparecen gotas de refrigerante bajo la polea, se oye un zumbido delante o se calienta el motor.',
    terms:
      'pierde agua sobrecalentamiento fuga charco anticongelante temperatura alta ruido rodamiento aguja sube vapor pérdida gotea',
    risk: 'stop',
    level: 'shop',
    cause:
      'El retén de la bomba mecánica del M43 puede perder líquido. Si falla el rodamiento o el impulsor, se puede interrumpir la circulación del refrigerante.',
    checks: [
      'Con el motor frío y la llave fuera, busca un rastro seco en la parte delantera del bloque. No introduzcas las manos entre las aspas y la correa.',
      'Una fuga del termostato también puede caer sobre la bomba. Pide una prueba de presión en frío y que revisen la polea.',
    ],
    steps: [
      'El taller verifica el origen de la fuga y el estado de la correa y el tensor.',
      'Vacía el circuito y retira los elementos de acceso, la polea y la bomba. Comprueba que no queden fragmentos del impulsor.',
      'Limpia el alojamiento, monta la bomba con un anillo nuevo y comprueba la alineación de la correa.',
      'Rellena y purga el sistema. Verifica presión, temperatura y nivel tras enfriarse.',
    ],
    warning:
      'Con pérdida activa, ruido de polea o temperatura alta, detente en un lugar seguro y apaga el motor. Pide una grúa. No abras el tapón en caliente.',
    materials:
      'Bomba mecánica, anillo de estanqueidad y refrigerante. Correa, tensor y daños por calentón se valorarían aparte.',
    tools: 'Útiles de polea y ventilador, dinamométrica, equipo de presión y purga.',
    parts: [50, 125],
    hours: [1.5, 2.7],
    partId: 'pump',
  },
  {
    id: 'racor-culata',
    group: 'cooling',
    title: 'Fuga en el racor trasero de la culata',
    symptom:
      'Baja el nivel de refrigerante y hay un reguero por la parte de atrás del motor, cerca de la caja de cambios.',
    terms:
      'M43 brida salida agua codo plastico anticongelante pierde olor dulce fuga calefaccion charco cortafuegos pérdida fuga gotea manguito',
    risk: 'soon',
    level: 'shop',
    cause:
      'En el M43 el racor de plástico de la culata y su junta envejecen con el calor. Una fuga en los manguitos de calefacción deja marcas en la misma zona.',
    checks: [
      'Con el motor frío, ilumina la zona entre la culata y el cortafuegos desde arriba. Busca depósitos secos y comprueba el nivel.',
      'Pide una prueba de presión en frío para diferenciar el racor de los manguitos y de otras fugas más altas.',
    ],
    steps: [
      'El taller deja enfriar y vacía el circuito hasta poder soltar el manguito del racor.',
      'Retira la brida y la junta, recupera los posibles fragmentos del plástico y limpia el asiento de la culata.',
      'Monta el racor nuevo con su junta, comprueba la boca del manguito y su abrazadera y restablece las conexiones.',
      'Rellena, purga, prueba la estanqueidad y vuelve a comprobar la zona después de enfriar.',
    ],
    warning:
      'Si el nivel está bajo, hay goteo activo o la temperatura sube, no sigas circulando. Espera a que se enfríe por completo antes de revisar el nivel.',
    materials:
      'Racor trasero, junta, abrazadera y refrigerante. El cálculo supone que el manguito está sano.',
    tools: 'Espejo de inspección, vasos cortos, dinamométrica y comprobador de presión.',
    parts: [30, 85],
    hours: [1.2, 2.6],
    partId: 'coolant',
  },
  {
    id: 'cuello-radiador',
    group: 'cooling',
    title: 'Cuello del radiador agrietado',
    symptom:
      'Se escapa anticongelante por la unión del manguito superior y aparecen vapor o un charco delante.',
    terms:
      'fuga radiador agua plastico fisura pierde refrigerante calienta temperatura alta aguja sube pérdida gotea',
    risk: 'stop',
    level: 'shop',
    cause:
      'El plástico del depósito lateral del radiador puede agrietarse al envejecer. Un manguito cortado junto a la abrazadera produce una fuga muy parecida.',
    checks: [
      'Una vez frío y sin presión, mira si el rastro nace en el plástico rígido o en la goma. No muevas la boca para intentar reproducir la fuga.',
      'Pide comprobar también el depósito de expansión, el tapón y el purgador con una prueba de presión en frío.',
    ],
    steps: [
      'El taller confirma si la boca forma parte del radiador y coteja la referencia con el cambio y el equipamiento de climatización.',
      'Recoge el refrigerante, desconecta las tomas y extrae el radiador sin abrir el circuito del aire acondicionado.',
      'Instala el radiador, comprueba soportes y manguitos y sustituye los sellos necesarios.',
      'Llena y purga, verifica la presión y comprueba que la temperatura se mantiene estable.',
    ],
    warning:
      'Ante vapor o pérdida de refrigerante, apaga el motor en un lugar seguro y pide grúa. No abras en caliente ni intentes sellar el cuello con adhesivo.',
    materials:
      'Radiador de recambio, sellos y refrigerante. Sin depósito adicional, manguitos ni daños de culata.',
    tools: 'Equipo de presión y purga, herramientas de desmontaje y bandeja de recogida.',
    parts: [95, 275],
    hours: [1.5, 3],
    partId: 'coolant',
  },
  {
    id: 'viscoso-ventilador',
    group: 'cooling',
    title: 'Acoplamiento viscoso del ventilador',
    symptom: 'La aguja de temperatura sube en un atasco o al ralentí y vuelve a bajar en carretera.',
    terms:
      'se calienta parado ciudad trafico semaforo sobrecalentamiento ventilador radiador electroventilador embrague viscoso motor temperatura alta recalienta caliente refrigerante baja velocidad parado',
    risk: 'stop',
    level: 'shop',
    cause:
      'Si tu unidad monta ventilador mecánico, un acoplamiento gastado puede mover poco aire en caliente. También hay que descartar un fallo del ventilador eléctrico, suciedad en el radiador o una purga deficiente.',
    checks: [
      'Con el motor frío, comprueba el nivel y mira desde fuera si hay suciedad en el frontal o palas rotas.',
      'Confirma qué ventiladores monta tu unidad. Indica al taller si el problema aparecía con el aire acondicionado o solo a baja velocidad.',
    ],
    steps: [
      'El taller comprueba el flujo de aire, la temperatura real y la respuesta del acoplamiento con el equipo apropiado.',
      'Una vez aislado el sistema y frío el motor, desmonta la cubierta y el conjunto con el útil de sujeción.',
      'Sustituye el viscoso y revisa las aspas, el soporte y la holgura de la bomba.',
      'Verifica que nada roce y comprueba el comportamiento térmico del motor y del ventilador auxiliar si lo lleva.',
    ],
    warning:
      'Si sube la aguja, detente, apaga el motor y pide asistencia. No provoques un calentón para hacer pruebas ni intentes frenar el ventilador. El eléctrico puede arrancar sin aviso.',
    materials:
      'Acoplamiento viscoso para ventilador mecánico. Las aspas, la bomba y el electroventilador quedan fuera.',
    tools: 'Útil de contrasujeción, llave de ventilador y medición de temperatura y velocidad.',
    parts: [55, 155],
    hours: [0.8, 1.6],
    partId: 'coolant',
  },
  {
    id: 'tapon-expansion',
    group: 'cooling',
    title: 'Tapón del vaso de expansión deteriorado',
    symptom:
      'Aparece una costra seca junto al tapón del refrigerante o un ligero olor dulce al aparcar.',
    terms: 'vaso expansion rezuma tapon agua pierde anticongelante nivel bajo fuga radiador pérdida',
    risk: 'soon',
    level: 'easy',
    cause:
      'La junta o la válvula del tapón pueden dejar de mantener la presión correcta. Un depósito fisurado, exceso de líquido o sobrepresión por otra avería dejan rastros similares.',
    checks: [
      'Espera a que el motor se enfríe completamente. Mira la marca de nivel en frío y comprueba si el rastro empieza en el tapón o más abajo.',
      'Si hay duda, pide que comprueben el tapón y la presión del circuito antes de cambiar nada.',
    ],
    steps: [
      'Con el motor totalmente frío y sin presión, retira el tapón. Si percibes presión residual, detente y acude al taller.',
      'Inspecciona la boca y la rosca. Si están sanas, limpia el asiento con un paño que no deje fibras.',
      'Monta un tapón nuevo con la referencia y presión especificadas para tu versión. Ciérralo a mano como indica el manual.',
      'Con el nivel correcto y sin fuga activa, comprueba en frío tras el siguiente uso que la zona sigue seca.',
    ],
    warning:
      'Nunca abras el circuito en caliente. Si sigue expulsando líquido, falta refrigerante o sube la aguja, no circules. Pide diagnóstico antes de volver a arrancar.',
    materials:
      'Un tapón de la presión especificada. El cálculo presupone nivel correcto y depósito en buen estado.',
    tools: 'Guantes, gafas, linterna y paño. La prueba de presión requiere equipo de taller.',
    parts: [8, 25],
    hours: [0.3, 0.6],
    partId: 'coolant',
  },
];
