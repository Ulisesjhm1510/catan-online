(() => {
  'use strict';

  const NORMAL_WORDS = [
    { w: 'PERRO', h: 'Animal fiel de compañía' },
    { w: 'PLAYA', h: 'Arena, sol y mar' },
    { w: 'MUNDO', h: 'El planeta donde vivimos' },
    { w: 'FUEGO', h: 'Elemento caliente con llamas' },
    { w: 'NOCHE', h: 'Cuando sale la luna' },
    { w: 'LIBRO', h: 'Tiene páginas para leer' },
    { w: 'CAMPO', h: 'Zona verde fuera de la ciudad' },
    { w: 'CIELO', h: 'Donde están las nubes' },
    { w: 'BARCO', h: 'Navega por el océano' },
    { w: 'RELOJ', h: 'Marca las horas y minutos' },
    { w: 'TIGRE', h: 'Felino grande con rayas' },
    { w: 'VERDE', h: 'Color de la naturaleza' },
    { w: 'MANGO', h: 'Fruta tropical dulce' },
    { w: 'PIANO', h: 'Instrumento de teclas' },
    { w: 'PLATA', h: 'Metal precioso brillante' },
    { w: 'SUEÑO', h: 'Ocurre al dormir' },
    { w: 'NIÑOS', h: 'Los más pequeños de casa' },
    { w: 'CALOR', h: 'Se siente en verano' },
    { w: 'LLAVE', h: 'Abre puertas y candados' },
    { w: 'ARBOL', h: 'Tiene tronco y hojas' },
    { w: 'CARTA', h: 'Mensaje o naipe de juego' },
    { w: 'GOLPE', h: 'Impacto rápido' },
    { w: 'MOTOR', h: 'Hace andar un vehículo' },
    { w: 'TORRE', h: 'Construcción muy alta' },
    { w: 'RUIDO', h: 'Sonido fuerte y molesto' },
    { w: 'QUESO', h: 'Lácteo favorito en pizza' },
    { w: 'TRIGO', h: 'Cereal para hacer pan' },
    { w: 'NIEVE', h: 'Cae blanca en invierno' },
    { w: 'SELVA', h: 'Bosque tropical denso' },
    { w: 'BAILE', h: 'Moverse al ritmo de música' },
    { w: 'RADIO', h: 'Emite música y noticias' },
    { w: 'DULCE', h: 'Sabor del azúcar' },
    { w: 'BRAVO', h: 'Valiente o furioso' },
    { w: 'CLIMA', h: 'Tiempo atmosférico' },
    { w: 'METRO', h: 'Tren subterráneo o medida' },
    { w: 'PLAZA', h: 'Espacio abierto en la ciudad' },
    { w: 'GENIO', h: 'Persona muy inteligente' },
    { w: 'VELOZ', h: 'Que va muy rápido' },
    { w: 'FLUJO', h: 'Movimiento continuo' },
    { w: 'PULSO', h: 'Latido del corazón' },
    { w: 'NORTE', h: 'Punto cardinal superior' },
    { w: 'CHILE', h: 'País o ají picante' },
    { w: 'ARENA', h: 'Granos finos del desierto' },
    { w: 'MONTE', h: 'Elevación natural del terreno' },
    { w: 'PARED', h: 'Muro de una habitación' },
    { w: 'SABOR', h: 'Sensación al probar comida' },
    { w: 'RITMO', h: 'Compás de una canción' },
    { w: 'FONDO', h: 'La parte más profunda' },
    { w: 'GRITO', h: 'Voz muy fuerte' },
    { w: 'PUNTO', h: 'Marca final o anotación' },
    { w: 'PASEO', h: 'Caminata tranquila' },
    { w: 'GLOBO', h: 'Se infla con aire o helio' },
    { w: 'LIMON', h: 'Cítrico ácido y verde' },
    { w: 'TEXTO', h: 'Conjunto de palabras escritas' },
    { w: 'BANDA', h: 'Grupo musical' },
    { w: 'COSTA', h: 'Orilla del mar' },
    { w: 'HUEVO', h: 'Lo ponen las aves' },
    { w: 'FRUTA', h: 'Alimento dulce natural' },
    { w: 'METAL', h: 'Material duro y conductor' },
    { w: 'ZORRO', h: 'Animal astuto de cola larga' },
    { w: 'AREPA', h: 'Clásico venezolano de maíz' },
    { w: 'TIGRE', h: 'Gran felino rayado' },
    { w: 'CLAVO', h: 'Pieza metálica que se martilla' },
    { w: 'BARRO', h: 'Mezcla húmeda de tierra y agua' },
    { w: 'PISTA', h: 'Indicio o circuito de carreras' },
    { w: 'SALTO', h: 'Impulso para elevarse del suelo' },
    { w: 'BRISA', h: 'Viento suave y refrescante' },
    { w: 'CORAL', h: 'Arrecife marino lleno de vida' },
    { w: 'DRAMA', h: 'Historia teatral intensa' },
    { w: 'FAROL', h: 'Lámpara callejera o engaño' },
    { w: 'GRANO', h: 'Semilla pequeña como el café' },
    { w: 'HIELO', h: 'Agua congelada y sólida' },
    { w: 'JUEGO', h: 'Actividad divertida con reglas' },
    { w: 'LUCES', h: 'Iluminan la ciudad de noche' },
    { w: 'MAGIA', h: 'Trucos e ilusiones asombrosas' },
    { w: 'NOBLE', h: 'Persona de gran corazón u honor' },
    { w: 'OPERA', h: 'Teatro cantado con orquesta' },
    { w: 'PERLA', h: 'Joya nacida dentro de una ostra' },
    { w: 'REINA', h: 'Soberana o pieza más fuerte' },
    { w: 'SIGNO', h: 'Símbolo o señal con significado' },
    { w: 'TANGO', h: 'Baile apasionado del Río de la Plata' },
    { w: 'UNION', h: 'Alianza firme entre personas' },
    { w: 'VAPOR', h: 'Agua convertida en gas caliente' },
    { w: 'YEGUA', h: 'Hembra del caballo' },
    { w: 'CAÑON', h: 'Garganta profunda o arma antigua' },
    { w: 'BOTON', h: 'Se pulsa para activar algo' },
    { w: 'DISCO', h: 'Grabación musical o figura circular' },
    { w: 'EXITO', h: 'Logro alcanzado tras esforzarse' },
    { w: 'FAUNA', h: 'Conjunto de animales de una región' },
    { w: 'GENTE', h: 'Grupo de personas reunidas' },
    { w: 'HONOR', h: 'Respeto y orgullo ganado' },
    { w: 'IDEAL', h: 'Perfecto o modelo a seguir' },
    { w: 'LAPIZ', h: 'Sirve para escribir y dibujar' },
    { w: 'MUSEO', h: 'Edificio donde se exhibe arte' },
    { w: 'NUBES', h: 'Flotan blancas en el cielo' },
    { w: 'OLIVA', h: 'Fruto del que sale buen aceite' },
    { w: 'POLVO', h: 'Partículas finas sobre muebles' },
    { w: 'ROBLE', h: 'Árbol grande de madera muy dura' },
    { w: 'SAUNA', h: 'Baño caliente de vapor' },
    { w: 'TRONO', h: 'Asiento oficial de un rey' }
  ];

  const GAMBLING_WORDS = [
    { w: 'POKER', h: '🎰 Juego rey de cartas y faroles' },
    { w: 'BLUFF', h: '🃏 Engañar con una mano débil' },
    { w: 'CUOTA', h: '📈 Multiplicador de una apuesta deportiva' },
    { w: 'PARLAY', h: '🎟️ Apuesta combinada de varios picks' },
    { w: 'ALLIN', h: '💥 Meter todas tus fichas al centro' },
    { w: 'BANCA', h: '🏦 La casa contra la que juegas' },
    { w: 'FICHA', h: '🪙 Moneda de plástico del casino' },
    { w: 'DADOS', h: '🎲 Cubos de 6 caras en la mesa' },
    { w: 'SLOTS', h: '🍒 Máquinas tragamonedas' },
    { w: 'RIVER', h: '🌊 Quinta y última carta comunitaria' },
    { w: 'FLUSH', h: '♠️ Cinco cartas del mismo palo' },
    { w: 'RAISE', h: '⬆️ Subir la apuesta en la mesa' },
    { w: 'SPLIT', h: '✂️ Dividir par en Blackjack' },
    { w: 'BINGO', h: '🎱 Cartón con números cantados' },
    { w: 'CASINO', h: '🏛️ Templo de ruletas y cartas' },
    { w: 'RULETA', h: '🎡 Rueda giratoria roja y negra' },
    { w: 'DEALER', h: '🤵 Quien reparte las cartas' },
    { w: 'JACKPOT', h: '💰 Premio mayor acumulado' },
    { w: 'MOMIO', h: '📊 Nombre latino de la cuota deportiva' },
    { w: 'BONOS', h: '🎁 Saldo extra promocional' },
    { w: 'VEGAS', h: '🌆 Capital mundial del juego' },
    { w: 'CRAPS', h: '🎲 Clásico juego de dados de casino' },
    { w: 'SHARK', h: '🦈 Jugador profesional que caza novatos' },
    { w: 'WHALE', h: '🐋 Apostador de montos gigantes' },
    { w: 'STAKES', h: '💵 Nivel de dinero en la mesa' },
    { w: 'COMBO', h: '🔗 Varias selecciones en un ticket' },
    { w: 'SALDO', h: '💳 Dinero disponible para apostar' },
    { w: 'PREMIO', h: '🏆 Lo que cobras al acertar' },
    { w: 'SUERTE', h: '🍀 Factor de azar indispensable' },
    { w: 'DOBLE', h: '✌️ Duplicar tu apuesta en Blackjack' },
    { w: 'TRIOS', h: '3️⃣ Tres cartas del mismo valor' },
    { w: 'COLOR', h: '♥️ Jugada de 5 cartas del mismo palo' },
    { w: 'LINEA', h: '📏 Hándicap o total de puntos del partido' },
    { w: 'GANAR', h: '✅ Objetivo de cada ticket' },
    { w: 'MESAS', h: '🟩 Donde se juega póker o baccarat' },
    { w: 'REYES', h: '👑 Pareja alta (KK) en póker' },
    { w: 'OVER', h: '📈 Apostar a más goles o puntos' },
    { w: 'UNDER', h: '📉 Apostar a menos goles o puntos' },
    { w: 'TILT', h: '😡 Jugar molesto tras una mala racha' },
    { w: 'RAKE', h: '💸 Comisión que cobra la casa' },
    { w: 'BOTES', h: '🏆 Pozos acumulados en cada mano' },
    { w: 'NAIPE', h: '🃏 Carta individual de la baraja' },
    { w: 'CIEGA', h: '👀 Apuesta obligatoria antes del flop' },
    { w: 'RONDA', h: '🔄 Cada vuelta de apuestas en mesa' },
    { w: 'CHECK', h: '✋ Pasar turno sin apostar extra' },
    { w: 'STAKE', h: '💵 Monto arriesgado en una jugada' },
    { w: 'GIROS', h: '🎡 Vueltas gratis en tragamonedas' },
    { w: 'PARES', h: '👯 Dos cartas del mismo valor' },
    { w: 'MONTO', h: '💰 Cantidad exacta de tu apuesta' },
    { w: 'JOKER', h: '🤡 Comodín salvador de la baraja' },
    { w: 'AZAR', h: '🎲 Factor impredecible del juego' },
    { w: 'GOLPE', h: '💥 Racha inesperada de suerte' },
    { w: 'PAUSA', h: '⏸️ Descanso entre manos de torneo' },
    { w: 'TABLA', h: '📊 Clasificación de premios y puntos' },
    { w: 'PISTA', h: '🐎 Circuito del hipódromo' },
    { w: 'CAJAS', h: '💼 Compras de fichas en la mesa' }
  ];

  const NORMAL_WORDS_EN = [
    { w: 'APPLE', h: 'Crisp red or green fruit' },
    { w: 'BEACH', h: 'Sand, sun, and ocean waves' },
    { w: 'WORLD', h: 'The planet we live on' },
    { w: 'FLAME', h: 'Hot glowing tongue of fire' },
    { w: 'NIGHT', h: 'When the stars and moon appear' },
    { w: 'TIGER', h: 'Large striped wild cat' },
    { w: 'CLOCK', h: 'Tells hours and minutes' },
    { w: 'PIANO', h: 'Musical instrument with keys' },
    { w: 'DREAM', h: 'Stories your mind creates asleep' },
    { w: 'CLOUD', h: 'Floats high in the sky' },
    { w: 'STORM', h: 'Heavy rain, wind, and thunder' },
    { w: 'BREAD', h: 'Baked loaf made from flour' },
    { w: 'CROWN', h: 'Worn by kings and queens' },
    { w: 'SPARK', h: 'Tiny bright flash of fire' },
    { w: 'TRAIN', h: 'Rides on steel railway tracks' },
    { w: 'OCEAN', h: 'Vast body of salt water' },
    { w: 'PLANT', h: 'Grows with roots and leaves' },
    { w: 'LIGHT', h: 'Brightens a dark room' },
    { w: 'MUSIC', h: 'Melody, rhythm, and harmony' },
    { w: 'SMILE', h: 'Happy expression on your face' },
    { w: 'RIVER', h: 'Flowing stream of fresh water' },
    { w: 'STONE', h: 'Hard piece of natural rock' },
    { w: 'GHOST', h: 'Spooky translucent spirit' },
    { w: 'MAGIC', h: 'Illusions and wizardry' },
    { w: 'CHESS', h: 'Classic 64-square strategy game' },
    { w: 'EARTH', h: 'Third planet from the sun' },
    { w: 'FRUIT', h: 'Sweet natural snack from trees' },
    { w: 'GLASS', h: 'Clear material used for windows' },
    { w: 'HEART', h: 'Pumps blood through your body' },
    { w: 'HOUSE', h: 'Building where people live' },
    { w: 'LEMON', h: 'Sour yellow citrus fruit' },
    { w: 'MONEY', h: 'Coins and bills used to pay' },
    { w: 'PEACE', h: 'Calm and absence of conflict' },
    { w: 'PRIZE', h: 'Reward for winning a contest' },
    { w: 'QUEEN', h: 'Female monarch or chess piece' },
    { w: 'ROBOT', h: 'Programmable smart machine' },
    { w: 'SHARK', h: 'Fierce ocean predator with fins' },
    { w: 'SPACE', h: 'Infinite cosmos beyond Earth' },
    { w: 'SUGAR', h: 'Sweet white crystals in baking' },
    { w: 'SWING', h: 'Hanging seat in a playground' },
    { w: 'TOWER', h: 'Very tall narrow building' },
    { w: 'VOICE', h: 'Sound made when speaking' },
    { w: 'WATER', h: 'Essential clear liquid of life' },
    { w: 'WHALE', h: 'Largest mammal in the sea' },
    { w: 'ZEBRA', h: 'African horse with black stripes' },
    { w: 'BRAVE', h: 'Fearless in the face of danger' },
    { w: 'CORAL', h: 'Colorful underwater reef structure' },
    { w: 'DANCE', h: 'Moving rhythmically to music' },
    { w: 'EAGLE', h: 'Majestic soaring bird of prey' },
    { w: 'FROST', h: 'Thin layer of icy crystals' },
    { w: 'GIANT', h: 'Enormous mythical figure' },
    { w: 'HONEY', h: 'Golden nectar made by bees' },
    { w: 'IVORY', h: 'Creamy white piano key color' },
    { w: 'JOKER', h: 'Wild card with a jesters hat' },
    { w: 'KNIFE', h: 'Sharp kitchen cutting tool' },
    { w: 'LASER', h: 'Focused beam of bright light' },
    { w: 'MANGO', h: 'Juicy sweet tropical fruit' },
    { w: 'NOBLE', h: 'Honorable and high-minded' },
    { w: 'OLIVE', h: 'Mediterranean fruit for oil' },
    { w: 'PEARL', h: 'Lustrous gem from an oyster' },
    { w: 'QUART', h: 'Liquid measurement unit' },
    { w: 'RADAR', h: 'Detects planes using radio waves' },
    { w: 'SOLAR', h: 'Powered by the sun' },
    { w: 'TANGO', h: 'Passionate partner dance' },
    { w: 'UNITY', h: 'Standing strong together as one' },
    { w: 'VAPOR', h: 'Steam rising into the air' },
    { w: 'WHEEL', h: 'Round invention that rolls' },
    { w: 'YACHT', h: 'Luxury sailing boat' },
    { w: 'ACORN', h: 'Small nut that grows an oak' },
    { w: 'BRICK', h: 'Baked clay block for walls' }
  ];

  const GAMBLING_WORDS_EN = [
    { w: 'POKER', h: '🎰 Classic card game of bluffs and bets' },
    { w: 'BLUFF', h: '🃏 Pretending to hold a stronger hand' },
    { w: 'PARLAY', h: '🎟️ Multi-leg combined sports bet' },
    { w: 'ALLIN', h: '💥 Pushing every chip into the pot' },
    { w: 'CHIPS', h: '🪙 Casino tokens used for wagering' },
    { w: 'CRAPS', h: '🎲 Fast-paced casino dice table game' },
    { w: 'SLOTS', h: '🍒 Spinning reel jackpot machines' },
    { w: 'RIVER', h: '🌊 Fifth and final community card' },
    { w: 'FLUSH', h: '♠️ Five cards of the exact same suit' },
    { w: 'RAISE', h: '⬆️ Increasing the current table bet' },
    { w: 'SPLIT', h: '✂️ Dividing a pair in Blackjack' },
    { w: 'BINGO', h: '🎱 Numbered card game called aloud' },
    { w: 'CASINO', h: '🏛️ House of tables, cards, and wheels' },
    { w: 'DEALER', h: '🤵 Person who deals cards at the table' },
    { w: 'JACKPOT', h: '💰 Massive top prize payout' },
    { w: 'VEGAS', h: '🌆 World capital of casinos and shows' },
    { w: 'SHARK', h: '🦈 Skilled pro hunting casual players' },
    { w: 'WHALE', h: '🐋 Ultra high-roller VIP bettor' },
    { w: 'STAKES', h: '💵 Size of the bets at a table' },
    { w: 'WAGER', h: '🎯 Formal word for placing a bet' },
    { w: 'HOUSE', h: '🏦 The casino you are playing against' },
    { w: 'SPREAD', h: '📏 Point handicap line in sports betting' },
    { w: 'OVER', h: '📈 Betting total score goes higher' },
    { w: 'UNDER', h: '📉 Betting total score stays lower' },
    { w: 'TILT', h: '😡 Playing emotionally after a bad beat' },
    { w: 'RAKE', h: '💸 Small pot fee taken by the room' },
    { w: 'CHECK', h: '✋ Passing action with no bet to call' },
    { w: 'BLIND', h: '👀 Forced pre-flop bet in Holdem' },
    { w: 'JUICE', h: '⚡ Sportsbook vig or commission' },
    { w: 'ROYAL', h: '👑 Highest possible poker hand (A-K-Q-J-10)' },
    { w: 'BONUS', h: '🎁 Promo bankroll boost or free spins' },
    { w: 'STAKE', h: '💵 Amount risked on a single bet' },
    { w: 'DEALT', h: '🃏 Handed cards by the dealer' },
    { w: 'LUCKY', h: '🍀 Blessed by fortune at the table' },
    { w: 'SCORE', h: '📊 Final game tally deciding bets' },
    { w: 'VALUE', h: '💎 Bet priced better than true odds' },
    { w: 'LIMIT', h: '🚧 Maximum bet allowed on a table' },
    { w: 'REBUY', h: '🔄 Reloading chips after busting out' },
    { w: 'PAIRS', h: '👯 Two matching cards in your hand' },
    { w: 'WHEEL', h: '🎡 Roulette spinner with 37 pockets' },
    { w: 'GRIND', h: '⚙️ Playing steady long poker sessions' },
    { w: 'SEVEN', h: '7️⃣ Iconic lucky number on dice & slots' }
  ];

  const EXTRA_BANKS = {
    es: {
      normal: {
        7: [
          { w: 'PLANETA', h: 'Cuerpo celeste que orbita una estrella' },
          { w: 'VENTANA', h: 'Abertura con vidrio en la pared' },
          { w: 'MONTAÑA', h: 'Gran elevación natural del terreno' },
          { w: 'BOTELLA', h: 'Recipiente para guardar líquidos' },
          { w: 'NARANJA', h: 'Fruta cítrica dulce y color' },
          { w: 'CORAZON', h: 'Órgano que bombea la sangre' },
          { w: 'FAMILIA', h: 'Padres, hijos y seres queridos' },
          { w: 'TESOROS', h: 'Cofres llenos de oro y joyas' },
          { w: 'CEREBRO', h: 'Órgano principal del pensamiento' },
          { w: 'PALACIO', h: 'Residencia gigante de reyes' },
          { w: 'ESPEJOS', h: 'Superficies donde ves tu reflejo' },
          { w: 'SONRISA', h: 'Gesto alegre de la boca' },
          { w: 'PINTURA', h: 'Arte de crear cuadros con color' },
          { w: 'CULTURA', h: 'Tradiciones y arte de un pueblo' },
          { w: 'DESTINO', h: 'Lugar al que llegas en un viaje' },
          { w: 'CAMPEON', h: 'Quien gana el primer lugar' },
          { w: 'ESTADIO', h: 'Gran recinto para deportes' },
          { w: 'CABALLO', h: 'Animal veloz que se monta' },
          { w: 'TORTUGA', h: 'Reptil lento con caparazón' },
          { w: 'BALLENA', h: 'El mamífero más grande del mar' },
          { w: 'CANGURO', h: 'Animal australiano que salta' },
          { w: 'TIBURON', h: 'Depredador marino con aleta' },
          { w: 'MANZANA', h: 'Fruta roja o verde muy común' },
          { w: 'ESCUELA', h: 'Lugar donde estudian los niños' },
          { w: 'AMISTAD', h: 'Afecto sincero entre amigos' },
          { w: 'GALAXIA', h: 'Conjunto enorme de estrellas' },
          { w: 'BRUJULA', h: 'Marca siempre el norte magnético' },
          { w: 'CASCADA', h: 'Caída natural de agua en montaña' },
          { w: 'PALMERA', h: 'Árbol tropical de playas y cocos' },
          { w: 'COMEDOR', h: 'Lugar de la casa donde se come' },
          { w: 'MUSICAL', h: 'Obra de teatro con canciones' },
          { w: 'CAFETAL', h: 'Plantación de granos de café' },
          { w: 'HORIZON', h: 'Línea lejana del cielo' },
          { w: 'ALQUILA', h: 'Renta una casa o vehículo' },
          { w: 'TESLAJE', h: 'Medida de campo magnético' },
          { w: 'CAMINOS', h: 'Senderos que unen pueblos' },
          { w: 'PUERTOS', h: 'Donde atracan barcos mercantes' },
          { w: 'SOLARES', h: 'Relacionados con la energía del sol' },
          { w: 'JARDINE', h: 'skip' }
        ].filter((e) => e.h !== 'skip' && e.w !== 'HORIZON' && e.w !== 'ALQUILA' && e.w !== 'TESLAJE'),
        10: [
          { w: 'ASTRONAUTA', h: 'Viajero profesional del espacio' },
          { w: 'TELEVISION', h: 'Pantalla para ver canales y series' },
          { w: 'COMPUTADOR', h: 'Máquina electrónica para trabajar' },
          { w: 'BICICLETAS', h: 'Vehículos de dos ruedas a pedal' },
          { w: 'CHOCOLATES', h: 'Dulces hechos a base de cacao' },
          { w: 'DINOSAURIO', h: 'Reptil gigante de la prehistoria' },
          { w: 'ESTUDIANTE', h: 'Persona que asiste a clases' },
          { w: 'PRESIDENTE', h: 'Jefe de Estado de un país' },
          { w: 'CARPINTERO', h: 'Artesano que trabaja la madera' },
          { w: 'ARQUITECTO', h: 'Diseña edificios y ciudades' },
          { w: 'PERIODISTA', h: 'Investiga y publica noticias' },
          { w: 'MATEMATICA', h: 'Ciencia de los números y fórmulas' },
          { w: 'LITERATURA', h: 'Arte de la escritura y novelas' },
          { w: 'TECNOLOGIA', h: 'Innovación, software y máquinas' },
          { w: 'NATURALEZA', h: 'Bosques, ríos, fauna y flora' },
          { w: 'VACACIONES', h: 'Días libres para descansar y viajar' },
          { w: 'AVENTURERO', h: 'Explorador amante del riesgo' },
          { w: 'FOTOGRAFIA', h: 'Arte de capturar imágenes con cámara' },
          { w: 'AEROPUERTO', h: 'Terminal donde despegan aviones' },
          { w: 'BIBLIOTECA', h: 'Lugar lleno de libros para leer' },
          { w: 'CALENDARIO', h: 'Muestra los días y meses del año' },
          { w: 'CONTINENTE', h: 'Gran masa de tierra como América' },
          { w: 'MARAVILLAS', h: 'Obras o paisajes sorprendentes' },
          { w: 'HORIZONTES', h: 'Líneas lejanas entre cielo y mar' },
          { w: 'SUBMARINOS', h: 'Naves que exploran el fondo marino' },
          { w: 'TELESCOPIO', h: 'Instrumento para observar astros' },
          { w: 'ELECTRICAS', h: 'Que funcionan con electricidad' },
          { w: 'RESTAURANT', h: 'Local donde sirven comidas' },
          { w: 'PRIMAVERAS', h: 'Estaciones llenas de flores' },
          { w: 'ESCALADORA', h: 'Deportista que sube montañas' },
          { w: 'UNIVERSIDA', h: 'skip' }
        ].filter((e) => e.h !== 'skip'),
      },
      gambling: {
        7: [
          { w: 'JACKPOT', h: '💰 Premio mayor acumulado' },
          { w: 'APUESTA', h: '🎟️ Dinero que arriesgas a un resultado' },
          { w: 'RULETAS', h: '🎡 Ruedas giratorias rojas y negras' },
          { w: 'CASINOS', h: '🏛️ Templos de cartas y tragamonedas' },
          { w: 'CRUPIER', h: '🤵 Quien dirige la mesa y reparte' },
          { w: 'LOTERIA', h: '🎱 Sorteo de números con premio' },
          { w: 'FORTUNA', h: '🍀 Gran riqueza o golpe de suerte' },
          { w: 'TORNEOS', h: '🏆 Competencias de póker por rondas' },
          { w: 'PREMIOS', h: '💵 Lo que cobras al acertar' },
          { w: 'BOLETOS', h: '🎫 Tickets sellados con tus picks' },
          { w: 'JUGADAS', h: '🃏 Movimientos clave en la mesa' },
          { w: 'GANADOR', h: '🥇 Quien se lleva el bote final' },
          { w: 'SORTEOS', h: '🎲 Elección al azar de ganadores' },
          { w: 'EMPATES', h: '🤝 Resultado igualado en el marcador' },
          { w: 'VENTAJA', h: '📈 Margen a favor de la casa o jugador' },
          { w: 'RETIROS', h: '🏦 Sacar tus ganancias al banco' },
          { w: 'TICKETS', h: '🧾 Comprobantes de apuestas deportivas' },
          { w: 'PARLAYS', h: '🔗 Combinadas de varios partidos' },
          { w: 'DEALERS', h: '♠️ Repartidores oficiales de mesa' },
          { w: 'CAJEROS', h: '💳 Donde cambias fichas por efectivo' }
        ],
        10: [
          { w: 'BLACKJACKS', h: '🃏 Manos perfectas de 21 puntos' },
          { w: 'COMBINADAS', h: '🎟️ Varios picks unidos en un ticket' },
          { w: 'PRONOSTICO', h: '📊 Predicción antes del partido' },
          { w: 'RESULTADOS', h: '✅ Marcadores finales que definen pagos' },
          { w: 'MARCADORES', h: '⚽ Goles o puntos exactos del juego' },
          { w: 'RECOMPENSA', h: '🎁 Beneficio por fidelidad o victoria' },
          { w: 'MILLONARIO', h: '💰 Quien pega un jackpot gigante' },
          { w: 'ACUMULADOS', h: '🔥 Pozos que crecen cada ronda' },
          { w: 'DESEMPATES', h: '⏱️ Tiempo extra o ronda decisiva' },
          { w: 'APOSTANTES', h: '🎯 Jugadores que meten sus picks' },
          { w: 'DIVIDENDOS', h: '📈 Pagos proporcionales por acierto' },
          { w: 'COTIZACION', h: '📉 Valor o momio de un equipo' },
          { w: 'ESTRATEGIA', h: '🧠 Plan matemático para vencer la mesa' },
          { w: 'BONIFICADO', h: '✨ Saldo extra con promo activa' },
          { w: 'COMPETIDOR', h: '🥊 Rival directo en el torneo' },
          { w: 'PLATAFORMA', h: '💻 Sitio o app donde se apuesta' }
        ]
      }
    },
    en: {
      normal: {
        7: [
          { w: 'PLANETS', h: 'Worlds orbiting around a star' },
          { w: 'RAINBOW', h: 'Seven-color arc after the rain' },
          { w: 'DIAMOND', h: 'Hardest sparkling precious gem' },
          { w: 'CAPTAIN', h: 'Leader of a ship or team' },
          { w: 'DOLPHIN', h: 'Smart playful ocean mammal' },
          { w: 'VOLCANO', h: 'Mountain that erupts hot lava' },
          { w: 'MORNING', h: 'Early part of the day at sunrise' },
          { w: 'JOURNEY', h: 'Long trip from one place to another' },
          { w: 'FREEDOM', h: 'Power to act and speak freely' },
          { w: 'MYSTERY', h: 'Secret puzzle waiting to be solved' },
          { w: 'BALANCE', h: 'Steady equilibrium without falling' },
          { w: 'CRYSTAL', h: 'Clear faceted mineral or glass' },
          { w: 'HARMONY', h: 'Pleasing blend of musical notes' },
          { w: 'KINGDOM', h: 'Realm ruled by a monarch' },
          { w: 'LANTERN', h: 'Portable glowing lamp with handle' },
          { w: 'MONSTER', h: 'Scary imaginary creature' },
          { w: 'PANTHER', h: 'Sleek dark jungle big cat' },
          { w: 'SILENCE', h: 'Complete absence of sound' },
          { w: 'THUNDER', h: 'Loud boom following lightning' },
          { w: 'VICTORY', h: 'Winning a match or battle' },
          { w: 'WARRIOR', h: 'Brave fighter in ancient tales' }
        ],
        10: [
          { w: 'ASTRONAUTS', h: 'Explorers who travel into space' },
          { w: 'BASKETBALL', h: 'Court sport played with hoops' },
          { w: 'ADVENTURER', h: 'Bold traveler seeking thrills' },
          { w: 'CHOCOLATES', h: 'Sweet treats made from cocoa' },
          { w: 'PLAYGROUND', h: 'Park area with swings and slides' },
          { w: 'EVERYTHING', h: 'All things without exception' },
          { w: 'FRIENDSHIP', h: 'Close bond between true friends' },
          { w: 'GENERATION', h: 'People born around the same era' },
          { w: 'HELICOPTER', h: 'Aircraft with spinning overhead blades' },
          { w: 'INCREDIBLE', h: 'So amazing it is hard to believe' },
          { w: 'JOURNALIST', h: 'Reporter who writes news stories' },
          { w: 'LIGHTHOUSE', h: 'Coastal tower guiding ships at night' },
          { w: 'MICROPHONE', h: 'Device that captures your voice' },
          { w: 'NEWSPAPERS', h: 'Printed daily sheets of news' },
          { w: 'PHOTOGRAPH', h: 'Picture captured with a camera' },
          { w: 'RESTAURANT', h: 'Place where chefs serve meals' },
          { w: 'STRAWBERRY', h: 'Sweet red berry with tiny seeds' },
          { w: 'TECHNOLOGY', h: 'Computers, apps, and modern science' },
          { w: 'UNIVERSITY', h: 'Higher education college campus' },
          { w: 'WATERFALLS', h: 'Rivers cascading down tall cliffs' },
          { w: 'WONDERLAND', h: 'Magical place full of marvels' }
        ]
      },
      gambling: {
        7: [
          { w: 'JACKPOT', h: '💰 Massive top prize payout' },
          { w: 'CASINOS', h: '🏛️ Houses of tables and reels' },
          { w: 'DEALERS', h: '🤵 Staff who deal cards at tables' },
          { w: 'PARLAYS', h: '🎟️ Multi-leg combined sports bets' },
          { w: 'PAYOUTS', h: '💵 Cash winnings returned to players' },
          { w: 'BETTORS', h: '🎯 People placing wagers on games' },
          { w: 'SPREADS', h: '📏 Point handicap betting lines' },
          { w: 'TICKETS', h: '🧾 Receipts for your active bets' },
          { w: 'WINNERS', h: '🏆 Players who cash their slips' },
          { w: 'SHUFFLE', h: '🔀 Mixing the deck before dealing' },
          { w: 'MATCHUP', h: '⚔️ Head-to-head game on the board' },
          { w: 'DOUBLES', h: '✌️ Two-leg combo or Blackjack move' },
          { w: 'POCKETS', h: '♠️ Your two hidden Holdem hole cards' },
          { w: 'BLUFFED', h: '🃏 Won the pot with a weak hand' },
          { w: 'RAISING', h: '⬆️ Bumping the bet size higher' },
          { w: 'FOLDING', h: '🏳️ Giving up your hand in poker' },
          { w: 'FORTUNE', h: '🍀 Huge lucky bankroll run' },
          { w: 'GAMBLER', h: '🎲 Someone who loves taking risks' },
          { w: 'BOOKIES', h: '📊 Operators taking sports wagers' },
          { w: 'NUMBERS', h: '🎱 Key values on roulette or keno' }
        ],
        10: [
          { w: 'BLACKJACKS', h: '🃏 Natural 21 hands paying 3 to 2' },
          { w: 'SPORTSBOOK', h: '🏟️ Venue or app for sports betting' },
          { w: 'HIGHROLLER', h: '🐋 VIP player betting huge stakes' },
          { w: 'BOOKMAKERS', h: '📊 Pros who set the betting odds' },
          { w: 'MULTIPLIER', h: '✨ Boosts slot or parlay payouts' },
          { w: 'TOURNAMENT', h: '🏆 Multi-table poker competition' },
          { w: 'MONEYLINES', h: '💵 Straight-up pick to win a game' },
          { w: 'STRATEGIES', h: '🧠 Math plans to beat the house' },
          { w: 'CARDPLAYER', h: '♠️ Regular grinder at poker tables' },
          { w: 'ROYALFLUSH', h: '👑 Unbeatable A-K-Q-J-10 suited' },
          { w: 'FULLHOUSES', h: '🏠 Three of a kind plus a pair' },
          { w: 'STRAIGHTUP', h: '🎡 Single-number roulette wager' },
          { w: 'HOUSEEDGES', h: '🏦 Built-in casino math advantage' },
          { w: 'ODDSMAKERS', h: '📈 Analysts pricing every matchup' },
          { w: 'WINNINGBET', h: '✅ A ticket that cashes out' },
          { w: 'SIDEWAGERS', h: '🎲 Optional extra bets on a table' }
        ]
      }
    }
  };

  const MAX_ROWS = 6;
  const KB_ROWS_ES = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫']
  ];
  const KB_ROWS_EN = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫']
  ];
  const NAME_KEYS = [
    'dg_player_name', 'catan_name', 'scrabble_name', 'gf_name',
    'cuatro_name', 'ajedrez_name', 'go_name', 'dibuja_name',
    'flota_name', 'cartas_name', 'filtro_name', 'brote_name'
  ];

  const lobbyView = document.getElementById('lobby-view');
  const gameView = document.getElementById('game-view');
  const nameInput = document.getElementById('pl-player-name');
  const modeBadge = document.getElementById('pl-mode-badge');
  const streakBadge = document.getElementById('pl-streak-badge');
  const hintPill = document.getElementById('pl-hint-pill');
  const boardEl = document.getElementById('pl-board');
  const kbEl = document.getElementById('pl-keyboard');
  const toastEl = document.getElementById('pl-toast');
  const modal = document.getElementById('pl-modal');
  const mIcon = document.getElementById('pl-m-icon');
  const mTitle = document.getElementById('pl-m-title');
  const mWord = document.getElementById('pl-m-word');
  const mSub = document.getElementById('pl-m-sub');

  let lang = localStorage.getItem('dg_palabra_lang') === 'en' ? 'en' : 'es';
  const savedLen = parseInt(localStorage.getItem('dg_palabra_len') || '5', 10);
  let selectedLen = [5, 7, 10].includes(savedLen) ? savedLen : 5;
  let mode = 'normal'; // 'normal' | 'gambling'
  let targetEntry = null;
  let targetWord = '';
  let wordLen = selectedLen;
  let guesses = [];
  let evaluations = [];
  let current = '';
  let finished = false;
  let streak = parseInt(localStorage.getItem('dg_palabra_streak') || '0', 10) || 0;
  let keyStates = {};
  let toastTimer = null;

  function syncLangUI() {
    document.querySelectorAll('[data-pl-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.plLang === lang);
    });
    document.querySelectorAll('[data-pl-len]').forEach((b) => {
      const n = parseInt(b.dataset.plLen, 10);
      b.classList.toggle('active', n === selectedLen);
      b.textContent = lang === 'en' ? `${n} letters` : `${n} letras`;
    });
    const isEn = lang === 'en';
    const nt = document.getElementById('pl-mode-normal-title');
    const ns = document.getElementById('pl-mode-normal-sub');
    const gt = document.getElementById('pl-mode-gambling-title');
    const gs = document.getElementById('pl-mode-gambling-sub');
    const bp = document.getElementById('btn-play');
    const bh = document.getElementById('btn-hint');
    const bb = document.getElementById('btn-back-lobby');
    const bn = document.getElementById('btn-modal-next');
    if (nt) nt.textContent = isEn ? 'Classic Mode' : 'Modo Normal';
    if (ns) ns.textContent = isEn ? `Classic ${selectedLen}-letter English words` : `Palabras clásicas de ${selectedLen} letras`;
    if (gt) gt.textContent = isEn ? 'Gambling Mode' : 'Modo Apuestas';
    if (gs) gs.textContent = isEn ? 'Poker, casino, odds, parlay & more' : 'Póker, casino, cuotas, parlay y más';
    if (bp) bp.textContent = isEn ? '▶ Play' : '▶ Jugar';
    if (bh) bh.textContent = isEn ? '💡 Hint' : '💡 Pista';
    if (bb) bb.textContent = isEn ? 'Exit' : 'Salir';
    if (bn) bn.textContent = isEn ? '▶ Next word' : '▶ Siguiente palabra';
  }
  syncLangUI();

  function getSavedName() {
    for (const k of NAME_KEYS) {
      const v = (localStorage.getItem(k) || '').trim();
      if (v) return v.slice(0, 22);
    }
    return '';
  }

  const initName = getSavedName();
  if (initName && nameInput) nameInput.value = initName;
  if (nameInput) {
    nameInput.addEventListener('change', () => {
      const v = nameInput.value.trim().slice(0, 22);
      if (v) localStorage.setItem('dg_player_name', v);
    });
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2000);
  }

  function normalizeWord(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[ÁÄ]/g, 'A')
      .replace(/[ÉË]/g, 'E')
      .replace(/[ÍÏ]/g, 'I')
      .replace(/[ÓÖ]/g, 'O')
      .replace(/[ÚÜ]/g, 'U')
      .replace(/[^A-ZÑ]/g, '');
  }

  function pickNextWord() {
    let bank;
    if (selectedLen === 5) {
      const raw = lang === 'en'
        ? (mode === 'gambling' ? GAMBLING_WORDS_EN : NORMAL_WORDS_EN)
        : (mode === 'gambling' ? GAMBLING_WORDS : NORMAL_WORDS);
      bank = raw.filter((e) => normalizeWord(e.w).length === 5);
    } else {
      bank = EXTRA_BANKS[lang][mode][selectedLen];
    }

    const seenKey = `dg_pl_seen_${lang}_${mode}_${selectedLen}`;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(seenKey) || '[]'); } catch { seen = []; }
    if (!Array.isArray(seen)) seen = [];

    let unseen = bank.filter((item) => !seen.includes(item.w));
    if (unseen.length === 0) {
      seen = targetEntry ? [targetEntry.w] : [];
      unseen = bank.filter((item) => !seen.includes(item.w));
      if (unseen.length === 0) unseen = bank;
    }
    const pick = unseen[Math.floor(Math.random() * unseen.length)];
    seen.push(pick.w);
    try { localStorage.setItem(seenKey, JSON.stringify(seen.slice(-bank.length))); } catch {}
    return pick;
  }

  function startRound() {
    targetEntry = pickNextWord();
    targetWord = normalizeWord(targetEntry.w);
    wordLen = targetWord.length;
    guesses = [];
    evaluations = [];
    current = '';
    finished = false;
    keyStates = {};
    modal.classList.add('hidden');
    hintPill.classList.add('hidden');
    hintPill.textContent = '';

    const flag = lang === 'en' ? '🇺🇸' : '🇪🇸';
    const modeTxt = lang === 'en'
      ? (mode === 'gambling' ? `${flag} Betting (${wordLen})` : `${flag} Classic (${wordLen})`)
      : (mode === 'gambling' ? `${flag} Apuestas (${wordLen})` : `${flag} Normal (${wordLen})`);
    modeBadge.textContent = modeTxt;
    modeBadge.classList.toggle('gambling', mode === 'gambling');
    streakBadge.textContent = lang === 'en' ? `🔥 Streak: ${streak}` : `🔥 Racha: ${streak}`;

    renderBoard();
    renderKeyboard();
  }

  function evaluateGuess(guess, answer) {
    const res = Array(answer.length).fill('absent');
    const counts = {};
    for (let i = 0; i < answer.length; i++) {
      if (guess[i] === answer[i]) {
        res[i] = 'correct';
      } else {
        counts[answer[i]] = (counts[answer[i]] || 0) + 1;
      }
    }
    for (let i = 0; i < answer.length; i++) {
      if (res[i] === 'correct') continue;
      const ch = guess[i];
      if (counts[ch] > 0) {
        res[i] = 'present';
        counts[ch] -= 1;
      }
    }
    return res;
  }

  function updateKeyState(ch, st) {
    const rank = { absent: 1, present: 2, correct: 3 };
    if (!keyStates[ch] || rank[st] > rank[keyStates[ch]]) {
      keyStates[ch] = st;
    }
  }

  function renderBoard(shakeRow = -1) {
    boardEl.innerHTML = '';
    boardEl.className = `pl-board${wordLen >= 10 ? ' len-10' : (wordLen >= 7 ? ' len-7' : '')}`;
    const sizeCls = wordLen >= 10 ? ' len-10' : (wordLen >= 7 ? ' len-7' : '');
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = document.createElement('div');
      row.className = `pl-row${r === shakeRow ? ' shake' : ''}`;
      row.style.gridTemplateColumns = `repeat(${wordLen}, 1fr)`;
      const word = r < guesses.length ? guesses[r] : (r === guesses.length ? current : '');
      const evalRow = evaluations[r] || null;
      for (let c = 0; c < wordLen; c++) {
        const tile = document.createElement('div');
        tile.className = `pl-tile${sizeCls}`;
        const ch = word[c] || '';
        tile.textContent = ch;
        if (ch && !evalRow) tile.classList.add('filled');
        if (evalRow) {
          tile.classList.add(evalRow[c]);
          tile.style.animationDelay = `${c * 90}ms`;
        }
        row.appendChild(tile);
      }
      boardEl.appendChild(row);
    }
  }

  function renderKeyboard() {
    kbEl.innerHTML = '';
    const rows = lang === 'en' ? KB_ROWS_EN : KB_ROWS_ES;
    for (const rowKeys of rows) {
      const row = document.createElement('div');
      row.className = 'pl-kb-row';
      for (const k of rowKeys) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pl-key${k.length > 1 ? ' wide' : ''}${keyStates[k] ? ` ${keyStates[k]}` : ''}`;
        btn.textContent = k === 'ENTER' ? (lang === 'en' ? 'ENTER' : 'ENVIAR') : k;
        btn.addEventListener('click', () => handleKey(k));
        row.appendChild(btn);
      }
      kbEl.appendChild(row);
    }
  }

  function reportWinToLeaderboard(attempts) {
    const pName = ((nameInput ? nameInput.value : '') || getSavedName()).trim().slice(0, 22);
    if (!pName) return Promise.resolve({ ok: false });
    localStorage.setItem('dg_player_name', pName);
    const diff = wordLen >= 10 ? 'hard' : (wordLen >= 7 ? 'medium' : 'easy');
    return fetch('/api/leaderboard/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: 'palabra', name: pName, attempts, mode, diff })
    })
      .then((r) => (r.ok ? r.json() : { ok: false }))
      .catch(() => ({ ok: false }));
  }

  function submitGuess() {
    if (finished) return;
    if (current.length < wordLen) {
      showToast(lang === 'en' ? `Type ${wordLen} letters.` : `Escribe ${wordLen} letras.`);
      renderBoard(guesses.length);
      if (window.DGSfx) window.DGSfx.error();
      return;
    }

    const ev = evaluateGuess(current, targetWord);
    guesses.push(current);
    evaluations.push(ev);
    for (let i = 0; i < wordLen; i++) updateKeyState(current[i], ev[i]);

    const won = current === targetWord;
    current = '';
    renderBoard();
    renderKeyboard();
    if (window.DGSfx) window.DGSfx.play();

    if (won) {
      finished = true;
      streak += 1;
      localStorage.setItem('dg_palabra_streak', String(streak));
      streakBadge.textContent = lang === 'en' ? `🔥 Streak: ${streak}` : `🔥 Racha: ${streak}`;
      setTimeout(() => {
        if (window.DGSfx) window.DGSfx.win();
        if (window.DGConfetti) window.DGConfetti();
        mIcon.textContent = '🏆';
        mTitle.textContent = lang === 'en'
          ? `Solved in ${guesses.length}/${MAX_ROWS}!`
          : `¡Adivinaste en ${guesses.length}/${MAX_ROWS}!`;
        mWord.textContent = targetWord;
        const baseMsg = lang === 'en'
          ? `${targetEntry.h} · Streak: ${streak}`
          : `${targetEntry.h} · Racha: ${streak}`;
        mSub.textContent = baseMsg;
        modal.classList.remove('hidden');
        reportWinToLeaderboard(guesses.length).then((res) => {
          if (res && res.ok) {
            mSub.textContent = lang === 'en'
              ? `${baseMsg} · ✅ Saved to weekly ranking`
              : `${baseMsg} · ✅ Guardado en ranking semanal`;
          }
        });
      }, wordLen * 95 + 220);
    } else if (guesses.length >= MAX_ROWS) {
      finished = true;
      streak = 0;
      localStorage.setItem('dg_palabra_streak', '0');
      streakBadge.textContent = lang === 'en' ? '🔥 Streak: 0' : '🔥 Racha: 0';
      setTimeout(() => {
        if (window.DGSfx) window.DGSfx.error();
        mIcon.textContent = '😅';
        mTitle.textContent = lang === 'en' ? 'Out of tries!' : '¡Casi! Se acabaron los intentos';
        mWord.textContent = targetWord;
        mSub.textContent = targetEntry.h;
        modal.classList.remove('hidden');
      }, wordLen * 95 + 220);
    }
  }

  function handleKey(k) {
    if (finished || gameView.classList.contains('hidden')) return;
    if (k === 'ENTER') {
      submitGuess();
    } else if (k === '⌫' || k === 'BACKSPACE') {
      current = current.slice(0, -1);
      renderBoard();
    } else if (/^[A-ZÑ]$/.test(k) && current.length < wordLen) {
      if (lang === 'en' && k === 'Ñ') return;
      current += k;
      renderBoard();
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (gameView.classList.contains('hidden')) return;
    if (e.key === 'Enter') { e.preventDefault(); handleKey('ENTER'); }
    else if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACKSPACE'); }
    else {
      const ch = normalizeWord(e.key);
      if (ch.length === 1) handleKey(ch);
    }
  });

  // Lobby & topbar buttons
  document.querySelectorAll('[data-pl-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lang = btn.dataset.plLang === 'en' ? 'en' : 'es';
      localStorage.setItem('dg_palabra_lang', lang);
      syncLangUI();
    });
  });

  document.querySelectorAll('[data-pl-len]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = parseInt(btn.dataset.plLen, 10);
      selectedLen = [5, 7, 10].includes(n) ? n : 5;
      localStorage.setItem('dg_palabra_len', String(selectedLen));
      syncLangUI();
    });
  });

  document.querySelectorAll('[data-pl-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.plMode;
      document.querySelectorAll('[data-pl-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    const v = nameInput ? nameInput.value.trim().slice(0, 22) : '';
    if (v) localStorage.setItem('dg_player_name', v);
    lobbyView.classList.add('hidden');
    gameView.classList.remove('hidden');
    startRound();
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    if (!targetEntry) return;
    hintPill.textContent = lang === 'en'
      ? `💡 Hint: ${targetEntry.h} (Starts with "${targetWord[0]}")`
      : `💡 Pista: ${targetEntry.h} (Empieza por "${targetWord[0]}")`;
    hintPill.classList.remove('hidden');
  });

  document.getElementById('btn-new').addEventListener('click', startRound);
  document.getElementById('btn-modal-next').addEventListener('click', startRound);
  const goLobby = () => {
    modal.classList.add('hidden');
    gameView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
  };
  document.getElementById('btn-back-lobby').addEventListener('click', goLobby);
  document.getElementById('btn-modal-lobby').addEventListener('click', goLobby);
})();
