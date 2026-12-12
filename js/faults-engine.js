// Despiece de referencia del M43, 316i Compact europeo de mayo de 1997.
// https://www.realoem.com/bmw/enUS/partgrp?id=CG11-EUR-05-1997-E36-BMW-316i_16
// Los rangos de precio y tiempo son estimaciones, no tarifas del catálogo.
export const engineFaults = [
  {
    id: 'manguito-admision',
    group: 'motor',
    title: 'Manguito de admisión agrietado',
    symptom: 'El ralentí sube y baja, se oye un silbido al acelerar o el motor da tirones al salir.',
    terms:
      'fuelle codo tubo caudalímetro aire falso fuga vacío mezcla pobre ralentí irregular inestable acelera solo rpm oscilan',
    risk: 'soon',
    level: 'easy',
    cause:
      'El fuelle entre el medidor de aire y la mariposa se abre por los pliegues. Entra aire que la centralita no ha medido. Un tubo de ventilación del cárter roto produce síntomas parecidos.',
    checks: [
      'Con el motor frío y apagado, ilumina la cara inferior del fuelle. Flexiona un poco los pliegues para ver si se abren grietas.',
      'Comprueba que ambos extremos asienten bien y que las derivaciones no estén sueltas. Si no ves la fuga, pide una prueba de humo en la admisión.',
    ],
    steps: [
      'Quita la llave. Compara los diámetros y las tomas del recambio con los del fuelle viejo. Haz una foto de las conexiones.',
      'Afloja las abrazaderas y retira los tubos auxiliares sin forzar las boquillas de plástico.',
      'Limpia los asientos, coloca el fuelle nuevo sin retorcerlo y vuelve a conectar los tubos. Aprieta las abrazaderas detrás de cada reborde.',
      'Retira las herramientas, arranca al aire libre y comprueba desde el puesto de conducción que el ralentí se mantiene estable.',
    ],
    warning:
      'Evita buscar fugas con aerosoles inflamables. Si el motor se cala al detenerte, no sigas circulando.',
    materials: 'Fuelle de admisión y abrazaderas. Los tubos auxiliares se presupuestan aparte.',
    tools: 'Linterna, destornillador o vaso para abrazaderas y alicates para las pinzas de muelle.',
    parts: [18, 60],
    hours: [0.4, 0.9],
    partId: null,
  },
  {
    id: 'valvula-ralenti',
    group: 'motor',
    title: 'Válvula de ralentí sucia',
    symptom:
      'Las revoluciones caen en picado al pisar el embrague o tardan en estabilizarse al soltar el acelerador.',
    terms:
      'actuador estabilizador ICV regula aire se cala rpm inestable bajan suben inestables revoluciones calarse frenar',
    risk: 'soon',
    level: 'medium',
    cause:
      'Los depósitos de aceite frenan el paso de aire por la válvula que mantiene el motor en marcha con el acelerador suelto. Una toma de aire o un fallo eléctrico también alteran el ralentí.',
    checks: [
      'Observa si el fallo aparece sobre todo al soltar el acelerador. Si también falla con carga, revisa antes el encendido.',
      'Inspecciona el fuelle y los tubos de admisión. Si hay dudas, pide una prueba de estanqueidad y una prueba de activación de la válvula con diagnosis compatible con el E36.',
    ],
    steps: [
      'Con la llave fuera y el motor frío, despeja el acceso a la válvula junto a la mariposa. Fotografía el recorrido de los tubos.',
      'Libera el conector por su pestaña y desmonta los tubos y la fijación. Tapa las entradas abiertas para evitar que caiga suciedad.',
      'Limpia el conducto de aire con un producto apto para válvulas de ralentí. Mantén seca la parte eléctrica y deja evaporar el producto sin forzar el mecanismo.',
      'Retira las protecciones, monta el cierre nuevo que corresponda y conecta todo. Comprueba el ralentí en frío y en caliente al aire libre.',
    ],
    warning:
      'Si se cala al maniobrar, deja el coche parado. Si la válvula no responde a la prueba eléctrica, la limpieza no resolverá el fallo.',
    materials: 'Limpiador y elementos de sellado de la válvula. Se reutiliza el actuador.',
    tools: 'Juego de vasos y puntas, alicates para abrazaderas, gafas, guantes y paños sin pelusa.',
    parts: [10, 32],
    hours: [0.8, 1.6],
    partId: null,
  },
  {
    id: 'ventilacion-carter',
    group: 'motor',
    title: 'Fuga en la ventilación del cárter',
    symptom:
      'Se oye un silbido agudo al ralentí, aumenta el consumo de aceite o aparece aceite alrededor del tubo de ventilación.',
    terms:
      'respiradero gases motor membrana depresión CCV PCV válvula reguladora humo azul gasta aceite',
    risk: 'soon',
    level: 'medium',
    cause:
      'La membrana que regula la presión del cárter puede romperse y el tubo de vapores puede cuartearse. Si el motor quema aceite, también conviene descartar desgaste interno.',
    checks: [
      'Con el motor frío, sigue el tubo de la tapa de balancines hacia la admisión. Busca grietas en los codos, goma reblandecida y uniones húmedas.',
      'Si el tubo parece sano, pide que midan la presión del cárter con un manómetro antes de cambiar la válvula. Una película fina de aceite en el tubo es habitual.',
    ],
    steps: [
      'Con el motor frío y la llave fuera, identifica la válvula de ventilación en la admisión y comprueba que la válvula, el tubo y la junta coinciden con los del coche.',
      'Suelta las abrazaderas y retira el tubo sin hacer palanca sobre las bocas. Desmonta la válvula y protege la abertura.',
      'Limpia el asiento, retira la protección y monta la válvula con junta nueva. Coloca el tubo sin curvas que lo estrangulen y fija las abrazaderas.',
      'Comprueba que ya no silba y controla el nivel de aceite durante los días siguientes, siempre en las mismas condiciones.',
    ],
    warning:
      'Si aparece humo azul abundante o baja rápido el nivel de aceite, apaga el motor y pide asistencia.',
    materials: 'Válvula de ventilación del cárter, junta, tubo de vapores y abrazaderas.',
    tools:
      'Linterna, vasos, puntas y alicates de abrazaderas. Para confirmar un fallo interno se necesita un manómetro de baja presión.',
    parts: [35, 105],
    hours: [0.8, 1.8],
    partId: null,
  },
  {
    id: 'junta-balancines',
    group: 'motor',
    title: 'Fuga por la junta de la tapa de balancines',
    symptom: 'El borde superior del motor está húmedo de aceite y puede oler a quemado al parar.',
    terms:
      'junta tapa válvulas rezume aceite culata olor colector escape humo olor quemado pierde pérdida gotea manchas',
    risk: 'soon',
    level: 'medium',
    cause:
      'La junta de goma se endurece con el calor. Antes de desmontar, comprueba si el aceite viene del tapón de llenado o si hay demasiada presión en el cárter.',
    checks: [
      'Con el motor frío y en llano, comprueba el nivel de aceite con la varilla. Limpia el borde de la tapa y la zona del tapón.',
      'Si solo hay un rezume leve y el nivel es correcto, revisa la zona en frío tras el siguiente uso. Localiza el punto más alto donde reaparece aceite.',
    ],
    steps: [
      'Con la llave fuera y el motor frío, limpia el entorno y marca los cables y tubos que debas apartar. Desconecta el respiradero.',
      'Afloja las fijaciones de forma gradual según el manual del M43 y levanta la tapa sin hacer palanca contra la culata.',
      'Retira la junta vieja y limpia las superficies sin rayarlas ni dejar residuos dentro. Comprueba que la tapa no esté deformada ni agrietada.',
      'Asienta la junta y las gomas de fijación nuevas. Aplica sellador solo en los puntos indicados por el manual y respeta su tiempo de curado. Aprieta en el orden y al par especificados.',
      'Reconecta tubos y cables. Verifica el nivel de aceite y revisa la unión tras el primer ciclo de calentamiento y enfriado.',
    ],
    warning:
      'Si cae aceite sobre el escape o sale humo del vano motor, apaga el motor y pide asistencia. Apretar más los tornillos puede dañar la tapa.',
    materials:
      'Junta de la tapa, gomas de fijación, limpiador y sellador si procede. Se conserva la tapa.',
    tools:
      'Vasos, alicates, llave dinamométrica de rango bajo, paños sin pelusa y manual de taller del M43.',
    parts: [25, 75],
    hours: [1, 2],
    partId: 'gasket',
  },
  {
    id: 'soporte-filtro-aceite',
    group: 'motor',
    title: 'Pérdida por el soporte del filtro de aceite',
    symptom: 'Aparecen manchas en la unión del portafiltro con el bloque o por debajo del alternador.',
    terms: 'junta tórica carcasa base filtro aceite fuga casquillo bloque pierde gotea gota charco',
    risk: 'soon',
    level: 'shop',
    cause:
      'La junta plana y el anillo de goma del casquillo que une el soporte al bloque pierden elasticidad. También puede escurrir aceite desde la tapa del propio filtro.',
    checks: [
      'Con el motor frío, revisa el nivel y mira con una linterna si la tapa del filtro y la tapa de balancines están secas.',
      'Busca el origen de la mancha en la unión del soporte con el bloque. Comprueba visualmente si ha llegado aceite a la correa auxiliar, siempre con el motor parado.',
    ],
    steps: [
      'El taller limpia la zona, confirma el origen de la fuga y revisa el estado de la correa.',
      'Aísla la alimentación del alternador y retira la correa y los componentes que impidan acceder al soporte. Recoge el aceite al separar el portafiltro.',
      'Comprueba el casquillo y los planos de unión. Cambia la junta plana y el anillo de sellado del casquillo.',
      'Monta el conjunto al par indicado, comprueba el recorrido de la correa, repone aceite y verifica la presión y la ausencia de fugas.',
    ],
    warning:
      'Si se enciende el testigo rojo de presión con el motor en marcha, para en un lugar seguro y apágalo de inmediato. Si hay aceite en la correa, pide asistencia.',
    materials:
      'Junta del soporte, anillo de sellado, casquillo si procede, limpieza y pequeña reposición de aceite. Excluye la correa y el cambio completo de aceite.',
    tools:
      'Útil para el tensor, vasos, llave dinamométrica, bandeja de recogida y material de comprobación de presión.',
    parts: [20, 65],
    hours: [1.8, 3.2],
    partId: null,
  },
  {
    id: 'bujias-desgastadas',
    group: 'motor',
    title: 'Bujías desgastadas',
    symptom:
      'Cuesta arrancar en frío, el motor titubea al acelerar y consume más gasolina de lo habitual.',
    terms:
      'chispa encendido electrodos tirones arranque combustión fallo arranque consumo elevado gasta gasolina',
    risk: 'soon',
    level: 'medium',
    cause:
      'El desgaste de los electrodos dificulta que salte la chispa bajo carga. Una bujía manchada de aceite o combustible también puede señalar otra avería.',
    checks: [
      'Consulta cuándo se cambiaron las cuatro bujías y verifica la referencia para el M43B16 por número de bastidor.',
      'Compara el aspecto de las cuatro al extraerlas. Si solo una sale mojada o muy negra, conviene revisar el encendido, la inyección y la compresión de ese cilindro.',
    ],
    steps: [
      'Con la culata fría y la llave fuera, etiqueta cada cable. Extrae los capuchones tirando de su cuerpo y limpia la zona antes de aflojar las bujías.',
      'Saca las bujías con un vaso adecuado y mantenlas ordenadas por cilindro. Comprueba que las nuevas tienen la misma longitud de rosca y el asiento correcto.',
      'Enrosca cada bujía a mano sin forzarla. Termina con llave dinamométrica al par indicado para esa referencia y culata.',
      'Encaja los capuchones en su posición original y verifica que el motor funciona de forma regular.',
    ],
    warning:
      'Si una rosca ofrece resistencia, detente. Si el motor vibra con fuerza o huele a gasolina sin quemar, apágalo para evitar dañar el catalizador.',
    materials: 'Cuatro bujías compatibles con el M43B16 y material de limpieza.',
    tools:
      'Vaso de bujías, prolongador, llave dinamométrica, cepillo y aspirador para retirar suciedad exterior.',
    parts: [15, 95],
    hours: [0.5, 1],
    partId: 'plugs',
  },
  {
    id: 'cables-encendido',
    group: 'motor',
    title: 'Cables de bujías con aislamiento dañado',
    symptom:
      'El coche da tirones sobre todo con lluvia o humedad y el motor suena irregular al acelerar.',
    terms: 'alta tensión capuchones pipas chispa encendido ratea humedad',
    risk: 'soon',
    level: 'medium',
    cause:
      'Las grietas dejan escapar la descarga eléctrica antes de que llegue a la bujía. Una bobina agrietada o una bujía deteriorada pueden causar el mismo fallo.',
    checks: [
      'En frío, con el contacto quitado, busca grietas, rastros negros de descarga y capuchones cuarteados en ambos extremos de cada cable.',
      'Revisa que estén bien asentados. Si no hay daños visibles, pide una prueba de encendido bajo carga antes de comprar el juego.',
    ],
    steps: [
      'Con la llave fuera, fotografía y etiqueta las conexiones en la bobina y en las bujías. Compara el juego nuevo con el instalado.',
      'Cambia un solo cable cada vez. Sujeta el capuchón y despréndelo con un giro suave, sin tirar del conductor.',
      'Encaja ambos extremos y pasa el cable por sus guías originales, lejos del escape y de la correa. Repite con los demás.',
      'Comprueba el orden antes de arrancar. Con el capó cerrado, verifica que el motor gira de forma regular.',
    ],
    warning:
      'Nunca toques ni desconectes cables de alta tensión con el motor en marcha. Si falla un cilindro de forma continua, no circules.',
    materials: 'Juego de cuatro cables de encendido con sus capuchones.',
    tools: 'Etiquetas, linterna y extractor de capuchones aislante si están agarrotados.',
    parts: [45, 130],
    hours: [0.6, 1.3],
    partId: null,
  },
  {
    id: 'bobina-encendido',
    group: 'motor',
    title: 'Fallo del bloque de bobinas',
    symptom:
      'El motor empieza a vibrar con fuerza, pierde potencia de golpe o deja de quemar la mezcla en un cilindro al calentarse.',
    terms: 'encendido tres cilindros chispa bobina módulo petardeos misfire',
    risk: 'stop',
    level: 'shop',
    cause:
      'Una de las salidas del bloque de encendido puede fallar en caliente. Antes de cambiar el conjunto hay que descartar bujías, cables, inyectores y falta de compresión.',
    checks: [
      'Anota si el fallo aparece en frío o después de calentarse, sin forzar el motor para reproducirlo.',
      'Con el motor apagado y frío, comprueba si hay grietas en el bloque o conectores sueltos. Pide que comprueben la chispa de cada salida con equipo adecuado.',
    ],
    steps: [
      'El taller identifica el cilindro afectado, revisa bujía y cable y contrasta la señal de encendido de las salidas.',
      'Comprueba alimentación y señal de mando. Si confirma el fallo del bloque, corta el contacto y marca los cables por cilindro.',
      'Sustituye el conjunto, conecta cada cable a la salida correspondiente y revisa los anclajes.',
      'Verifica que los cuatro cilindros trabajan correctamente en frío y en caliente y comprueba si quedan errores.',
    ],
    warning:
      'Si el motor funciona en tres cilindros, detente en un lugar seguro y pide asistencia. El combustible sin quemar puede sobrecalentar el catalizador.',
    materials:
      'Bloque de bobinas de encendido completo. Se reutilizan los cables y las bujías si superan la prueba.',
    tools: 'Diagnosis compatible con el E36, comprobador de encendido, osciloscopio y juego de vasos.',
    parts: [70, 235],
    hours: [0.8, 1.7],
    partId: null,
  },
  {
    id: 'sensor-ciguenal',
    group: 'motor',
    title: 'Sensor de posición del cigüeñal intermitente',
    symptom:
      'El motor se apaga de repente en caliente. El motor de arranque gira con normalidad, pero el coche no vuelve a arrancar hasta enfriarse.',
    terms: 'captador rpm revoluciones CKP sensor giro señal calado no arranca no enciende calienta cala',
    risk: 'stop',
    level: 'shop',
    cause:
      'Cuando se pierde la señal de giro, la centralita deja de sincronizar el encendido y la inyección. También pueden fallar el cable del sensor, la alimentación de la centralita o el suministro de gasolina.',
    checks: [
      'Distingue si el motor de arranque gira sin que el motor encienda o si ni siquiera llega a girar. Solo el primer caso encaja con este fallo.',
      'Pide que comprueben las revoluciones que registra la centralita durante el intento de arranque en caliente. Una lectura de cero orienta la prueba, pero por sí sola no confirma la avería.',
    ],
    steps: [
      'El taller lee la memoria de averías y comprueba la señal del captador durante el fallo, también en caliente.',
      'Inspecciona el conector, el cableado y la rueda de referencia que lee el sensor. Si el cableado está bien y falla la señal del captador, confirma la referencia por bastidor.',
      'Sustituye el sensor, limpia su asiento y sujeta el cable por las guías originales, lejos de las poleas y del calor.',
      'Comprueba la señal y repite el arranque en frío y caliente antes de dar por resuelto el fallo.',
    ],
    warning:
      'Si se ha calado en marcha, aunque vuelva a arrancar, pide grúa. Al apagarse el motor puede disminuir la asistencia de dirección y freno.',
    materials:
      'Captador de posición del cigüeñal con su cable según versión y elementos de sujeción. Excluye reparar el mazo del coche.',
    tools:
      'Equipo de diagnosis para BMW E36, osciloscopio, esquema eléctrico y vasos o puntas según montaje.',
    parts: [40, 135],
    hours: [1, 2.2],
    partId: null,
  },
  {
    id: 'sonda-lambda',
    group: 'motor',
    title: 'Sonda lambda lenta o averiada',
    symptom:
      'Sube el consumo, el motor va irregular en caliente o el coche no supera la prueba de gases de la ITV.',
    terms:
      'emisiones oxígeno escape CO mezcla rica pobre sensor gases catalizador consumo alto elevado combustible gasta gasolina',
    risk: 'soon',
    level: 'shop',
    cause:
      'La sonda mide el oxígeno del escape para ajustar la mezcla de aire y gasolina. Una entrada de aire, una fuga en el escape o fallos de encendido también pueden alterar la lectura.',
    checks: [
      'Compara el consumo de varios depósitos en trayectos similares. Si tienes el informe de gases de la ITV, guárdalo para la diagnosis.',
      'Con el escape frío, revisa solo el cableado accesible desde arriba. Pide comprobar la respuesta de la sonda en caliente y su circuito de calentamiento.',
    ],
    steps: [
      'El taller comprueba que la admisión y el escape sean estancos y descarta fallos de encendido.',
      'Contrasta la señal de la sonda con las correcciones de mezcla y los gases del escape. Revisa la alimentación de su calentador.',
      'Si confirma la avería, deja enfriar el escape, desconecta la sonda y la cambia por otra con conector compatible. Respeta las instrucciones de montaje del fabricante.',
      'Fija el cable lejos del escape, comprueba la señal con el motor caliente y repite la medición de gases.',
    ],
    warning:
      'Un valor lambda fuera de rango en la ITV no basta para condenar la sonda. Si huele intensamente a gasolina o el motor da sacudidas, apágalo y pide asistencia.',
    materials:
      'Una sonda lambda de regulación con conector específico. No incluye reparar la rosca del escape ni cambiar el catalizador.',
    tools:
      'Diagnosis compatible con el E36, analizador de gases, multímetro, elevador y vaso para sonda lambda.',
    parts: [60, 160],
    hours: [1, 2.1],
    partId: null,
  },
];
