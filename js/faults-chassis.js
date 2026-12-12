// Cada horquilla se refiere solo a la intervención indicada una vez confirmada la causa.
// external recoge operaciones adicionales presupuestadas por separado, como la alineación.
export const chassisFaults = [
  {
    id: 'trapecios-delanteros',
    group: 'chassis',
    title: 'Silentblocks de los trapecios delanteros',
    symptom:
      'Golpe seco delante al frenar o pasar un bache. El volante puede vibrar durante la frenada.',
    terms:
      'clonc silentbloc silentblock brazos tacos goma tren delantero dirección imprecisa tiembla ruido frenar baches delante',
    risk: 'soon',
    level: 'shop',
    cause:
      'El casquillo de goma del extremo trasero de cada brazo delantero se agrieta y permite que la rueda se desplace al frenar. También pueden fallar las rótulas o los discos.',
    checks: [
      'Recuerda si el golpe coincidía con el primer toque de freno o aparecía también sobre adoquines.',
      'Con el coche aparcado, compara el desgaste de los bordes de ambos neumáticos delanteros.',
      'Pide que comprueben el movimiento de los casquillos y las rótulas antes de encargar los brazos completos.',
    ],
    steps: [
      'El taller comprueba qué apoyo tiene holgura y si los brazos pueden reutilizarse.',
      'Sustituye los dos casquillos con sus soportes, respetando la orientación y la referencia de la suspensión montada.',
      'Comprueba la geometría delantera, ajusta la alineación y verifica que la rueda ya no se desplace al frenar.',
    ],
    warning:
      'Si el coche cambia de trayectoria al frenar o notas juego claro en una rueda, detente en un lugar seguro y pide asistencia.',
    materials: 'Dos silentblocks delanteros con soporte y fijaciones. No incluye brazos ni rótulas.',
    tools: 'Elevador, útil de montaje, llave dinamométrica y alineador.',
    parts: [45, 115],
    hours: [1.2, 2.2],
    external: [40, 80],
    partId: 'arms',
  },
  {
    id: 'copelas-traseras',
    group: 'chassis',
    title: 'Copelas de los amortiguadores traseros',
    symptom: 'Suena un golpeteo en el maletero al pasar por irregularidades pequeñas.',
    terms: 'clac clonc torretas soporte superior suspensión trasera ruido baches portón bandeja',
    risk: 'soon',
    level: 'shop',
    cause:
      'La goma que sujeta la parte superior del amortiguador puede separarse del soporte. Un objeto suelto, el cierre del portón o un amortiguador gastado pueden sonar parecido.',
    checks: [
      'Con el coche parado, revisa la bandeja, las herramientas y el cierre del portón para descartar golpes de objetos sueltos.',
      'Busca deformaciones o grietas visibles junto a las torretas del maletero, sin soltar sus fijaciones.',
      'Pide que revisen tanto la goma como la chapa de apoyo de ambos lados.',
    ],
    steps: [
      'El taller accede a las fijaciones superiores por los laterales del maletero y comprueba la integridad de las torretas.',
      'Si la chapa está sana, sustituye ambas copelas y sus juntas. Revisa topes, arandelas y guardapolvos.',
      'Verifica el asiento de los soportes, el apriete y la ausencia de golpes con la suspensión cargada.',
    ],
    warning:
      'Si la torreta está agrietada o el amortiguador se ha soltado, no circules. La reparación de la chapa requiere otro presupuesto.',
    materials: 'Par de copelas traseras, juntas y tuercas. Se conservan los amortiguadores.',
    tools: 'Elevador, apoyo de suspensión, útil de contrasujeción y llave dinamométrica.',
    parts: [35, 95],
    hours: [1, 2],
    partId: 'shocks',
  },
  {
    id: 'terminal-direccion',
    group: 'chassis',
    title: 'Holgura en una rótula de dirección',
    symptom:
      'El volante tiene juego, la dirección responde tarde o suena un golpe al cambiar de sentido de giro.',
    terms: 'terminales extremos barra axial cremallera dirección floja volante suelto impreciso',
    risk: 'stop',
    level: 'shop',
    cause:
      'El desgaste de la articulación exterior deja movimiento libre entre la barra y la rueda. La holgura también puede estar en la rótula axial, la columna o la cremallera.',
    checks: [
      'Con el coche inmovilizado, anota si además del juego hay golpes o desgaste irregular de los neumáticos.',
      'Solicita una comprobación separada del terminal exterior, la articulación interior y la cremallera.',
    ],
    steps: [
      'El taller localiza la articulación con holgura y comprueba el estado del lado opuesto.',
      'Si falla solo el terminal exterior, sustituye esa pieza y sus fijaciones de seguridad.',
      'Ajusta la convergencia de las ruedas delanteras, centra el volante y verifica que no quede juego.',
    ],
    warning:
      'Si hay juego o pérdida de precisión en la dirección, no hagas una prueba en carretera. Pide una grúa.',
    materials:
      'Un terminal exterior de dirección y fijaciones. No incluye la barra axial ni la cremallera.',
    tools: 'Elevador, extractor de rótulas, llave dinamométrica y alineador.',
    parts: [22, 65],
    hours: [0.8, 1.5],
    external: [40, 80],
    partId: 'steering',
  },
  {
    id: 'puente-trasero-compact',
    group: 'chassis',
    title: 'Silentblocks del puente trasero del Compact',
    symptom:
      'La trasera se desplaza al acelerar o soltar el gas y se oye un golpe bajo el asiento trasero.',
    terms:
      'eje trasero subchasis puente tacos goma compact e36/5 brazos semiarrastrados flanea culo se mueve',
    risk: 'stop',
    level: 'shop',
    cause:
      'El Compact E36/5 utiliza brazos traseros semiarrastrados. Si ceden los dos apoyos principales del puente, este puede moverse respecto a la carrocería. También hay que descartar los casquillos de los brazos y el soporte del diferencial.',
    checks: [
      'Anota si el golpe apareció al cambiar de carga o al pasar un bache. No intentes provocarlo de nuevo.',
      'Pide que comprueben por separado los anclajes del puente, los brazos y el diferencial.',
      'Confirma que las piezas del presupuesto corresponden al Compact E36/5 mediante el número de bastidor.',
    ],
    steps: [
      'El taller inspecciona la chapa de los anclajes y sostiene el puente con un útil adecuado.',
      'Libera el conjunto lo necesario para extraer los apoyos y montar el par de casquillos en su orientación correcta.',
      'Revisa la posición del eje, la libre disposición de cables y latiguillos y la geometría trasera.',
    ],
    warning:
      'Si la trasera se mueve de forma imprevista, detente y pide asistencia. En el Compact de serie, una geometría trasera fuera de tolerancia requiere buscar la causa.',
    materials:
      'Dos soportes principales del puente trasero y fijaciones. No incluye daños estructurales ni casquillos de los brazos.',
    tools:
      'Elevador, soporte para el puente, extractor de casquillos y equipo de medición de geometría.',
    parts: [55, 145],
    hours: [3, 5.5],
    partId: null,
  },
  {
    id: 'flector-transmision',
    group: 'chassis',
    title: 'Flector del árbol de transmisión agrietado',
    symptom: 'Golpe bajo la consola central al iniciar la marcha y vibración en el suelo al acelerar.',
    terms: 'guibo disco elástico cardán árbol transmisión clonk embrague marcha atrás vibraciones túnel',
    risk: 'soon',
    level: 'shop',
    cause:
      'El disco de goma que une la caja de cambios al árbol de transmisión se desgarra alrededor de sus casquillos. El rodamiento central del árbol o los soportes de caja pueden producir síntomas similares.',
    checks: [
      'Anota si el golpe coincidía con el cambio entre aceleración y retención o al engranar la marcha atrás.',
      'Pide que revisen grietas profundas, fibras expuestas y desplazamiento de los casquillos del flector.',
      'Confirma el diámetro y la referencia para tu caja de cambios antes de pedir la pieza.',
    ],
    steps: [
      'El taller facilita el acceso al árbol retirando las protecciones y la parte del escape que estorbe.',
      'Comprueba el apoyo central y conserva la posición relativa de los elementos del árbol para evitar desequilibrios.',
      'Monta el flector nuevo en la orientación marcada, renueva las fijaciones necesarias y comprueba la transmisión.',
    ],
    warning:
      'Ante golpes fuertes repetidos, vibración intensa o fibras a la vista, no sigas circulando. Una rotura puede dañar el túnel de transmisión.',
    materials:
      'Flector, tornillería y consumibles de montaje del escape. No incluye el rodamiento central.',
    tools: 'Elevador, soportes para el árbol y el escape, llaves de vaso y dinamométrica.',
    parts: [70, 165],
    hours: [1.8, 3.2],
    partId: null,
  },
  {
    id: 'vibracion-discos-delanteros',
    group: 'chassis',
    title: 'Vibración de los frenos delanteros',
    symptom: 'El pedal pulsa o el volante tiembla al frenar con suavidad, incluso en asfalto seco.',
    terms:
      'frenada discos alabeados pastillas sacudidas pedal vibra temblor al frenar ruido frenar volante frenando',
    risk: 'soon',
    level: 'shop',
    cause:
      'Un disco con espesor irregular o mal asentado puede generar pulsaciones. También pueden intervenir una pinza agarrotada o los silentblocks de los trapecios. La pulsación del ABS en una frenada de emergencia puede ser normal.',
    checks: [
      'Recuerda si la vibración aparecía solo al frenar o también al mantener una velocidad constante.',
      'Pide que midan el espesor de los discos en varios puntos y cuánto se desvían al girar.',
      'Antes de autorizar el cambio, solicita que revisen bujes, guías de pinza y holguras de suspensión.',
    ],
    steps: [
      'El taller identifica y corrige el problema de apoyo del disco o de la pinza, si lo hay.',
      'Si los discos están fuera de tolerancia, limpia los bujes y cambia discos y pastillas de las dos ruedas delanteras.',
      'Comprueba el giro, el tacto del pedal y el equilibrio de frenada. Indica el rodaje que necesitan las piezas nuevas.',
    ],
    warning:
      'Si el pedal se hunde, el coche se desvía, frena menos o se oye roce metálico, detente y pide una grúa.',
    materials:
      'Dos discos delanteros, juego de pastillas y consumibles. No incluye reparar pinzas o bujes.',
    tools: 'Elevador, micrómetro, reloj comparador, útiles de freno, dinamométrica y frenómetro.',
    parts: [100, 235],
    hours: [1.5, 2.5],
    partId: 'discs',
  },
  {
    id: 'sensor-abs-rueda',
    group: 'chassis',
    title: 'Testigo ABS y sensor de rueda',
    symptom:
      'La luz amarilla del ABS permanece encendida tras arrancar o reaparece al empezar a circular.',
    terms: 'antibloqueo piloto luz amarilla captador velocidad rueda diagnosis sensor ABS',
    risk: 'soon',
    level: 'shop',
    cause:
      'Un sensor de velocidad, su cable o el anillo que lee pueden perder señal. La alimentación del sistema o la unidad hidráulica también pueden encender el testigo.',
    checks: [
      'Anota si la luz aparece al dar contacto y se queda encendida o si vuelve tras iniciar la marcha.',
      'Comprueba si también está encendido el aviso rojo de frenos.',
      'Pide una lectura del módulo ABS con diagnosis compatible con BMW E36. Un lector genérico de códigos de motor puede no acceder a ese módulo.',
    ],
    steps: [
      'El taller lee la memoria del ABS y compara las señales de velocidad de las ruedas.',
      'Comprueba cableado, conector y anillo de lectura de la rueda afectada antes de sustituir el sensor.',
      'Si confirma el fallo del captador, lo cambia, verifica la señal y comprueba que el aviso no reaparece.',
    ],
    warning:
      'Con el testigo amarillo fijo puede faltar la función antibloqueo. Si hay aviso rojo de frenos con el freno de mano suelto o frenada anormal, detente y pide asistencia.',
    materials:
      'Un sensor de rueda y fijación. Las horas incluyen diagnosis básica del ABS. No incluye anillo, buje ni centralita.',
    tools: 'Diagnosis BMW compatible con el módulo ABS, elevador y equipo de medición eléctrica.',
    parts: [25, 100],
    hours: [1, 2],
    partId: null,
  },
  {
    id: 'oxido-puntos-gato',
    group: 'chassis',
    title: 'Óxido en los puntos de apoyo del gato',
    symptom: 'Aparecen burbujas de pintura, escamas o deformaciones en la parte baja de los estribos.',
    terms: 'corrosión podrido picado agujero bajos taloneras largueros apoyos elevador estriberas chapa',
    risk: 'soon',
    level: 'shop',
    cause:
      'La humedad retenida detrás de las molduras puede corroer el refuerzo interior del estribo. Una pequeña ampolla por fuera puede ocultar bastante más daño.',
    checks: [
      'Con el coche en el suelo, ilumina los bordes de los estribos y busca pintura levantada o juntas abiertas.',
      'Fotografía ambos lados sin levantar el coche ni presionar la chapa debilitada.',
      'Pide a un taller de carrocería que determine si la corrosión es superficial o ha perforado el refuerzo.',
    ],
    steps: [
      'El chapista descubre la zona y revisa el interior del estribo para delimitar el daño.',
      'Si afecta a un solo apoyo, sustituye la chapa dañada y reconstruye el refuerzo según la geometría original.',
      'Protege las uniones con imprimación, sellador, acabado y cera de cavidades. Verifica los drenajes y la solidez del apoyo.',
    ],
    warning:
      'No uses un punto de elevación oxidado. Si el apoyo ha cedido, hay perforación o se aprecia daño estructural, inmoviliza el coche y solicita traslado al taller.',
    materials:
      'Reparación localizada de un apoyo con chapa, protección y acabado. Si el óxido se extiende por el estribo, hace falta presupuesto de carrocería.',
    tools:
      'Equipo profesional de carrocería, inspección de cavidades, soldadura y protección anticorrosiva.',
    parts: [70, 185],
    hours: [4, 9],
    partId: null,
  },
];
