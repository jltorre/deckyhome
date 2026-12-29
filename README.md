# Deck Home

Plugin de [Decky Loader](https://decky.xyz) para **Steam Deck** y **Steam Machine**: elige qué juegos aparecen en la home y mantén el resto accesible desde la biblioteca.

Si abres un juego una vez y se queda ahí entre los primeros, con este plugin dejas en la home solo los cuatro o cinco en los que te quieres centrar. Al final de la fila aparece un botón **«Ver más juegos»** que abre la colección completa. El resto de juegos sigue visible en la biblioteca.

> ⚠️ **Estado: experimental.** La home de Steam no tiene API pública; el plugin localiza la lista de juegos dentro de la interfaz y la sustituye. Una actualización de Steam puede romperlo (la home simplemente quedaría como antes). Ver [Limitaciones](#limitaciones).

## Instalación por URL

Requiere [Decky Loader](https://decky.xyz) instalado.

1. En la Deck, abre el menú de Decky (botón `···`) → ⚙️ **Ajustes** → **General** y activa **Modo desarrollador**.
2. Ve a la pestaña **Desarrollador** → **Instalar plugin desde URL**.
3. Pega esta URL y confirma:

```
https://github.com/jltorre/deckyhome/releases/latest/download/DeckyHome.zip
```

4. Decky recargará y verás **Deck Home** en el menú rápido.

Para actualizar, repite el proceso con la misma URL.

> Nota: el zip se llama `DeckyHome.zip` a propósito. Decky Loader puede quedarse colgado en «Analizando plugin» si el nombre del zip no coincide con el `name` de `plugin.json`.

## Uso

**Desde cualquier juego:** abre su menú contextual (botón ☰ / Start) → **Home** → **Añadir a la home** / **Quitar de la home**, o **Poner en primera posición** (la tarjeta grande). Funciona también con juegos que no son de Steam.

**Desde el plugin:**

1. Menú rápido (`···`) → **Deck Home** → **Elegir juegos**.
2. Activa el interruptor de cada juego que quieras en la home (hay buscador). Se ordenan con ↑ / ↓.
3. Opciones del panel:
   - **Filtrar la home**: activa/desactiva el plugin sin perder tu selección.
   - **Botón «Ver más»**: muestra u oculta el botón hacia la biblioteca.

Si no seleccionas ningún juego, la home no se modifica.

Los ajustes se guardan en el directorio de ajustes de Decky (`settings.json` del plugin).

## Limitaciones

- Está probado que compila, pero depende de la estructura interna de la interfaz de Steam, que puede cambiar.
- Si la home limita las filas a un número de huecos, los juegos elegidos ocuparán solo ese hueco.
- Si «Ver más» no te lleva a la biblioteca, abre un issue: la ruta de la colección está en `src/homePatch.tsx`.

## Desarrollo

Requisitos: Node 18+ y npm.

```bash
npm install
npm run build        # genera dist/
./scripts/package.sh # genera DeckyHome.zip
```

Instalación manual: copia `dist/`, `main.py`, `plugin.json` y `package.json` a `~/homebrew/plugins/DeckyHome/` en la Deck y reinicia Decky (`sudo systemctl restart plugin_loader`).

### Publicar una versión

```bash
git tag v0.1.0 && git push origin v0.1.0
```

El workflow de GitHub Actions compila, crea el zip y lo adjunta a la release; la URL de instalación `releases/latest/download/DeckyHome.zip` siempre apunta a la última.

## Agradecimientos

La técnica para parchear el carrusel de la home está inspirada en [decky-plugin-home (No Family Library)](https://github.com/facurmz/decky-plugin-home).

El parche del menú contextual sigue la técnica de [decky-steamgriddb](https://github.com/SteamGridDB/decky-steamgriddb).

## Licencia

BSD 3-Clause. Ver [LICENSE](LICENSE).
