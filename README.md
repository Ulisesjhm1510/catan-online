# Catán Online (3–4 Jugadores)

Juego de **Catán multijugador online** en tiempo real para 3 o 4 personas, construido con Node.js, Express, WebSockets y un tablero SVG interactivo.

## Características

- **Tablero oficial de 19 hexágonos** (54 vértices, 72 aristas, 9 puertos `3:1` y `2:1`, sin 6 ni 8 adyacentes).
- **Salas privadas por código de 4 letras** y enlace directo de invitación (`?room=XXXX`).
- **Reglas completas de Catán**: fase inicial tipo serpiente (*snake draft*), dados, producción de recursos, descarte y Ladrón al sacar 7, construcción (caminos, poblados, ciudades), mazo de 25 cartas de desarrollo, comercio con la banca/puertos, comercio en vivo entre jugadores, Camino Más Largo (+2 PV), Ejército Más Grande (+2 PV) y victoria a 10 PV.
- **Bots IA opcionales** para completar salas o probar partidas.
- **Chat en sala** e historial de jugadas en tiempo real.

## Ejecutar en local

```bash
npm install
npm start
```

El servidor escuchará en `http://localhost:8080` (o el puerto definido en `PORT`).

## Pruebas del motor de reglas

```bash
npm test
```
