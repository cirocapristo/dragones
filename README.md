# Arodraco

Prototipo de fútbol con coches en 3D hecho con JavaScript, Three.js, Cannon Es y Vite.

## Identidad y recursos

Arodraco es un juego independiente. Los coches, la pista, el balón, la interfaz y los efectos visuales están definidos en el código de este proyecto; el audio se sintetiza con Web Audio. No incluye modelos, imágenes, música, logotipos ni nombres de vehículos de Rocket League. Three.js, cannon-es y Vite se utilizan bajo licencia MIT. Los avisos de las dos bibliotecas que se incluyen en el juego están en [`public/licenses/`](public/licenses/). El nombre «Turbo Arena» se sustituyó porque ya se usa en otro juego de fútbol con coches. Antes de publicar comercialmente conviene revisar la disponibilidad de «Arodraco» como marca y encargar una revisión jurídica del producto final.

## Ejecutar

```bash
npm install
npm run dev
```

Para comprobar la lógica de los modos y la limpieza de efectos: `npm test`. La compilación de producción se comprueba con `npm run build`.

La pantalla de inicio permite elegir un modo y comenzar con **Jugar ahora**. El garaje muestra una vista previa 3D animada del coche seleccionado. Durante el partido puedes volver a ella con **Menú**; al terminar, puedes jugar de nuevo o regresar al menú. **Ajustes de juego** permite cambiar las teclas, la sensibilidad de giro, la zona muerta del mando, el campo de visión, la distancia y la suavidad de la cámara, el sonido, la repetición de goles y la dificultad del entrenamiento. También puedes activar **Partido nocturno** para jugar con focos, neón y faros en los coches. Estas preferencias se guardan en el navegador.

Conduce tu coche y marca en la portería rival. El coche contrario lo controla un rival sencillo. En el garaje puedes elegir entre seis colores: tu coche, tus compañeros y tu portería usan el color elegido; el rival y su portería adoptan un color distinto. La elección se guarda para la próxima partida.
Las porterías tienen los laterales exteriores cerrados y una pared interior trasera curva, con la red y las colisiones ajustadas a esa forma.
La unión entre cada portería y las esquinas del estadio también está cerrada por piezas curvas visibles y físicas.
Al marcar un gol, una ola luminosa recorre las gradas con el color del equipo y hace saltar a los espectadores. La animación espera a que termine la repetición y se limpia al reiniciar el partido.

## Aros de resonancia

Cada equipo tiene un aro suspendido en dirección a la portería rival. Si un jugador impulsa el balón por el interior de su aro, en el sentido de ataque, el balón acelera y recibe una carga de seis segundos. El jugador principal gana 25 PX por el acierto. Los aros tienen colores de equipo, destellan al activarse y emiten un sonido propio. En entrenamiento puedes practicar el tiro; en el modo portero los aros no se activan.
El balón tiene forma de núcleo orbital: una esfera metálica con una trama luminosa y tres anillos que giran con ella.

## Ritual Dracónico

Modo individual de dos minutos con seis aros grandes que cambian de posición y altura. Cada vez que impulsas el balón a través del aro activo recibes 35 PX y 80 monedas; el balón y el coche vuelven al inicio para el siguiente intento. Cada tercer aro concede 250 monedas y una caja extra; cada sexto, 500 monedas, 100 PX y dos cajas extra. Los bonos vuelven a salir si completas más vueltas. Fallar no resta puntos y puedes pedir un nuevo intento con **T** o **B**. La mejor marca se guarda en el navegador.

## Duelo de Poderes

Partido 1 contra 1 de tres minutos. A los 10 segundos aparece uno de seis poderes elegidos al azar: turbo infinito, tiro trueno, supersalto, imán de balón, escudo contra demoliciones o escarcha que frena al rival. No se repite el mismo poder dos veces seguidas. Pulsa **Q**, el botón de poder en pantalla o el botón del stick izquierdo del mando para usarlo. Puedes guardarlo durante un minuto; si no lo usas, caduca y empieza una nueva espera de 10 segundos. Al activarlo, su efecto dura 30 segundos. Mientras el efecto está activo no aparece otro poder. Al terminar, empieza la espera de 10 segundos para el siguiente.

## Música

El menú y los partidos tienen bucles musicales originales generados con Web Audio. La música comienza al interactuar con el juego. Puedes desactivarla por separado en Ajustes; el botón Sonido silencia tanto la música como los efectos.

