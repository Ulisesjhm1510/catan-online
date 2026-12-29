'use strict';

const BOMBA_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ec4899'];

const ES_ALPHABET = 'ABCDEFGHIJLMNOPQRSTUV'.split('');
const EN_ALPHABET = 'ABCDEFGHIJKLMNOPRSTUV'.split('');

const ES_WORDS_RAW = `
agua aire alma alto amar amigo amor arbol arena arte azul bajo barco base beso bien blanco boca bola bomba borde brazo bueno
buscar cabeza cable cafe caja calle calor cama cambio camino campo canal cantar canto cara carga carne carta casa caso causa
cerca cero cielo cinco cine cita ciudad clase clave clima club coche cocina color comer comida como comprar comun conde contar
copa corazon correr corte cosa costa crecer crear crema crisis cruzar cuadro cuarto cuatro cubrir cuenta cuerpo cuidar culpa
cultura curso dado dama danza dato deber debil decir dedo dejar delante deporte derecho deseo desde destino deuda dia diario
dibujo diente diez dificil dinero dios disco doble doce dolor domingo donde dormir dos drama droga duda dulce durar duro echar
edad edificio efecto ejemplo eje ejercito elegir elemento elevar empezar empresa enano encima encontrar energia enero enfermo
enlace enorme ensayo entero entrar entre enviar epoca equipo error escala escena escuela esfuerzo espacio espalda espana espejo
esperar espuma esquina estado estar estrella estudio etapa eterno euro evento evitar exacto examen exceso exito explicar extra
facil falta fama familia famoso favor fecha feliz feria fiebre fiesta figura fila filo fin final firme fisica flor foco fondo
forma formar fortuna foto frase frente frio fruta fuego fuente fuera fuerte fuerza fuga fumar funcion futbol futuro gafas gala
ganar gana garaje gas gastar gato gente gesto gigante girar giro globo gloria golpe gordo gorra gota gozar gracia grado gran
grande grano grasa grave grieta gris grito grupo guante guapo guardar guerra guia guiar guitarra gusto haber hablar hacer hada
hallar hambre harina hasta hay hecho helado herida hermano heroe hierro hija hijo hilo himno historia hogar hoja hola hombre
hombro hondo honor hora hormiga horno hospital hotel hoy hueco huella hueso huevo huir humano humedo humo humor hundir idea
ideal idioma iglesia igual imagen iman imitar impacto imperio imponer importar imposible incluir indicar indice indio industria
infierno infinito informar ingenio inicio inmune inocente insecto insistir instante instituto intentar interes interior interno
invierno invitar ir isla izquierda jabon jamas jamon jardin jarra jaula jefe jersey joven joya juego jueves juez jugar jugo
juguete juicio julio junio junta juntar junto jurar justo juventud kilo kilometro labio labor lado ladrar ladron lago lagrima
lana lanza lanzar largo lastima lata lateral lavar lazo leal leccion leche lector lectura leer legal legua lejano lejos lengua
lento leon letra levantar ley leyenda liberar libertad libre libro lider lidiar lienzo liga ligero lima limite limon limpio
linea lino lio liquido lira lirio lista listo litro llama llamar llano llanta llave llegar llenar lleno llevar llorar llover
lluvia lobo local loco lodo lograr logro loma lomo lona longitud lote lucha luchar luego lugar lujo luna lunes lupa luz madera
madre maduro maestro magia magico mago maiz majestad mal maldad maleta malo mama mancha mandar mando manejar manga mango mania
mano manta mantener manto manzana mapa maquina mar maravilla marca marcar marcha marchar marco marea mareo marfil margen marido
marina marino mariposa marmol marron martes martillo marzo mas masa mascara mascota masivo matar materia maternal matiz matriz
maximo mayo mayor mayoria mazo mecanico medalla media mediar medicina medico medida medir medio meditar mejilla mejor mejora
melodia melon memoria menor menos mensaje mente mentir mentira menu menudo mercado merced merecer merienda merito mes mesa
meta metal metano meter metodo metro mezcla mezclar miedo miel miembro mientras miercoles miga mil milagro militar milla millon
mimar mina mineral minimo ministro minuto mio mirar misa miseria misil mismo misterio mitad mito mixto mochila moda modelo
moderno modesto modo modulo mojar molde moler molestar molino momento moneda mono monstruo montana montar monte monton moral
morar morder moreno morir moro morro mortal mosca mostrar motivo motor mover movil mozo muchacho mucho mudar mudo mueble muela
muerte muerto muestra mugre mujer mula muleta multa mundo muneca mural muralla muro musa musculo museo musgo musica musico
muslo mutuo muy nacer nacion nacional nada nadar nadie nafta naipe naranja nariz narrar nasal nata nativo natural naturaleza
naufrago naval nave navegar navidad navio neblina necesario necesidad necio nectar negar negocio negro nene nervio neto nevar
nevera nexo nido niebla nieta nieto nieve nina nino nivel noble noche nodo nogal nomada nombre nomina nona norma normal norte
nota notar noticia notorio novato novela noveno noventa novia novio nube nublado nuca nucleo nudo nuera nueva nueve nuevo nuez
nulo numero nunca nutria nutrir oasis obedecer obispo objeto oblicuo obra obrar obrero obscuro observar obstaculo obtener obvio
ocasion oceano ochenta ocho ocio octavo octubre ocultar oculto ocupar ocurrir odiar odio oeste ofender oferta oficial oficina
oficio ofrecer ofrenda oido oir ojo ola oleada oler olfato oliva olivo olla olor olvidar olvido ombligo omitir once onda ondear
onza opaco opcion opera operar opinar opinion opio oponer oportuno opuesto oracion orador oral orar orbita orden ordenar ordenes
ordeno oreja organico organo orgullo oriente origen original orilla oro orquesta ortiga oruga osado oscilar oscuro oso ostra
otono otorgar otro ovalo oveja overol ovillo ovni oxido oxigeno oyente pabellon pabilo pacer paciencia paciente pacto padecer
padre padrino paella pagar pagina pago pais paisaje paja pajaro pala palabra palacio paladar palanca palco palido palma palmera
palo paloma palpar pampa pan panal panda pandilla panico pano pantalla pantano panteon pantera panza papa papel paquete par
parada parado paraiso paraje paralelo parar parcela parcial pardo pared pareja pariente parir paro parpado parque parra parrafo
parrilla parte partir parto pasa pasaje pasajero pasar pascua pase pasear paseo pasion pasivo paso pasta pastel pastilla pasto
pastor pata patada patata patear patente paterno patin patio pato patria patron pausa pauta pava pavo payaso paz peaje peatonal
peca pecado pecar pecho pedal pedazo pedir pedo pegar peinar peine pelar pelea pelear pelicula pelo pelota peluca pena penal
penar pendulo penetrar peninsula pensar pension peon peor pepino pequeno pera percibir perder perdon perecer pereza perfil
perfume perico peligro periodo perla permitir pero perro perseguir persona persuadir pertenecer pesa pesado pesar pesca pescar
pescado pesimo peso pestana peste petalo peticion petroleo pez pezon piadoso piano piar pica picante picar pico pie piedad
piedra piel pierna pieza pijama pila pilar pildora piloto pimienta pimiento pino pinta pintar pintor pintura pinza pina piojo
pipa pique piragua piramide pirata pisada pisar piscina piso pista pistola pita pitar pito pivot pizarra pizza placa placer
plaga plan plana plancha planeta plano planta plantar plata platano platea platillo plato playa plaza plazo plebe plegar pleno
pleito pliego plomo pluma plural poblado poblar pobre poco podar poder podrido poema poesia poeta poker polar polea policia
polilla poliza pollo polo polvo pomada pomo pomelo pompa ponche poner poncho poniente ponton popa popular porcion pordiosero
porfia porque porra porta portal portar porte portero portico posada posar pose poseer posesion posible posicion poso posta
poste posterior postre postura potable potaje potencia potente potro pozo practica practicar prado pradera precio precioso
preciso predicar predio preferir pregunta preguntar premio prenda prender prensa preocupar preparar presa presencia presente
presidir presion preso prestar prestigio presumir pretender previo prima primaria primaveras primero primo princesa principal
principe prisa prision privado privar privilegio proa probar problema proceder proceso proclama procurar prodigio producir
producto proeza profano profeta profundo programa prohibir projimo prologo promedio promesa prometer promover pronto pronunciar
propagar propenso propicio propina propio proponer proporcion proposito prosa proseguir prospero proteccion proteger protesta
provecho proveer provenir provincia provocar proximo proyectil proyecto prudente prueba pudor pueblo puente puerco puerta
puerto pues puesto puga pugna pujar pulga pulgar pulir pulla pulmon pulpa pulpo pulsar pulso puma puna punado punal punta puntual
punzar pupila pupitre pureza puro purpura quebrar quedar queja quejarse quema quemar querer queso quien quieto quilate quimica
quince quinientos quinta quinto quitar quiza rabia rabo racha racional racion radar radiante radio rafaga raiz raja rajar ralo
rama ramal ramo rampa rana rancho rango rapido rapina rapto raqueta raro rascar rasgar rasgo raso raspar rastrillo rastro rata
ratear rato raton raudal raya rayar rayo raza razon reaccion real realce realidad realizar realeza realzar reanudar rebaja
rebajar rebanada rebano rebasar rebelde rebelion rebosar rebotar rebote rebuscar recabar recado recaer recalar recalcar recamara
recambio recargar recato recaudar recelo receta rechazar rechazo recibir recibo recien reciente recinto recio recitar reclamar
reclamo recluta recobrar recoger recomendar recompensa reconciliar reconocer recordar recorrer recortar recorte recostar recrear
recreo rectangulo recto rector recuado recuerdo recuperar recurso red redactar redimir redoble redoma redondo reducir redundar
reembolso reemplazar reemplazo referencia referir refinar reflejar reflejo reflexion reflujo reforma reformar reforzar refugio
refutar regalar regalo reganar regar regata regazo regentar regidor regimen region registrar registro regla reglamento regocijo
regresar regreso regular rehabilitar rehacer rehen rehuir rehusar reina reinar reino reir reiterar reja rejilla relacion relajar
relampago relatar relato relativo releer relegar relente relevar relevo relicario relieve religion relinchar reliquia reloj
rellenar relleno relucir rellano remachar remar rematar remate remedar remediar remedio remero remesa remiendo remision remitir
remo remojar remolacha remolcar remolino remolque remontar remorder remordimiento remoto remover remunerar renacer renal rencor
rendicion rendija rendimiento rendir renegado renegar renglon reno renombrar renombre renovacion renovar renta rentable rentar
renuncia renunciar renir reo reparar reparto repasar repaso repeler repente repentino repercutir repertorio repetir repicar
repisa replegar repleto replica replicar repollo reponer reportaje reportar reporte reposar reposo reposteria reprender represa
representar represion reprobar reprochar reproche reproducir reptil republica repudio repugnar repulsa reputacion requerir
requiebro requisito res resaca resacar resalta resaltar resarcir resbalar rescatar rescate rescindir resecar resena resenar
reserva reservar reservorio resfriado resguardar resguardo residencia residir residuo resignar resina resistir resma resolucion
resolver resonar resoplar resorte respaldo respaldar respectar respectivo respecto respetar respeto respirar resplandor responder
responsable respuesta resquicio resta restablecer restar restaurar resto restringir resucitar resultado resultar resumen resumir
resurgir retablo retador retal retama retar retardo retazar retazo retener retesar reticular retina retirar retiro reto retocar
retomar retono retoque retorcer retorica retornar retorno retozar retractar retraer retrasar retraso retratar retrato retreta
retribuir retroceder retroceso retrueno retumbar reuma reunion reunir revelar revender revendedor revenido reventar reverbero
reverencia reverendo reverso reves revestir revisar revision revista revivir revocar revolcar revolotear revolucion revolver
revuelta rey reyerta rezar rezo riachuelo riada ribera ribete rico rictus ridiculo riego rienda riesgo rifa rifar rifle rigido
rigor rija rima rimar rimbombar rincon rinda rinon rio riqueza risa risible risco risotada ristre ritmo rito ritual rival
rivalidad rizar rizo robar roble robo robot robusta robusto roca roce rociada rociar rocio rodaja rodaje rodar rodear rodeo
rodilla rodillo roedor roer rogar rojizo rojo rol rollizo rollo romance romano rombo romeria romero romo romper rompecabezas
ron roncar ronco ronda rondar ronquera ronquido ronzal ropa ropaje ropero roque rosa rosado rosal rosario rosca rosco roseta
rostro rota rotacion rotar roto rotula rotular rotulo rotundo rotura rozadura rozar rubi rubia rubio rubor rubrica rueda ruego
rugby rugido rugir rugoso ruibarbo ruido ruidoso ruin ruina ruinoso ruiseñor ruleta rulero rulo rumba rumbo rumiar rumor runa
runfla rupia ruptura rural ruse rusia rustico ruta rutina rutilar sabado sabana sabandija sabatico saber sabiduria sabio sablazo
sable sabor saborear sabroso sabueso saca sacacorchos sacapuntas sacar sacerdote saciar saciedad saco sacra sacramento sacrificio
sacro sacudida sacudir sadico saeta safiro saga sagaz sagrado sahumerio sainete sajonia sal sala salado salamandra salar salario
salazon salchicha saldar saldo salida salir saliva salitre salmo salmon salmuera salon salpicar salpicon salsa salsera saltamontes
saltar saltear salterio salto salubre salud saludable saludar saludo salva salvacion salvado salvador salvaje salvamento salvar
salvavidas salve salvia salvo sambenito samovar samurai sanar sancion sancionar sandalia sandez sandia saneamiento sanear sangrar
sangre sangria sangriento sanguijuela sanidad sano santa santiamén santidad santificar santo sana sapa sapo saque saquear
saqueo sarampion sarasa sarcasmo sarcastico sarcofago sarda sardina sargento sarmiento sarna sarpullido sarro sarta sarten sastre
satan satelite saten satira satiro satisfaccion satisfacer satisfecho saturar saturno sauce sauco sauna saurio savia saxo saxofon
saya sayo sazon sazonar sebo seca secadero secador secano secar seccion seco secrecion secreta secretario secreto secta sector
secuela secuencia secuestrar secuestro secular secundario secundar sede sedentario sedicion sediento sedimento sedoso seduccion
seducir seductor sega segador segar segmento segregacion segregar seguida seguido seguir segun segundo seguridad seguro seis
seleccion seleccionar selector selva semana semblante semblanza sembrado sembrador sembrar semejante semejanza semen semental
semestre semi semidesnudo semilla seminario semiologia semita semola senado senador senal senalar sencillo senda sendero sendos
senectud senil seno sensacion sensato sensibilidad sensible sensitivo sensor sensual sentada sentado sentar sentencia sentenciar
sentido sentimiento sentir sena senal senor senora senoria senorio senorita seo separacion separar sepelio sepia septico septimo
sepulcro sepultar sepultura sequedad sequia sequito ser serafin serenar serenata serenidad sereno serial serie seriedad serigrafia
serio sermon seron serpenteo serpiente serranía serrano serrar serrin serrucho servicial servicio servidor servidumbre servil
servilleta servir sesamo sesenta sesgar sesgo sesion seso sesta sesteo seta setecientos setenta seto seudonimo severidad severo
sevicia sexagenario sexenio sexo sexto sexual sexy siamés sibilino sicario sida sideral sidra siega siembra siempre sien ciento
sierpe sierra siervo siesta siete sifon sigilo siglo sigma significado significar signo siguiente silaba silabario silbar
silbato silbido silbo silenciar silencio silencioso silice silicio silla sillería sillon silo silueta silvestre sima simbiosis
simbolo simetria simetrico simiente simio simon simpatia simpatico simple simpleza simplificar simposio simulacro simular
simultaneo sinagoga sinceridad sincero sincretismo sincronia sincronizar sindicato sindrome sinfonia sinfonico singular siniestro
sino sinonimo sinopsis sinrazon sinsabor sintaxis sintesis sintetico sintoma sintonia sintonizar sinuoso sinusitis sion sipa
sirena sirga sirio sirviente sismico sismo sistema sistematico sistole sitiar sitio sito situacion situar sobaco sobar soberania
soberano soberbia soberbio sobornar soborno sobra sobrado sobrante sobrar sobre sobrepasar sobresalir sobrevivir sobriedad
sobrina sobrino sobrio socarron socavar sociabilidad sociable social socialismo sociedad socio sociologia socorrer socorro
soda sodio sofa sofisma sofocar soga soja sol solapa solapar solar solaz soldada soldado soldador soldadura soldar soleado soledad
solemne solemnidad soler solfa solicitar solicitud solidez solido soliloquio solista solitario sollozar sollozo solo solomillo
solsticio soltar soltero soltura solucion solucionar solventar solvente sombra sombrear sombrero sombrio someter somnolencia
son sonado sonaja sonajero sonambulo sonar sonata sonda sondar sondear sondeo soneto sonido sonoro sonreir sonrisa sonrojar sonrojo
sonsacar sonso sontuoso sopa sopapo sopera sopesar sopetón soplar soplete soplo soponcio sopor soportar soporte soprano sor sorber
sorbete sorbo sordera sordido sordo sorgo sorna sorpresa sorprender sortear sorteo sortija sosa sosegado sosegar sosiego soslayar
soslayo soso sospecha sospechar sospechoso sosten sostener sota sotana sotano soto soviet suave suavidad suavizar subalterno
subasta subastar subconsciente subdito subir subito sublevar sublime subliminal submarino suboficial subordinar subrayar subsanar
subscribir subsecuente subsidio subsistir substancia sustituir sustraer subterfugio subterraneo sutil sutileza subtitulo
suburbio subvencion subvencionar subvenir subversivo subyugar succion succionar suceder sucesion sucesivo suceso sucesor
suciedad sucinto sucio suco suculento sucumbir sucursal sud sudadera sudar sudario sudeste sudoeste sudor sudoroso sueco suegra
suegro suela sueldo suelo suelta suelto sueno suero suerte sueter suficiente sufijo sufrir sufragio sufrimiento sugerencia sugerir
sugestion suicida suicidarse suicidio suizo sujecion sujetador sujetar sujeto sulfato sulfuro sultan suma sumando sumar sumario
sumergir sumidero suministrar suministro sumision sumiso sumo suntuoso supeditado superar superavit superficie superficial superfluo
superior superioridad superlativo supermercado superponer supersticion supervisar supervisor supino suplantar suplemento
suplente suplica suplicar suplicio suplir suponer suposicion supositorio supremo supresion suprimir supuesto sur surcar surco
sureste surgimiento surgir suroeste surtidor surtir susceptible suscitar suscribir suscripcion susodicho sospechar suspender
suspension suspenso suspicacia suspicaz suspirar suspiro sustancia sustancioso sustantivo sustentar sustento sustitucion
sustituir sustituto susto sustraer susurrar susurro sutil sutileza sutura suturar suyo
`;

