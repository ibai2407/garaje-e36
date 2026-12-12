// Sistema de carga, carrocería e interior. Reparaciones acotadas a una causa ya identificada. Importes por intervención, en euros.
export const electricFaults = [
  {
    id: 'bateria-agotada',
    group: 'electric',
    title: 'Batería con poca capacidad',
    symptom:
      'Al arrancar en frío se oye un clic, el motor gira despacio o las luces del cuadro se apagan.',
    terms:
      'no arranca bateria descargada clac clac baja tension arranque perezoso corriente electricidad coche no enciende',
    risk: 'soon',
    level: 'medium',
    cause:
      'Una batería envejecida puede mostrar tensión en reposo y aun así no entregar suficiente corriente. También puede haber bornes flojos, un consumo en parado o problemas de carga.',
    checks: [
      'Con el contacto quitado, inspecciona la sujeción y busca corrosión, grietas o hinchazón sin tocar los bornes.',
      'Pide una prueba de capacidad y del sistema de carga. Si se descarga tras varios días parado, comprueba también el consumo en reposo antes de sustituirla.',
    ],
    steps: [
      'Confirma dimensiones, capacidad, corriente de arranque, polaridad y ventilación. Guarda el código de la radio si lo requiere y deja acceso al alojamiento.',
      'Con la llave fuera, consumidores apagados y sin joyas metálicas, ventila la zona y usa protección ocular. Desconecta primero el borne negativo y después el positivo. Aísla ambos.',
      'Suelta la fijación y el tubo de ventilación si lo lleva. Extrae la batería en vertical, fija la nueva y restablece el conducto de ventilación según el manual.',
      'Conecta primero el positivo, protégelo y conecta el negativo al final. Verifica la sujeción y el arranque. Entrega la batería vieja en un punto autorizado.',
    ],
    warning:
      'Evita chispas y que una herramienta una el positivo con la carrocería. Si la batería está hinchada, caliente, rota o pierde ácido, no la manipules y pide asistencia.',
    materials:
      'Una batería convencional equivalente, sin reparar alternador, cableado ni consumos parásitos.',
    tools: 'Gafas y guantes de protección, llaves aisladas y vaso para la sujeción.',
    parts: [75, 155],
    hours: [0.4, 0.9],
    partId: 'battery',
  },
  {
    id: 'alternador-carga',
    group: 'electric',
    title: 'El alternador deja de cargar',
    symptom:
      'El testigo rojo de batería sigue encendido con el motor en marcha y las luces pierden intensidad.',
    terms:
      'alternador no carga bateria descargada luz roja correa auxiliar chirrido fallo electrico direccion dura',
    risk: 'stop',
    level: 'shop',
    cause:
      'El regulador o el alternador pueden fallar, pero en el M43 la correa que mueve el alternador también acciona la bomba de agua. Su rotura puede provocar un calentón.',
    checks: [
      'Con el motor apagado y frío, observa desde fuera si la correa sigue colocada y si hay restos de goma. No arranques para comprobarlo.',
      'Pide verificar la correa, el tensor, el cableado de carga y las masas antes de encargar un alternador.',
    ],
    steps: [
      'El taller inspecciona la transmisión auxiliar y comprueba la batería y el circuito de carga bajo condiciones controladas.',
      'Valora si basta con reparar el regulador. Si la unidad completa está dañada, aísla la alimentación y retira el alternador.',
      'Instala la unidad equivalente y verifica la alineación y el tensado de la correa.',
      'Comprueba la carga con consumidores conectados y que el testigo se apaga correctamente.',
    ],
    warning:
      'Si el testigo continúa encendido en marcha, detente donde sea seguro, apaga el motor y pide asistencia. Nunca desconectes la batería con el motor en marcha.',
    materials:
      'Alternador de intercambio compatible. Sin fianza de devolución, correa, batería ni tensor.',
    tools: 'Comprobador de carga, multímetro, útiles de tensor y herramienta aislada.',
    parts: [140, 320],
    hours: [1.2, 2.4],
    partId: 'belt',
  },
  {
    id: 'patines-elevalunas',
    group: 'electric',
    title: 'Patines del elevalunas rotos',
    symptom: 'La ventanilla sube torcida, cruje o cae dentro de la puerta aunque se oye el motor.',
    terms:
      'cristal luna ventana descolgada guías grapas correderas tijera puerta ventana no sube no baja atasca cae caída',
    risk: 'soon',
    level: 'advanced',
    cause:
      'Los patines de plástico que unen los brazos del elevalunas con los carriles del cristal pueden romperse. Si un brazo está doblado, cambiar solo los patines no resolverá el problema.',
    checks: [
      'Si el cristal se ha inclinado, deja de pulsar el botón. Comprueba desde fuera si se ha salido de la guía de goma.',
      'Si no se oye el motor, comprueba primero si funciona la otra ventanilla y revisa el fusible indicado para tu versión.',
      'Comprueba si la puerta lleva airbag lateral antes de tocar el guarnecido.',
    ],
    steps: [
      'Solo en puertas sin airbag y con el mecanismo en posición accesible, corta la alimentación según el manual y sujeta el cristal con soportes adecuados.',
      'Retira el panel y despega con cuidado la lámina antihumedad. Comprueba que los brazos y carriles estén rectos.',
      'Sin desmontar la tijera, sustituye los patines de los carriles inferiores. Limpia las guías, aplica grasa compatible con plástico y asegura las rótulas con sus clips.',
      'Retira las herramientas y mantén las manos fuera de la puerta. Con el cristal ya sujeto al mecanismo, quita los soportes, prueba el recorrido y vuelve a sellar la lámina antes de montar el panel.',
    ],
    warning:
      'Si hay airbag lateral, el cristal está suelto o los brazos están bajo tensión, encarga el trabajo al taller. No circules con la luna sin asegurar.',
    materials:
      'Dos patines con clips, grasa y sellador para una puerta. Se conserva el mecanismo original.',
    tools: 'Soportes para cristal, palancas de plástico, puntas Torx y alicates',
    parts: [12, 35],
    hours: [1, 2],
    partId: null,
  },
  {
    id: 'resistencia-ventilador',
    group: 'electric',
    title: 'Resistencia del ventilador interior',
    symptom: 'El ventilador de la calefacción solo sopla al máximo o pierde varias velocidades.',
    terms:
      'aire habitáculo soplador climatización ventilación desempañar vaho ruleta calefacción no funciona velocidad aire',
    risk: 'soon',
    level: 'medium',
    cause:
      'En el mando manual, la velocidad máxima suele funcionar aunque falle el bloque de resistencias. Si falla en todas las posiciones, también puede ser el fusible, el mando o el motor.',
    checks: [
      'Con el coche parado, prueba todas las posiciones y anota en cuáles se oye girar el ventilador.',
      'Si se oye girar a distintas velocidades pero apenas sale aire, revisa antes la entrada de aire y el filtro de habitáculo, si lo lleva.',
      'Confirma por bastidor y tipo de mando qué resistencia monta el Compact. El regulador de un climatizador electrónico es distinto.',
    ],
    steps: [
      'Con el contacto quitado, deja enfriar la resistencia y corta la alimentación según el manual.',
      'Localiza el bloque en la caja de ventilación con el esquema del Compact. Retira el revestimiento de acceso y suelta el conector por su pestaña.',
      'Si el enchufe está sano y el ventilador gira sin rozar, sustituye el bloque averiado por otro equivalente y encájalo en su alojamiento para que reciba aire.',
      'Vuelve a montar, restablece la alimentación y prueba cada velocidad y el desempañado.',
    ],
    warning:
      'No puentees el fusible térmico. Si huele a quemado, el conector está derretido o el ventilador se atasca, apágalo y acude al taller. No conduzcas sin visibilidad.',
    materials: 'Bloque de resistencias del mando manual. No incluye motor ni reparación del conector.',
    tools: 'Linterna, destornilladores y puntas para el revestimiento',
    parts: [18, 60],
    hours: [0.7, 1.5],
    partId: null,
  },
  {
    id: 'cableado-porton',
    group: 'electric',
    title: 'Cables partidos en el portón',
    symptom:
      'El cierre del maletero, el limpia trasero o las luces de matrícula fallan al mover el portón.',
    terms:
      'mazo cableado bisagra fuelle luneta térmica desempañador cortocircuito fusible portón compact',
    risk: 'soon',
    level: 'shop',
    cause:
      'El mazo se dobla al abrir el portón del Compact. Bajo el fuelle de goma puede partirse un conductor o agrietarse su aislamiento. Si solo falla una luz, descarta antes la bombilla.',
    checks: [
      'Anota qué funciones fallan juntas y si cambian con la posición del portón. No fuerces el mazo.',
      'Con el contacto quitado y el portón bien sujeto, mira si el fuelle entre techo y portón está rasgado o deja ver cobre.',
    ],
    steps: [
      'El taller aísla la alimentación e identifica cada conductor dañado mediante el esquema y pruebas de continuidad.',
      'Sustituye el tramo fatigado con cable flexible de la sección adecuada y sitúa los empalmes protegidos fuera de la zona que se dobla.',
      'Recoloca el fuelle, comprueba que el mazo no se tense al abrir y prueba cada circuito y el cierre.',
    ],
    warning:
      'Si se funden fusibles repetidamente, hay cables desnudos, humo u olor a quemado, no sigas haciendo pruebas. Detén el coche en un lugar seguro y solicita asistencia.',
    materials:
      'Tramo de reparación del mazo del portón y conectores estancos. No incluye motores ni módulos.',
    tools: 'Esquema eléctrico, multímetro y herramienta de engaste profesional',
    parts: [20, 75],
    hours: [1.5, 3],
    partId: null,
  },
  {
    id: 'actuador-cierre',
    group: 'electric',
    title: 'Actuador del cierre centralizado',
    symptom: 'Al cerrar con la llave, el seguro de una puerta se queda arriba o se mueve a medias.',
    terms: 'pestillo cerradura cerrojo bombín motor cierre centralizado puerta no abre no cierra',
    risk: 'soon',
    level: 'advanced',
    cause:
      'El pequeño motor que mueve el seguro puede desgastarse. Un varillaje duro, una grapa rota o un cable cortado producen síntomas parecidos.',
    checks: [
      'Con el coche parado y la llave fuera del habitáculo, compara los seguros de ambas puertas al abrir y cerrar.',
      'Comprueba si la puerta afectada se bloquea y desbloquea a mano sin esfuerzo. Si todas fallan a la vez, revisa primero la alimentación del sistema.',
      'Si el fallo depende de cuánto abres la puerta, pide revisar el cableado de la bisagra antes de comprar un actuador.',
    ],
    steps: [
      'Si la puerta no tiene airbag, corta la alimentación según el manual y retira el panel y la lámina antihumedad sin romperla.',
      'Fotografía las uniones y revisa las grapas y las varillas de la cerradura. Confirma la avería del actuador antes de sustituirlo.',
      'Desconecta el enchufe, libera la fijación e instala un actuador compatible con ese lado y esa cerradura. Vuelve a conectar el varillaje.',
      'Restablece la alimentación y verifica que ambas manillas y el seguro funcionan antes de cerrar la puerta. Sella la lámina y monta el panel.',
    ],
    warning:
      'Con airbag lateral o una puerta bloqueada, pide ayuda al taller. Si la cerradura no retiene la puerta o impide salir, no circules.',
    materials: 'Un actuador de puerta, grapas y sellador. Se conservan la cerradura y el bombín.',
    tools: 'Palancas de plástico, puntas Torx y alicates de punta',
    parts: [35, 105],
    hours: [1, 2],
    partId: null,
  },
  {
    id: 'lamina-puerta',
    group: 'electric',
    title: 'Agua bajo la alfombrilla al llover',
    symptom:
      'Tras una lluvia aparece agua por el borde inferior del panel de puerta y se moja el umbral.',
    terms:
      'filtración gotera humedad moqueta suelo charco alfombra copiloto barrera vapor butilo desagüe',
    risk: 'soon',
    level: 'medium',
    cause:
      'La lámina interior de la puerta puede despegarse y dejar que el agua pase al habitáculo. También pueden estar obstruidos los desagües inferiores o el drenaje del techo solar, si lo lleva.',
    checks: [
      'Seca el umbral, coloca papel absorbente junto al panel y vierte poca agua por el exterior del cristal cerrado. Observa por dónde entra.',
      'Comprueba que el agua salga por los desagües de la base de la puerta.',
      'Si la humedad empieza bajo el salpicadero o huele dulce, descarta una fuga de calefacción antes de desmontar la puerta.',
    ],
    steps: [
      'Con la puerta sin airbag y la alimentación aislada según el manual, desmonta el guarnecido. Localiza el borde despegado de la lámina.',
      'Limpia y seca el perímetro. Sustituye la lámina si está rasgada y aplica un cordón continuo de butilo, especialmente en las esquinas inferiores.',
      'Presiona la lámina contra el cordón sin tapar desagües. Repite la prueba con agua antes de volver a montar el panel.',
      'Seca también la espuma bajo la moqueta para evitar olores y corrosión.',
    ],
    warning:
      'Si hay airbag en la puerta o el agua ha alcanzado conectores, lleva el coche al taller. No manipules los conectores bajo los asientos.',
    materials:
      'Cordón de butilo, lámina y grapas para una puerta. No incluye secado profesional del interior.',
    tools: 'Palancas de plástico, puntas Torx, espátula y paños',
    parts: [12, 40],
    hours: [1, 2],
    partId: null,
  },
  {
    id: 'piloto-trasero',
    group: 'electric',
    title: 'Mal contacto en el piloto trasero',
    symptom: 'Una luz trasera se apaga a ratos o parpadea al usar el freno y el intermitente a la vez.',
    terms:
      'bombilla portalámparas portabombillas masa falso contacto óxido posición stop luces traseras',
    risk: 'soon',
    level: 'easy',
    cause:
      'La humedad puede oxidar los contactos del casquillo. Si se encienden varias luces a la vez con poca intensidad, puede fallar la conexión de masa común.',
    checks: [
      'Con el coche inmovilizado, pide a otra persona que accione cada luz y compara los dos pilotos.',
      'Apaga las luces, quita el contacto y deja enfriar las bombillas. Busca humedad, óxido o zonas marrones en el portabombillas.',
      'Comprueba que el tipo de casquillo, el número de contactos y la potencia de la bombilla sean los indicados para esa función.',
    ],
    steps: [
      'Abre el acceso al piloto desde el maletero y extrae el soporte de la bombilla afectada.',
      'Limpia la oxidación superficial con limpiador de contactos apto para plástico y deja secar. Si el casquillo está deteriorado, cámbialo por uno equivalente.',
      'Coloca una bombilla de la especificación correcta, asegura el soporte y comprueba la junta si había humedad.',
      'Prueba posición, freno, marcha atrás e intermitentes por separado y en combinación antes de circular.',
    ],
    warning:
      'Si hay plástico fundido o varias luces siguen interfiriendo, pide revisar la masa y el conector. No circules si fallan los avisos de freno o giro.',
    materials: 'Una bombilla, limpiador y casquillo individual si hace falta. Se conserva el piloto.',
    tools: 'Guantes, linterna y paño sin pelusa',
    parts: [5, 30],
    hours: [0.3, 0.8],
    partId: null,
  },
  {
    id: 'amortiguadores-porton',
    group: 'electric',
    title: 'El portón no se mantiene abierto',
    symptom: 'La tapa del maletero baja sola, sobre todo con frío, o hay que sujetarla para cargar.',
    terms:
      'amortiguadores hidráulicos pistones resortes muelles de gas maletero portón compact cae no aguanta maletero',
    risk: 'soon',
    level: 'medium',
    cause:
      'Los dos resortes de gas del portón pierden fuerza con los años. También puede haber un anclaje dañado o un alerón añadido que aumente el peso.',
    checks: [
      'Sin colocarte debajo, observa si el portón pierde altura. Si cae, ciérralo y evita usarlo hasta poder sujetarlo.',
      'Revisa desde un lateral si hay vástagos doblados o anclajes sueltos. Comprueba la referencia y la fuerza especificada para tu versión del Compact.',
    ],
    steps: [
      'Con ayuda de otra persona, inmoviliza el portón abierto con un soporte mecánico específico y estable. No confíes en el resorte restante.',
      'Sustituye un resorte cada vez. Si lleva terminales de rótula, levanta ligeramente el clip de retención con un destornillador y desacopla cada extremo.',
      'Encaja la pieza nueva en la misma orientación que la original. Comprueba la retención de ambos terminales y repite en el otro lado.',
      'Con tu ayudante sujetando el portón, retira el soporte y prueba varias aperturas desde un lateral.',
    ],
    warning:
      'Si no puedes inmovilizar el portón o un anclaje está agrietado, acude al taller. Los resortes están presurizados. No los abras, perfores ni calientes.',
    materials: 'Pareja de resortes de gas del portón del Compact, con sus terminales.',
    tools: 'Soporte para portón, destornillador plano pequeño, guantes y gafas',
    parts: [25, 70],
    hours: [0.3, 0.6],
    partId: null,
  },
  {
    id: 'techo-descolgado',
    group: 'electric',
    title: 'Tela del techo descolgada',
    symptom: 'Aparecen bolsas de tela sobre los asientos y cae polvo de espuma al tocarla.',
    terms:
      'tapizado tapizar guarnecido techo interior tela despegada pegamento espuma pilares caido caida cae despega despegado suelto',
    risk: 'watch',
    level: 'advanced',
    cause:
      'La espuma entre la tela y el panel se deshace por la edad y el calor. Si el techo está húmedo, localiza la entrada de agua antes de retapizar.',
    checks: [
      'Con el coche parado, comprueba si el soporte está seco y firme o si se ha deformado.',
      'Observa si la tela se separa junto al plafón, los parasoles o el techo solar. Confirma que el material nuevo deje espacio para las piezas móviles.',
    ],
    steps: [
      'En una versión sin airbags en los pilares, aísla la alimentación según el manual. Retira parasoles, asideros, plafón y molduras que sujetan el panel.',
      'Abate los asientos y saca el soporte por el portón del Compact con ayuda, sin doblarlo.',
      'Retira la tela y cepilla la espuma degradada. Aspira los restos y presenta la tela nueva dejando margen en los bordes.',
      'En un espacio ventilado, aplica adhesivo de alta temperatura compatible con espuma según sus instrucciones. Pega por mitades, del centro hacia fuera.',
      'Respeta el curado, recorta los huecos y vuelve a montar. Comprueba que las luces y el techo solar, si existe, funcionen libremente.',
    ],
    warning:
      'Si la tela tapa la visión, no conduzcas. Evita grapas y chinchetas. Si hay airbags en los pilares o el soporte se deshace, encárgalo a un tapicero.',
    materials:
      'Tela con espuma, adhesivo y grapas de moldura. Solo el panel principal, sin pilares ni cortinilla del techo solar.',
    tools:
      'Palancas de plástico, destornilladores, cepillo, aspirador, tijeras y protección indicada por el adhesivo',
    parts: [45, 100],
    hours: [3, 5],
    partId: null,
  },
];