Puedes elegir **1 vs 1**, **2 vs 2** o **3 vs 3** sobre el campo. Los demás coches los controla la IA; al elegir un modo y pulsar **Jugar ahora** comienza un partido nuevo.
Si tu equipo marca tres goles en un mismo partido competitivo, consigues un **triplete**: 300 monedas y una caja extra, una vez por partido.
El modo **Entrenamiento** permite practicar solo, sin rivales ni límite de tiempo. Los goles en la portería rival se acumulan y el balón vuelve al centro tras entrar en cualquiera de las porterías. Pulsa **B** para recolocarlo cuando quieras. Con **T** recibes pases rasos, aéreos y laterales para ensayar remates.
El modo **Parar goles** lanza tiros rasos, cruzados y, en dificultad normal o difícil, aéreos hacia tu portería. Cuenta tus paradas y los goles encajados, y prepara automáticamente el siguiente tiro. Pulsa **T** o «Nuevo tiro» para repetir en cualquier momento. La dificultad cambia la velocidad y el ángulo de los tiros.

## Misiones y coches

Las misiones acumulan progreso entre partidas. Los goles, el turbo y los dobles saltos también cuentan en entrenamiento. El progreso se guarda en el navegador.

- 3 goles de tu equipo: **Cometa**.
- 10 plataformas de turbo recogidas por tu coche: **Fénix**.
- 1 partido ganado: **Titán**.
- 8 dobles saltos: **Rayo**.
- 1 rival demolido por tu coche: **Furia**.
- 10 goles de tu equipo: **Ídolo**.

Elige los coches desbloqueados en el garaje de la pantalla de inicio. **Deportivo** también está disponible desde el principio, con carrocería baja, capó inclinado y alerón. Los coches cambian su aspecto, mientras que la conducción y las colisiones siguen siendo iguales.
En 2 vs 2 y 3 vs 3 los coches salen escalonados para dejar espacio y todos usan la carrocería completa, con los mismos detalles que los coches principales. La IA reparte sus coches entre ataque, apoyo por los lados y defensa de la portería: los atacantes se colocan detrás del balón para orientar el remate, los defensas cubren la línea de gol y los apoyos abren el campo. Los papeles cambian según la posición del balón y del jugador.
El radar de la esquina superior izquierda muestra la posición del balón y de los coches; la línea del punto de tu color indica hacia dónde miras.

## Controles

- W/S o flechas arriba/abajo: acelerar y marcha atrás en el suelo; inclinar el morro hacia arriba o abajo en el aire.
- A/D o flechas izquierda/derecha: girar en el suelo; apuntar el morro a los lados e inclinar el coche en el aire.
- E, Ctrl o el botón «Derrapar»: mantener pulsado para deslizar el coche en las curvas. Al derrapar de lado a suficiente velocidad saltan chispas y quedan marcas de neumáticos que se desvanecen. La carrocería se inclina levemente al girar, acelerar y frenar.
- Las ruedas delanteras acompañan el giro y las luces traseras se intensifican al frenar. Los golpes laterales pueden imprimir giro al balón según la velocidad y dirección del roce.
- Mayús: turbo; en el aire impulsa el coche hacia donde apunta el morro.
- Espacio: saltar; pulsa otra vez en el aire para el segundo salto con propulsores bajo el coche. Si mantienes una dirección al pulsar por segunda vez, el coche emite un pulso magnético que desvía el balón cercano en esa dirección. Si aciertas, el coche recibe un pequeño retroceso.
- Si el pulso acierta, activa **Órbita Dragón** durante unos segundos: el balón muestra anillos de energía y una estela con el color de tu equipo. Un gol marcado mientras sigue cargado crea una celebración orbital más intensa. El efecto termina al agotarse el tiempo, al tocarlo el rival o al reiniciarse el balón.
- C o el botón «Mirar balón»: alternar una cámara que apunta continuamente al balón.
- V o el botón «Primera persona»: alternar la vista desde el coche.
- P o Escape: pausar y reanudar el partido.
- R: reiniciar el partido.
- T: lanzar un pase de práctica o un nuevo tiro en los modos de entrenamiento.
- M o el botón «Sonido»: activar y silenciar el motor, el turbo, los golpes, las recogidas, los goles y las paradas.

El mando usa el stick izquierdo para girar, los gatillos para acelerar y frenar, A para saltar y A otra vez con una dirección para el pulso. B o RB activa el turbo, X o LB el derrape, Y la cámara del balón, el stick derecho pulsado la primera persona y Start la pausa. La cruceta arriba lanza otro pase o tiro y abajo recoloca el balón en entrenamiento. En el menú, la cruceta mueve el foco, A elige y Start empieza a jugar.

Los goles de los partidos muestran una repetición breve. Se puede saltar con Escape, Espacio, A o Start; la repetición automática se puede desactivar en Ajustes.