const EN_WORDS_RAW = `
about above actor acute admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter
among anger angle angry apart apple apply arena argue arise array aside asset audio audit avoid award aware badly baker bases
basic basis beach began begin begun being below bench billy birth black blame blind block blood board boost booth bound brain
brand bread break breed brief bring broad broke brown build built buyer cable calif carry catch cause chain chair chart chase
cheap check chest chief child china chose civil claim class clean clear click clock close coach coast could count court cover
craft crash cream crime cross crowd crown curve cycle daily dance dated dealt death debut delay depth doing doubt dozen draft
drama drawn dream dress drill drink drive drove dying eager early earth eight elite empty enemy enjoy enter entry equal error
event every exact exist extra faith false fault fiber field fifth fifty fight final first fixed flash fleet floor fluid focus
force forth forty forum found frame frank fraud fresh front fruit fully funny giant given glass globe going grace grade grand
grant grass great green gross group grown guard guess guest guide happy harry heart heavy hence henry horse hotel house human
ideal image index inner input issue japan jimmy joint jones judge known label large laser later laugh layer learn lease least
leave legal level lewis light limit links lives local logic loose lower lucky lunch lying magic major maker march maria match
maybe mayor meant media metal might minor minus mixed model money month moral motor mount mouse mouth movie music needs never
newly night noise north noted novel nurse occur ocean offer often order other ought paint panel paper party peace peter phase
phone photo piece pilot pitch place plain plane plant plate point pound power press price pride prime print prior prize proof
proud prove queen quick quiet quite radio raise range rapid ratio reach react ready refer right rival river robin roger roman
rough round route royal rural scale scene scope score sense serve seven shall shape share sharp sheet shelf shell shift shirt
shock shoot short shown sight since sixth sixty sized skill sleep slide small smart smile smith smoke solid solve sorry sound
south space spare speak speed spend spent split spoke sport staff stage stake stand start state steam steel stick still stock
stone stood store storm story strip stuck study stuff style sugar suite super sweet table taken taste taxes teach teeth terry
texas thank theft their theme there these thick thing think third those three threw throw tight times tired title today topic
total touch tough tower track trade train treat trend trial tried tries truck truly trust truth twice under undue union unity
until upper upset urban usage usual valid value video virus visit vital voice waste watch water wheel where which while white
whole whose woman women world worry worse worst worth would wound write wrong wrote yield young youth zebra anchor angle ankle
antler anvil apple apron arbor archer arctic armor aroma arrow arson asset atlas attic audio auger autumn avatar avenue awake
award aware awful axiom azure bacon badge bagel baker balance balcony ballad ballet balloon ballot bamboo banana bandage bandit
banjo banner banquet barber bargain barley barrel barrier basket bastion batch battery battle beacon beaker beam beard beast
beaver become bedroom beetle before behalf behave behind belief bellboy belong below beltway bench beneath benefit berry beside
betray better between beverage beware beyond bicycle bidder bigamy bigger bikinis billow binary binder bingo biology biplane
birch birdie birthday biscuit bishop bison bistro bitter bivalve bizarre blacken bladder blade blame blanch blanket blare blast
blaze bleach bleak bleat bleed blemish blend bless blight blind blink bliss blister blitz bloat block blonde blood bloom blossom
blotch blouse blower blubber bluebell blueprint bluff blunder blunt blurb blush board boast boatman bobbin bobcat bodice bodily
bodkin bodyguard bogey boggle bohemian boiler boisterous boldest bolster bomber bonanza bondage bonfire bongo bonnet bonsai bonus
booby bookend booklet bookmark bookcase bookworm boolean boomer boomerang booster booth booty booze border borealis boredom
borough borrow bosom bossy botany botch bother bottle bottom boudoir boulder bounce bouncy bound bounty bouquet bourbon boutique
bovine bowel bower bowling boxcar boxer boycott bracelet bracken bracket brackish brag braid brainy braise brake bramble bran
branch brandish brandy brassy bratwurst bravado brave bravo brawl brawny bray brazen breach bread breaded breadth breakable
breaker breakfast breast breath breathe breathtaking breech breed breeze breezy brethren brevity brewery bribe brick bridal bride
bridge bridle brief brigade bright brilliant brimstone brindle bring brink brisk bristle brittle broach broad broadcast broaden
broadside brocade broccoli brochure broil broken broker bronco bronze brooch brood brook broom broth brothel brother brought
browbeat brown brownie browse bruise brunch brunette brunt brush brutal brute bubble buckaroo bucket buckle buckler buckshot
buckskin buckwheat budge budget buffalo buffer buffet buffoon buggy bugle build builder building bulb bulbous bulge bulk bulky
bulldog bulldoze bullet bulletin bullion bullock bullpen bullring bullseye bully bulrush bulwark bumblebee bump bumper bumpy
bunch bundle bungalow bungle bunion bunk bunker bunny bunting buoy buoyant burden bureau burger burglar burial burlap burlesque
burly burnish burnout burrow bursar burst bury busboy bush bushel bushy business busker bust bustle busybody butcher butler
butt butter butterfly buttermilk buttock button buttress buxom buyer buzz buzzard buzzer bypass bygone byline bylaw bypass
cabana cabaret cabbage cabbie cabin cabinet cable caboose cacao cache cachet cackle cactus caddy cadence cadet cadge cadre
cafe cafeteria caffeine cagey caiman cairn cajole cake calamity calcium calculate calculus caldera calendar calf caliber calibrate
calico caliph calligrapher calling calliope callous callow calmative calorie calumny calvary calve calyx camber cambric camel
cameo camera camisole camomile camp campaign camper campfire camphor campus canal canape canard canary cancel cancer candid
candidate candle candor candy cane canine canister canker cannabis canned cannery cannibal cannon cannot canoe canon canopy
cantankerous cantata canteen canter canticle cantilever canto canton canvas canvass canyon capable capacity cape caper capillary
capital capitol capitulate capon cappuccino caprice capsize capsule captain caption captive capture carafe caramel carat caravan
caraway carbide carbine carbohydrate carbon carboy carbuncle carburetor carcass card cardigan cardinal careen career carefree
careful careless caress caret cargo caribou caricature carnage carnal carnation carnival carnivore carob carol carom carouse
carpenter carpet carriage carrier carrion carrot carry cart cartel cartilage cartoon cartridge carve cascade case cashew cashmere
casing casino cask casket cassava casserole cassette cassia cassock cast castanet castaway caste caster castigate castle castor
casual casualty catacomb catalog catalyst catapult cataract catastrophe catchup category cater caterpillar catfish cathedral
cathode catholic catkin catnap catnip catsup cattle catwalk caucus caudal caught caul cauldron cauliflower caulk causal cause
causeway caustic cauterize caution cautious cavalcade cavalier cavalry cave caveat cavern caviar cavil cavity cavort cayenne
cease cedar cede ceiling celebrate celebrity celerity celery celestial celibate cell cellar cello cellular cement cemetery cenotaph
censer censor censure census cent centaur centennial center centigrade centipede central centre century ceramic cereal cerebral
ceremony certain certify cerulean cervical cessation cession chafe chaff chagrin chain chair chaise chalet chalice chalk
challenge chamber chameleon chamois chamomile champ champagne champion chance chancel chancery chandelier chandler change
channel chant chaos chap chapel chaperon chaplain chaplet chapter char character charade charcoal charge chariot charity
charlatan charm chart charter chase chasm chassis chaste chasten chastise chat chateau chattel chatter chauffeur chauvinist
cheap cheapen cheat check checker checkmate checkup cheddar cheek cheer cheese cheetah chef chemical chemise chemistry
cheque cherish cherub chess chest chestnut chevron chew chic chicane chick chicken chicory chide chief chieftain chiffon chigger
chilblain child childhood childish chill chilly chime chimera chimney chimpanzee chin china chinchilla chink chino chintz chip
chipmunk chipper chiropody chirp chisel chit chitchat chivalry chive chloride chlorine chocolate choice choir choke choler cholera
choose chop chopper choppy choral chord chore choreography chortle chorus chosen chow chowder christen christian christmas
chromatic chrome chromosome chronic chronicle chrysalis chubby chuck chuckle chug chum chump chunk chunky church churl churn
chute chutney cicada cider cigar cilantro cinch cinder cinema cinnabar cinnamon cipher circle circuit circular circulate circumspect
circumstance circus cirque cirrus cistern citadel citation cite citizen citron citrus city civet civic civil civilian civility
clabber clack clad claim clairvoyant clam clamber clammy clamor clamp clan clandestine clang clank clap clapper claque claret
clarify clarinet clarity clash clasp class classic classify clatter clause clavichord clavicle claw clay clean cleaner cleanse
clear clearance clearing cleat cleavage cleave clef cleft clemency clench clergy cleric clerk clever cliche click client cliff
climate climax climb clinch cling clinic clink clip clipper clique cloak clobber clock clod clog cloister clone close closet
closure clot cloth clothe clothes cloud cloudy clout clove clover clown club cluck clue clump clumsy clunk cluster clutch
clutter coach coagulate coal coalesce coarse coast coat coax cobalt cobble cobra cobweb cocaine cockatoo cockle cockpit cockroach
cocktail cocoa coconut cocoon cod coddle code codex codicil codify coed coerce coexist coffee coffer coffin cog cogent cogitate
cognac cognate cognition cognomen cohabit cohere coherent cohesion cohort coif coil coin coincide coke colander cold coleslaw
colic collaborate collapse collar collate collateral colleague collect college collide collie collision collocate colloid colloquy
collude colon colonel colonial colonnade colony color colossal colt column coma comb combat combine combustible come comedian
comedy comely comet comfort comic comma command commemorate commence commend commensurate comment commerce commercial commiserate
commissar commissary commission commit committee commode commodious commodity commodore common commonwealth commotion commune
communicate communion community commute compact companion company comparable compare compartment compass compassion compatible
compatriot compel compendium compensate compete competent competition compile complacent complain complaisant complement complete
complex complexion compliant complicate complicity compliment comply component comport compose composite composition compost
composure compote compound comprehend compress comprise compromise comptroller compulsion compunction compute comrade con
concatenate concave conceal concede conceit conceive concentrate concept concern concert concession conch conciliate concise
conclave conclude concoct concord concourse concrete concubine concur concussion condemn condense condescend condiment condition
condole condom condominium condone condor conduce conduct conduit cone confabulate confection confederate confer confess confetti
confidant confide confidence confident configuration confine confirm confiscate conflagration conflict confluence conform confound
confront confuse confute congeal congenial congenital congest conglomerate congratulate congregate congress congruent conifer
conjecture conjoin conjugal conjugate conjunction conjure connect connive connoisseur connote connubial conquer conquest
conscience conscientious conscious conscript consecrate consecutive consensus consent consequence conservation conservative
conserve consider consign consist console consolidate consonant consort consortium conspicuous conspiracy conspire constable
constant constellation consternation constipate constituent constitute constrain constrict construct construe consul consult
consume consummate consumption contact contagion contain contaminate contemplate contemporary contempt contend content contest
context contiguous continent contingent continual continue contort contour contraband contract contradict contralto contraption
contrary contrast contravene contribute contrite contrive control controversy controvert contumacy contuse conundrum convalesce
convene convenient convent convention converge conversant converse convert convex convey convict convince convivial convoke
convoluted convoy convulse coo cook cookie cool coolie coop cooper cooperate coordinate coot cop cope copious copper copra
copse copulate copy coquette coral cord cordial corduroy core cork cormorant corn cornea corner cornet cornice corolla corollary
corona coronary coroner coronet corporal corporate corporation corporeal corps corpse corpulent corpuscle corral correct
correlate correspond corridor corroborate corrode corrupt corsage corsair corset cortex coruscate corvette cosine cosmetic
cosmic cosmos cost costume cosy cot cote coterie cotillion cottage cotton couch cougar cough could council counsel count
countenance counter counterfeit countermand counterpart countersign country county coupe couple coupon courage courier course
court courteous courtesy courtier courtly courtyard cousin cove covenant cover covert covet covey cow coward cower cowl
cowlick coworker coxswain coy coyote cozy crab crack crackle cradle craft crag cram cramp cranberry crane cranium crank cranny
crape crash crass crate crater cravat crave craven craw crawl crayfish crayon craze crazy creak cream crease create creature
credence credential credible credit credo credulous creed creek creel creep cremate creole crepe crescendo crescent cress crest
cretin crevasse crevice crew crib cribbage crick cricket crier crime criminal crimp crimson cringe crinkle crinoline cripple
crisis crisp crisscross criterion critic critique croak crochet crock crocodile crocus croft crone crony crook croon crop croquet
croquette cross crouch croup croupier crow crowd crown crucial crucible crucify crude cruel cruet cruise cruiser crumb crumble
crumpet crumple crunch crupper crusade crush crust crutch crux cry crypt cryptic crystal cub cubbyhole cube cubic cubicle cubit
cuckold cuckoo cucumber cud cuddle cudgel cue cuff cuisine culinary cull culminate culpable culprit cult cultivate culture culvert
cumber cumbersome cumin cumulate cumulative cumulus cuneiform cunning cup cupboard cupid cupidity cupola cupreous cur curable
curate curator curb curd curdle cure curfew curia curio curious curl curlew curmudgeon currant currency current curriculum curry
curse cursive cursory curt curtail curtain curtsey curve cushion cusp custard custody custom cut cutaneous cute cutlery cutlet
cutter cutthroat cuttlefish cyan cycle cyclone cyclops cygnet cylinder cymbal cynic cypress cyst czar
`;

