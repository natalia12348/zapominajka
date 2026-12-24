// english|spanish|tags. Slashes separate accepted synonyms.
// n = chore (people dislike it), r = done rarely, {my} and {solo} follow the subject. A dash stands for an omitted word.
const T = (name, text) => ({ name, actions: text.trim().split('\n').map((l) => { const [en, es, tags = ''] = l.trim().split('|'); return { en, es, tags }; }) });
export const THEMES = [
T('Dom', `clean the kitchen|limpiar la cocina|n
wash the dishes|lavar/fregar los platos|n
sweep the floor|barrer el suelo/piso|n
make the beds|hacer las camas|n
iron the shirts|planchar las camisas|n
tidy the living room|ordenar/recoger el salón
clean the windows|limpiar las ventanas|n
wash the clothes|lavar la ropa|n
hang up the clothes|tender/colgar la ropa|n
fix the lamp|arreglar/reparar la lámpara|r
paint the walls|pintar las paredes|r
move the furniture|mover los muebles|r
vacuum the carpet|aspirar la alfombra|n
clean the bathroom|limpiar el baño|n
change the sheets|cambiar las sábanas|n
fold the towels|doblar las toallas|n
organize the closet|organizar/ordenar el armario|r
decorate the bedroom|decorar el dormitorio/cuarto|r
look for the keys|buscar las llaves|n
throw out old papers|tirar papeles viejos|r`),
T('Kuchnia', `cook rice|cocinar arroz
make soup|hacer/preparar sopa
bake bread|hornear/hacer pan
peel the potatoes|pelar las patatas/papas|n
cut the vegetables|cortar las verduras
cook fish|cocinar pescado
make a salad|hacer/preparar una ensalada
prepare dinner|preparar/hacer la cena
have breakfast on the balcony|desayunar en el balcón
drink coffee with milk|beber/tomar café con leche
taste the sauce|probar la salsa
set the table|poner la mesa
make a chocolate cake|hacer/preparar un pastel de chocolate
make orange juice|hacer/preparar zumo/jugo de naranja
try new recipes|probar recetas nuevas
cook with garlic|cocinar con ajo
prepare lunch for everyone|preparar/hacer el almuerzo para todos
eat fruit|comer fruta
drink tea without sugar|beber/tomar té sin azúcar
clean the oven|limpiar el horno|n`),
T('Zakupy', `buy bread|comprar pan
go to the market|ir al mercado
buy fresh fruit|comprar fruta fresca
compare prices|comparar precios
look for a gift|buscar un regalo
buy clothes online|comprar ropa por/en internet
go shopping|ir de compras
try on shoes|probarse zapatos
return the jacket|devolver la chaqueta|r
pay with a card|pagar con tarjeta
write the shopping list|escribir/hacer la lista de la compra
carry heavy bags|llevar/cargar bolsas pesadas|n
buy milk and eggs|comprar leche y huevos
wait in line|hacer cola/fila|n
ask for a discount|pedir un descuento
sell old clothes|vender ropa vieja|r
spend too much money|gastar demasiado dinero|n
choose a dress|elegir/escoger un vestido
buy flowers|comprar flores
pay in cash|pagar en efectivo`),
T('Poranek', `get up early|levantarse temprano/pronto
take a shower|ducharse
brush {my} teeth|lavarse/cepillarse los dientes
wash {my} face|lavarse la cara
comb {my} hair|peinarse
get dressed quickly|vestirse rápido/rápidamente
drink a glass of water|beber/tomar un vaso de agua
have breakfast at home|desayunar en casa
stretch {my} legs|estirar las piernas
wake up without an alarm|despertarse sin alarma/despertador
wash {my} hair|lavarse el pelo/cabello
take a bath|bañarse
put on a coat|ponerse un abrigo
read the news|leer las noticias
listen to the radio|escuchar la radio
prepare breakfast|preparar/hacer el desayuno
meditate for ten minutes|meditar diez minutos
write in a journal|escribir en un diario
look in the mirror|mirarse en/al el/- espejo
get ready for work|prepararse para el trabajo|n`),
T('Rodzina', `visit my grandmother|visitar a mi abuela
call my uncle|llamar a mi tío
play with the children|jugar con los niños
help my aunt|ayudar a mi tía
look after the baby|cuidar al/del bebé
write to my niece|escribir a mi sobrina
have dinner with the family|cenar con la familia
look at old photos|mirar/ver fotos antiguas/viejas
tell stories|contar historias/cuentos
take the children to school|llevar a los niños al colegio
plan a family trip|planear/planificar un viaje familiar|r
celebrate the birthday|celebrar el cumpleaños|r
talk about the past|hablar del pasado
wait for the grandchildren|esperar a los nietos
argue about money|discutir por dinero|n
hug my grandfather|abrazar a mi abuelo
prepare a surprise|preparar una sorpresa|r
play cards with my uncle|jugar a las cartas con mi tío
teach my nephew to swim|enseñar a nadar a mi sobrino
eat at my aunt's house|comer en casa de mi tía`),
T('Przyjaciele', `go out with friends|salir con amigos
invite Carmen to dinner|invitar a Carmen a cenar
have a coffee with Diego|tomar un café con Diego
chat for hours|charlar/hablar durante horas
send a voice message|enviar/mandar un mensaje de voz
write a letter to Diego|escribir una carta a Diego
share secrets|compartir secretos
play board games|jugar a juegos de mesa
help Carmen with the move|ayudar a Carmen con la mudanza|r
make new friends|hacer amigos nuevos
laugh at the jokes|reírse de los chistes
go to the beach with Carmen|ir a la playa con Carmen
borrow books from Diego|pedir libros prestados a Diego
organize a picnic|organizar un pícnic/picnic|r
meet interesting people|conocer a gente interesante
give good advice|dar buenos consejos
tell the truth|decir la verdad
visit Diego in the hospital|visitar a Diego en el hospital
keep a secret|guardar un secreto
argue with Diego|discutir con Diego|n`),
T('Szkoła i studia', `study for the exam|estudiar para el examen|n
do the homework|hacer los deberes|n
take notes in class|tomar apuntes en clase
read in the library|leer en la biblioteca
write an essay|escribir un/una ensayo/redacción|n
ask questions in class|hacer preguntas en clase
learn the poem|aprender el poema
prepare a presentation|preparar una presentación
study math with Carmen|estudiar matemáticas con Carmen
solve difficult problems|resolver problemas difíciles
go to university|ir a la universidad
review the notes|repasar/revisar los apuntes|n
draw a map|dibujar un mapa
correct the mistakes|corregir los errores|n
work in a group|trabajar en grupo
talk to the teacher|hablar con el/la profesor/profesora
study history|estudiar historia
use the dictionary|usar/utilizar el diccionario
finish the project|terminar/acabar el proyecto
take the bus to school|tomar/coger el autobús al colegio`),
T('Praca', `answer emails|responder/contestar correos/emails|n
work from home|trabajar desde casa
talk to the boss|hablar con el/la jefe/jefa
write a report|escribir un informe|n
attend meetings|asistir a reuniones|n
look for work|buscar trabajo
help the clients|ayudar a los clientes
work late|trabajar hasta tarde|n
prepare the documents|preparar los documentos|n
start a new project|empezar/comenzar un proyecto nuevo
print the contract|imprimir el contrato|r
take a break|tomarse un descanso
eat lunch at the office|almorzar/comer en la oficina
organize the calendar|organizar el calendario
call the clients|llamar a los clientes
translate documents|traducir documentos
negotiate the salary|negociar el salario/sueldo|r
lead the team|dirigir/liderar el equipo
send the invoice|enviar/mandar la factura
learn a new skill|aprender una habilidad nueva|r`),
T('Podróże', `travel by train|viajar en tren
pack the suitcase|hacer/preparar la maleta|n
book a flight|reservar un vuelo|r
visit museums|visitar museos
take photos of the city|sacar/tomar/hacer fotos de la ciudad
learn about other cultures|aprender sobre otras culturas
travel to Mexico|viajar a México
sleep in a tent|dormir en una tienda/carpa
look at the map|mirar el mapa
travel alone|viajar {solo}
buy souvenirs|comprar recuerdos
try the local food|probar la comida local
write postcards|escribir postales
explore the old town|explorar el casco antiguo
plan the route|planear/planificar la ruta
exchange money|cambiar dinero|r
go to the airport|ir al aeropuerto
travel around Spain|viajar por España
swim in the ocean|nadar en el océano/mar
wait for the plane|esperar el/al avión|n`),
T('W mieście', `walk through the center|caminar/pasear por el centro
ask for directions|preguntar por el camino
sit in the square|sentarse en la plaza
visit the cathedral|visitar la catedral
cross the bridge|cruzar el puente
look at the shop windows|mirar los escaparates
go to the post office|ir a correos
feed the pigeons|dar de comer a las palomas
get lost in the old streets|perderse en/por las calles viejas/antiguas
eat ice cream in the park|comer/tomar helado en el parque
look for a pharmacy|buscar una farmacia
listen to street musicians|escuchar a músicos callejeros
go to the bakery|ir a la panadería
rest on a bench|descansar en un banco
go up to the tower|subir a la torre
walk by the river|caminar/pasear por/junto el/al río
visit the castle|visitar el castillo
go to the theater|ir al teatro
photograph the buildings|fotografiar los edificios
have a drink in the square|tomar algo en la plaza`),
T('Transport', `drive to work|conducir/manejar al trabajo
take the subway|tomar/coger el metro
wait for the bus|esperar el/al autobús|n
ride a bike|montar en bicicleta/bici
buy a train ticket|comprar un billete/boleto de tren
look for parking|buscar aparcamiento/estacionamiento|n
wash the car|lavar el coche/carro/auto|n
walk to the station|caminar/ir a/hasta la estación
call a taxi|llamar a/- un taxi
repair the bike|reparar/arreglar la bicicleta/bici|r
drive at night|conducir/manejar de noche|n
arrive on time|llegar a tiempo
rent a car|alquilar/rentar un coche/carro/auto|r
sleep on the train|dormir en el tren
travel by boat|viajar en barco|r
fill the tank|llenar el tanque/depósito
learn to drive|aprender a conducir/manejar
get off at the next stop|bajarse en la próxima/siguiente parada
check the schedule|revisar/consultar/mirar el horario
drive slowly|conducir/manejar despacio/lentamente`),
T('Mieszkanie', `pay the rent|pagar el alquiler|n
look for an apartment|buscar un piso/apartamento/departamento|n
talk to the neighbors|hablar con los vecinos
share a room|compartir una/la habitación
buy a sofa|comprar un sofá|r
visit the new apartment|visitar el piso/apartamento/departamento nuevo
sign the contract|firmar el contrato|r
move the boxes|mover las cajas|n
live alone|vivir {solo}
pay the electricity bill|pagar la factura de la luz|n
turn down the heating|bajar la calefacción
leave the keys with Carmen|dejar las llaves a Carmen
rent a room|alquilar una/la habitación|r
call the plumber|llamar al fontanero/plomero|n
invite the neighbors|invitar a los vecinos
renovate the kitchen|renovar/reformar la cocina|r
sleep on the sofa|dormir en el sofá
measure the room|medir la habitación|r
go up the stairs|subir las/por escaleras/las -/escaleras|n
buy a new mattress|comprar un colchón nuevo|r`),
T('Restauracja', `book a table|reservar una mesa
order seafood|pedir mariscos/marisco
eat at a restaurant|comer en un restaurante
leave a tip|dejar una propina
ask for the bill|pedir la cuenta
try the paella|probar la paella
eat without salt|comer sin sal
order the dish of the day|pedir el plato del día
drink a glass of wine|beber/tomar una copa de vino
share a dessert|compartir un postre
read the menu|leer el/la menú/carta
have dinner on the terrace|cenar en la terraza
thank the waiter|dar las gracias al camarero/mesero
order a vegetarian pizza|pedir una pizza vegetariana
eat spicy food|comer comida picante
recommend a restaurant|recomendar un restaurante
eat with chopsticks|comer con palillos
order a sandwich|pedir un bocadillo/sándwich
have dinner with Carmen|cenar con Carmen
ask for more bread|pedir más pan`),
T('Zdrowie', `go to the doctor|ir al médico/doctor|n
drink more water|beber/tomar más agua
take vitamins|tomar vitaminas
sleep eight hours|dormir ocho horas
eat more vegetables|comer más verduras
take the medicine|tomar la medicina|n
rest at home|descansar en casa
walk without shoes|caminar/andar sin zapatos
go to the dentist|ir al dentista|n
breathe deeply|respirar profundamente/hondo
eat less sugar|comer menos azúcar
make an appointment|pedir una cita/hora
buy the medicine|comprar la medicina|n
relax after work|relajarse después del trabajo
do yoga|hacer yoga
avoid stress|evitar el estrés
drink herbal tea|beber/tomar infusiones
stay in bed|quedarse en la cama
measure {my} temperature|medirse/tomarse la temperatura/fiebre
listen to {my} body|escuchar al/el cuerpo`),
T('Sport', `run in the park|correr en/por el parque
play soccer|jugar al fútbol
go to the gym|ir al gimnasio
swim in the pool|nadar en la piscina/alberca
play tennis with Diego|jugar al tenis con Diego
train with the team|entrenar con el equipo
lift weights|levantar pesas
climb the mountain|escalar/subir la montaña|r
watch the game|ver el partido
win the race|ganar la carrera|r
walk ten kilometers|caminar/andar diez kilómetros
learn to surf|aprender a surfear|r
ski in the mountains|esquiar en las montañas|r
play basketball|jugar al baloncesto/básquetbol
jump rope|saltar a la cuerda/comba
do exercises at home|hacer ejercicios/ejercicio en casa
buy new sneakers|comprar zapatillas nuevas|r
play volleyball|jugar al voleibol
row on the lake|remar en el lago
lose the game|perder el partido|n`),
T('Muzyka i taniec', `dance salsa|bailar salsa
play the guitar|tocar la guitarra
sing in the choir|cantar en el coro
learn new steps|aprender pasos nuevos
go to concerts|ir a conciertos
listen to classical music|escuchar música clásica
dance in front of the mirror|bailar delante/enfrente/frente del/al espejo
go to dance class|ir a clase/clases de baile/danza
play the piano|tocar el piano
practice the choreography|practicar/ensayar la coreografía
sing in the shower|cantar en la ducha
buy concert tickets|comprar entradas/boletos para el concierto|r
dance with Diego|bailar con Diego
write songs|escribir canciones
listen to old records|escuchar discos viejos/antiguos
rehearse with the band|ensayar con la/el banda/grupo
sing in Spanish|cantar en español
teach dance to children|enseñar danza/baile a niños
watch the ballet|ver el ballet
dance until dawn|bailar hasta el amanecer`),
T('Książki i filmy', `read a novel|leer una novela
watch a movie|ver una película
go to the movies|ir al cine
read poems|leer poemas
watch the series in Spanish|ver la serie en español
borrow books from the library|sacar libros de la biblioteca
recommend a book|recomendar un libro
write a review|escribir una reseña/crítica
read without glasses|leer sin gafas/lentes
watch documentaries|ver documentales
buy old books|comprar libros viejos/antiguos
read before going to sleep|leer antes de dormir
talk about the movie|hablar de/sobre la película
write a story|escribir un/una cuento/relato/historia
watch cartoons|ver dibujos animados
read the instructions|leer las instrucciones|n
cry at the end of the movie|llorar al final de la película
collect comics|coleccionar cómics
read aloud|leer en voz alta
choose the movie|elegir/escoger la película`),
T('Telefon i komputer', `charge the phone|cargar el móvil/teléfono/celular
turn off the computer|apagar el/la ordenador/computadora
download the application|descargar la aplicación
change the password|cambiar la contraseña|r
upload photos|subir fotos
look for information|buscar información
play video games|jugar a videojuegos
watch short videos|ver vídeos/videos cortos
delete old files|borrar/eliminar archivos viejos|r
fix the printer|arreglar/reparar la impresora|r
write a blog|escribir un blog
use social media|usar/utilizar las redes sociales
save the documents|guardar los documentos
learn to program|aprender a programar
record a video|grabar un vídeo/video
listen to a podcast|escuchar un pódcast/podcast
answer the phone|contestar/coger el teléfono
update the system|actualizar el sistema|r
use the phone less|usar/utilizar menos el móvil/teléfono/celular
work with two screens|trabajar con dos pantallas`),
T('Przyroda', `walk in the forest|caminar/pasear por/en el bosque
look at the stars|mirar las estrellas
pick mushrooms|recoger/buscar setas/hongos
swim in the lake|nadar en el lago
watch the sunset|ver/mirar el atardecer
sleep outdoors|dormir al aire libre
plant trees|plantar árboles|r
listen to the birds|escuchar a/- los pájaros
walk in the rain|caminar/pasear bajo la lluvia
look for shells on the beach|buscar conchas en la playa
photograph butterflies|fotografiar mariposas
breathe fresh air|respirar aire fresco/puro
go to the mountains|ir a la/las montaña/montañas
cross the river|cruzar el río
protect nature|proteger la naturaleza
light a fire|encender/hacer una hoguera/fogata
watch the snow|mirar/ver la nieve
pick up trash on the beach|recoger basura en/de la playa
sunbathe|tomar el sol
climb trees|trepar a los árboles`),
T('Zwierzęta', `walk the dog|pasear al perro
feed the cat|dar de comer al gato
take the cat to the vet|llevar al/el gato al veterinario|n
play with the dog|jugar con el perro
ride horses|montar a caballo
bathe the dog|bañar al perro|n
clean the aquarium|limpiar el acuario|n
adopt a cat|adoptar -/a un gato|r
watch the birds|observar/mirar -/a los pájaros
brush the cat|cepillar al/el gato
look for the dog|buscar al perro|n
buy food for the cat|comprar comida para el gato
train the dog|adiestrar/entrenar al perro
visit the zoo|visitar el zoo/zoológico
sleep with the cat|dormir con el gato
draw animals|dibujar animales
feed the fish|dar de comer a los peces
take care of the rabbits|cuidar a/- los conejos
talk to the parrot|hablar con el loro
photograph wild animals|fotografiar animales salvajes`),
T('Ogród', `water the plants|regar las plantas
plant tomatoes|plantar tomates
cut the grass|cortar el césped/pasto|n
pick strawberries|recoger/coger fresas
buy seeds|comprar semillas
plant roses|plantar rosas
work in the garden|trabajar en el jardín
pull out the weeds|arrancar las malas hierbas|n
rest in the shade|descansar a la sombra
grow vegetables|cultivar verduras/hortalizas
water the cactus|regar el cactus
smell the flowers|oler las flores
cut the roses|cortar las rosas
build a fence|construir una valla/cerca|r
have breakfast in the garden|desayunar en el jardín
paint the pots|pintar las macetas|r
pick lemons|recoger/coger limones
sweep the leaves|barrer las hojas|n
prepare the soil|preparar la tierra
drink lemonade in the garden|beber/tomar limonada en el jardín`),
T('Pieniądze', `save money|ahorrar dinero
pay the bills|pagar las facturas/cuentas|n
go to the bank|ir al banco|n
make a budget|hacer un presupuesto
count the coins|contar las monedas
lend money to Diego|prestar dinero a Diego|n
return the money|devolver el dinero
open a bank account|abrir una cuenta bancaria|r
earn more money|ganar más dinero
pay the taxes|pagar los impuestos|n
invest in the company|invertir en la empresa|r
withdraw cash|sacar/retirar efectivo/dinero
sell the car|vender el coche/carro/auto|r
save for a trip|ahorrar para un viaje
check the receipts|revisar los recibos|n
spend less|gastar menos
donate money|donar dinero
buy the cheapest option|comprar la opción más barata
pay the debts|pagar las deudas|n
keep the receipt|guardar el recibo/ticket`),
T('Święta i imprezy', `organize a party|organizar una fiesta
wrap the gifts|envolver los regalos
decorate the tree|decorar/adornar el árbol|r
dance at the party|bailar en la fiesta
sing carols|cantar villancicos|r
blow out the candles|soplar/apagar las velas|r
write cards|escribir tarjetas
prepare the snacks|preparar los aperitivos/bocadillos
invite the whole family|invitar a toda la familia
wear a costume|llevar un disfraz
open the gifts|abrir los regalos|r
eat twelve grapes|comer doce uvas|r
watch the fireworks|ver/mirar los fuegos artificiales|r
clean up after the party|limpiar/recoger después de la fiesta|n
buy balloons|comprar globos
make a toast with friends|brindar con amigos
choose the music|elegir/escoger la música
bake cookies|hacer/hornear galletas
light the candles|encender las velas
arrive late to the party|llegar tarde a la fiesta`),
T('Hobby', `paint landscapes|pintar paisajes
draw portraits|dibujar retratos
knit a scarf|tejer una bufanda
take pictures of flowers|sacar/tomar/hacer fotos de/a flores
play chess|jugar al ajedrez
do crossword puzzles|hacer crucigramas
sew a dress|coser un vestido|r
collect stamps|coleccionar sellos/estampillas
build models|construir/hacer maquetas
visit art galleries|visitar galerías de arte
make candles|hacer velas
learn to paint|aprender a pintar
do puzzles|hacer rompecabezas/puzles
fish in the river|pescar en el río
make jewelry|hacer joyas
repair old clocks|reparar/arreglar relojes viejos/antiguos
take a photography course|hacer/tomar un curso de fotografía|r
write short stories|escribir cuentos/relatos cortos
work with wood|trabajar con/la madera
decorate cakes|decorar pasteles/tartas`),
T('Nauka hiszpańskiego', `speak Spanish|hablar español
learn ten new words|aprender diez palabras nuevas
practice the pronunciation|practicar la pronunciación
write in Spanish|escribir en español
listen to Spanish songs|escuchar canciones españolas/en -/español
talk to people from Argentina|hablar con gente de Argentina
read a book in Spanish|leer un libro en español
repeat the difficult words|repetir las palabras difíciles
study the irregular verbs|estudiar los verbos irregulares|n
translate the song|traducir la canción
understand the news in Spanish|entender/comprender las noticias en español
think in Spanish|pensar en español
make mistakes|cometer errores
ask the teacher|preguntar al/a profesor/la -/profesora
correct the accents|corregir los/las acentos/tildes|n
speak without fear|hablar sin miedo
review the vocabulary|repasar/revisar el vocabulario
record {my} voice|grabar la voz
take an online course|hacer/tomar un curso en/por línea/internet
write five sentences|escribir cinco frases/oraciones`),
];