Cada partido dura tres minutos de juego, con una cuenta atrás de tres segundos antes de cada saque. Si termina empatado, comienza una prórroga con nuevo saque y gol de oro: gana quien marque primero. Los coches y el balón tienen cuerpos rígidos: la gravedad, los choques, los rebotes y los límites del estadio se calculan con Cannon Es. El estadio mide 224 × 336 unidades, tiene esquinas redondeadas, mallas hexagonales, zonas de color por equipo y transiciones curvas hacia las paredes y el techo; los coches pueden conducir por esas superficies. El suelo llega hasta las porterías, sin huecos en los laterales. Las porterías tienen doble marco luminoso, redes hexagonales, soportes interiores y luz de equipo; cada gol activa una celebración visual.

Los choques fuertes entre coches muestran chispas y suenan. Si embistes con fuerza a un rival, recuperas un poco de turbo; los choques con compañeros y los roces suaves no dan recompensa.

La experiencia se guarda entre partidas: una embestida fuerte a un rival da 15 PX, una parada da 35 PX y un gol marcado tras tu último toque da 50 PX. Cada 100 PX subes un nivel. El nivel y el progreso aparecen en el menú y durante el partido.
Un tiro bien dirigido a la portería rival da 10 PX una vez por ataque. Al terminar un partido se muestran tus goles, tiros, paradas, embestidas y puntos ganados.
Subir de nivel desbloquea cosméticos permanentes en el garaje: pintura dorada en el nivel 2, llantas de neón en el 3 y turbo violeta en el 4. Puedes equiparlos desde el menú; la elección se guarda sin cambiar las prestaciones del coche.
La progresión continúa con pintura grafito (nivel 5), llantas de oro (6), turbo de fuego (7), pintura hielo (8), llantas plasma (9) y turbo esmeralda (10). El menú muestra la siguiente recompensa disponible.
Empiezas con tres cajas de recompensa. Cada nivel nuevo concede otra caja y cada victoria, dos. Puedes abrirlas en el menú: cada caja da un coche, color, llantas o efecto de turbo que todavía no tengas, o monedas para la tienda. Si ya tienes todos los premios de cajas, las siguientes cajas dan monedas. Las cajas, monedas y premios se guardan.
Las cajas contienen 67 premios exclusivos adicionales: doce coches (incluido el nuevo Leviatán, con aletas y cresta propias), veintiuna pinturas, dieciocho llantas y dieciséis efectos de turbo. Tienen un 85 % de probabilidad de dar monedas y un 15 % de dar un artículo; dentro de ese 15 %, los coches tienen un peso menor que los cosméticos. Todos se pueden elegir en el garaje tras desbloquearlos; el contador de cajas muestra cuántos premios quedan por descubrir.
El juego inicia un perfil nuevo al volver a cargarlo; el progreso anterior permanece guardado con las versiones previas y el nuevo progreso se guarda por separado.
La tienda del garaje vende quince artículos que no salen en cajas: los coches Soberano, Fantasma y Dragón Imperial, la pintura Realeza, las llantas Diamante y Órbita, los turbos Luz estelar, Fuego de dragón y Eclipse dorado, los vinilos Escamas de dragón y Sello astral, y cuatro animaciones de gol. El Sello astral dibuja un emblema geométrico en el capó; Eclipse dorado combina violeta y oro. Los artículos exclusivos cuestan entre 9.000 y 55.000 monedas; Dragón Imperial tiene alas, cuernos y cresta propios y cuesta 45.000. Las animaciones Corona Real (22.500), Portal Cósmico (27.500), Tormenta Ígnea (32.500) y Supernova (55.000) se compran y equipan en el garaje; solo la animación equipada se reproduce cuando marca tu equipo, incluso después de una repetición. La animación clásica sigue disponible gratis. Las cajas pueden dar 80, 140 o 220 monedas. Tras comprar algo, queda disponible de forma permanente en el garaje.

El modo **2 jugadores** permite competir en pantalla dividida. J1 usa WASD, Espacio, Mayús izquierda y E; J2 usa las flechas, Intro, Mayús derecha y Ctrl derecha. Con un mando conectado, este controla a J2 mientras J1 usa el teclado; con dos mandos, cada jugador usa uno. El pulso funciona para ambos coches. El progreso del garaje corresponde al perfil de J1.

Las plataformas pequeñas del suelo dan 12 puntos de turbo y reaparecen a los 4 segundos. Las grandes llenan el depósito y reaparecen a los 10 segundos.

Un choque rápido con el turbo contra la parte trasera de un coche rival lo demuele. El coche explota y reaparece 3 segundos después junto a su propia portería, con una breve protección para evitar demoliciones inmediatas.

## Archivos

- `src/game.js`: reglas, controles y simulación física.
- `src/scene.js`: estadio, coches y balón.
- `src/main.js`: controles, cámara y pantalla de juego.

`npm run build` genera la versión estática en `dist/`.