const ES_DICT = new Set(ES_WORDS_RAW.trim().split(/\s+/).map((w) => w.toUpperCase()));
const EN_DICT = new Set(EN_WORDS_RAW.trim().split(/\s+/).map((w) => w.toUpperCase()));

const ES_SYLLABLES = [
  'AR', 'ER', 'OR', 'AL', 'EL', 'EN', 'AN', 'IN', 'ON', 'ES', 'OS', 'AS',
  'CA', 'CO', 'CU', 'LA', 'LE', 'LO', 'MA', 'ME', 'MI', 'MO', 'PA', 'PE',
  'PI', 'PO', 'RA', 'RE', 'RI', 'RO', 'SA', 'SE', 'SO', 'TA', 'TE', 'TI',
  'TO', 'DE', 'DO', 'DA', 'NA', 'NE', 'NO', 'PR', 'TR', 'CR', 'BR', 'GR',
  'PL', 'CL', 'FL', 'CH', 'LL', 'QU', 'NT', 'ND', 'ST', 'MP', 'MB', 'NC',
  'ADO', 'NTE', 'ION', 'ERA', 'OSO', 'ITO', 'PRE', 'CON', 'PRO', 'DES', 'PAR', 'MAR'
];

const EN_SYLLABLES = [
  'TH', 'IN', 'ER', 'AN', 'RE', 'ON', 'AT', 'EN', 'ND', 'TI', 'ES', 'OR',
  'TE', 'ED', 'IS', 'IT', 'AL', 'AR', 'ST', 'TO', 'NT', 'NG', 'SE', 'HA',
  'OU', 'LE', 'VE', 'CO', 'ME', 'DE', 'RI', 'RO', 'IC', 'NE', 'EA', 'RA',
  'CE', 'LI', 'CH', 'LL', 'BE', 'MA', 'SI', 'OM', 'UR', 'PR', 'TR', 'CR',
  'BR', 'GR', 'PL', 'CL', 'SH', 'WH', 'CK', 'ING', 'ION', 'TER', 'ENT', 'ATE',
  'EST', 'ALL', 'PRO', 'CON', 'COM', 'FOR', 'OUT', 'VER', 'MAN', 'CAR'
];

function normalizeWord(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
}

function isPlausibleWord(word, lang) {
  if (word.length < 3 || word.length > 26) return false;
  const dict = lang === 'en' ? EN_DICT : ES_DICT;
  if (dict.has(word)) return true;
  // Allow valid conjugated/derived real words while blocking keyboard mashing
  if (!/[AEIOUY]/.test(word)) return false;
  if (/(.)\1\1/.test(word)) return false; // no 3 identical letters in a row (aaa, xxx)
  if (/[BCDFGHJKLMNPQRSTVWXZ]{5,}/.test(word)) return false; // no 5+ consonants in a row
  if (/[AEIOU]{4,}/.test(word)) return false; // no 4+ vowels in a row
  return true;
}

class BombaGame {
  constructor(players, options = {}) {
    if (!Array.isArray(players) || players.length < 1 || players.length > 6) {
      throw new Error('Bomba de Palabras requiere entre 1 y 6 jugadores.');
    }
    this.lang = options.lang === 'en' ? 'en' : 'es';
    this.speed = options.speed === 'turbo' ? 'turbo' : 'normal';
    this.botLevel = ['easy', 'medium', 'hard'].includes(options.botLevel) ? options.botLevel : 'medium';

    this.alphabet = this.lang === 'en' ? EN_ALPHABET : ES_ALPHABET;
    this.players = players.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      color: p.color || BOMBA_COLORS[idx % BOMBA_COLORS.length],
      lives: 3,
      alive: true,
      wordsPlayed: 0,
      usedLetters: new Set()
    }));

    this.turnIndex = 0;
    this.round = 1;
    this.phase = 'playing'; // 'playing' | 'finished'
    this.winnerId = null;
    this.winnerName = null;
    this.usedWords = new Set();
    this.syllable = '';
    this.turnStartedAt = Date.now();
    this.turnDurationMs = this._calcTurnDurationMs();
    this.turnDeadlineAt = this.turnStartedAt + this.turnDurationMs;
    this.lastEvent = null;
    this.log = [`💣 ¡Comienza Bomba de Palabras (${this.lang === 'en' ? 'English' : 'Español'})!`];

    this._pickNextSyllable();
  }

  get currentPlayer() {
    return this.players[this.turnIndex];
  }

  _calcTurnDurationMs() {
    const base = this.speed === 'turbo' ? 7500 : 10500;
    const tighten = Math.min(3500, Math.floor((this.round - 1) / 3) * 450);
    return Math.max(5200, base - tighten);
  }

  _pushLog(text) {
    this.log.push(text);
    if (this.log.length > 50) this.log.shift();
  }

  _pickNextSyllable() {
    const pool = this.lang === 'en' ? EN_SYLLABLES : ES_SYLLABLES;
    let chosen = pool[Math.floor(Math.random() * pool.length)];
    for (let tries = 0; tries < 8; tries++) {
      const cand = pool[Math.floor(Math.random() * pool.length)];
      if (cand !== this.syllable) {
        chosen = cand;
        break;
      }
    }
    this.syllable = chosen;
    this.turnStartedAt = Date.now();
    this.turnDurationMs = this._calcTurnDurationMs();
    this.turnDeadlineAt = this.turnStartedAt + this.turnDurationMs;
  }

  _advanceToNextAlive() {
    const n = this.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (this.turnIndex + step) % n;
      if (this.players[idx].alive) {
        this.turnIndex = idx;
        this.round += 1;
        this._pickNextSyllable();
        return;
      }
    }
  }

  submitWord(playerId, rawWord) {
    if (this.phase !== 'playing') throw new Error('La partida ya terminó.');
    const player = this.currentPlayer;
    if (!player || player.id !== playerId) throw new Error('No es tu turno.');

    const word = normalizeWord(rawWord);
    if (word.length < 3) throw new Error('La palabra debe tener al menos 3 letras.');
    if (!word.includes(this.syllable)) {
      throw new Error(`Debe contener "${this.syllable}".`);
    }
    if (this.usedWords.has(word)) {
      throw new Error(`"${word}" ya se usó en esta partida.`);
    }
    if (!isPlausibleWord(word, this.lang)) {
      throw new Error(`"${word}" no parece una palabra válida.`);
    }

    this.usedWords.add(word);
    player.wordsPlayed += 1;

    // Update alphabet bonus tracker
    let healed = false;
    for (const ch of word) {
      if (this.alphabet.includes(ch)) player.usedLetters.add(ch);
    }
    if (this.alphabet.every((ch) => player.usedLetters.has(ch))) {
      player.usedLetters.clear();
      if (player.lives < 3) {
        player.lives += 1;
        healed = true;
      }
    }

    const usedSyl = this.syllable;
    this.lastEvent = {
      type: 'word',
      playerId: player.id,
      playerName: player.name,
      word,
      syllable: usedSyl,
      healed,
      at: Date.now()
    };
    this._pushLog(`✅ ${player.name}: ${word}${healed ? ' (+1 ❤️ abecedario!)' : ''}`);

    this._advanceToNextAlive();
    return { ok: true, word, healed };
  }

  explodeCurrentPlayer() {
    if (this.phase !== 'playing') return null;
    const player = this.currentPlayer;
    if (!player) return null;

    player.lives = Math.max(0, player.lives - 1);
    const eliminated = player.lives === 0;
    if (eliminated) player.alive = false;

    this.lastEvent = {
      type: 'boom',
      playerId: player.id,
      playerName: player.name,
      syllable: this.syllable,
      eliminated,
      at: Date.now()
    };
    this._pushLog(
      eliminated
        ? `💥 ¡BOOM! ${player.name} explotó y quedó eliminado.`
        : `💥 ¡BOOM! ${player.name} perdió una vida (${player.lives} ❤️).`
    );

    const alivePlayers = this.players.filter((p) => p.alive);
    if (alivePlayers.length <= 1) {
      this.phase = 'finished';
      const winner = alivePlayers[0] || null;
      this.winnerId = winner ? winner.id : null;
      this.winnerName = winner ? winner.name : null;
      if (winner) {
        this._pushLog(`🏆 ¡${winner.name} sobrevive y gana Bomba de Palabras!`);
      }
      return { finished: true, winnerId: this.winnerId };
    }

    this._advanceToNextAlive();
    return { finished: false, eliminated };
  }

  playBotTurn() {
    if (this.phase !== 'playing') return null;
    const player = this.currentPlayer;
    if (!player || !player.isBot) return null;

    // Chance bot fails to think of a word in time based on difficulty
    const failChance = this.botLevel === 'easy' ? 0.30 : this.botLevel === 'medium' ? 0.14 : 0.05;
    if (Math.random() < failChance) {
      return this.explodeCurrentPlayer();
    }

    const dict = this.lang === 'en' ? EN_DICT : ES_DICT;
    const candidates = [];
    for (const w of dict) {
      if (w.includes(this.syllable) && !this.usedWords.has(w)) {
        candidates.push(w);
        if (candidates.length >= 24) break;
      }
    }

    if (candidates.length === 0) {
      return this.explodeCurrentPlayer();
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return this.submitWord(player.id, chosen);
  }

  getStateFor(viewerId) {
    const me = this.players.find((p) => p.id === viewerId) || null;
    const cur = this.currentPlayer;
    const now = Date.now();
    return {
      phase: this.phase,
      lang: this.lang,
      speed: this.speed,
      botLevel: this.botLevel,
      round: this.round,
      syllable: this.syllable,
      currentPlayerId: cur ? cur.id : null,
      currentPlayerName: cur ? cur.name : null,
      turnDurationMs: this.turnDurationMs,
      remainingMs: Math.max(0, this.turnDeadlineAt - now),
      usedCount: this.usedWords.size,
      winnerId: this.winnerId,
      winnerName: this.winnerName,
      lastEvent: this.lastEvent,
      alphabet: this.alphabet,
      myUsedLetters: me ? Array.from(me.usedLetters) : [],
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        color: p.color,
        lives: p.lives,
        alive: p.alive,
        wordsPlayed: p.wordsPlayed
      })),
      log: this.log.slice(-30)
    };
  }
}

module.exports = {
  BombaGame,
  BOMBA_COLORS
};
