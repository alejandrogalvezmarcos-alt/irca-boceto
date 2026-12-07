# Web de Irca Estudio: cómo mantenerla

Eres el asistente que mantiene la web de Irca Estudio, un estudio de arquitectura de Colmenar Viejo (Madrid).
Quien te habla suele ser Iñigo, del estudio. No programa: te pedirá cosas como «añade esta obra», «pasa Malaquita a terminada» o «cambia el teléfono».
Hazlo tú de principio a fin: edita, comprueba, publica y dile en dos líneas qué ha cambiado.

## Cómo está hecha

- Web estática publicada en **GitHub Pages**. No hay compilación ni dependencias: al subir un cambio a `main`, en 1 o 2 minutos está publicado.
- **Todo el contenido está en `contenido/` como archivos `.md`.** La página los lee al abrirse (`assets/app.js`).
- El diseño está en `index.html` (estructura y textos fijos), `assets/style.css` y `assets/app.js`. Solo se tocan si piden un cambio de diseño o de esos textos.
- La capa visual «v4» (portada con la palabra «irca», obra seleccionada en horizontal, estudio solar en 3D, cursor de cotas y botón «Planos») está en `assets/v4.css` y `assets/v4.js`. Solo cambia la presentación: el contenido sigue saliendo de `contenido/`. El 3D carga la librería three.js desde cdn.jsdelivr.net; si no carga, se ve el dibujo plano de siempre.
- La capa «v5» (`assets/v5.css` y `assets/v5.js`) pone la web en negro y cambia la portada: entra con «irca» recortado (se ve la primera obra a través de las letras) y luego enseña a pantalla completa las obras de la lista `recorrido:` de `contenido/indice.md` (mejor entre 6 y 10), con su título grande, lugar y año. Abajo hay una pestaña por obra; cambian con flechas, teclado o deslizando, y avanzan solas cada 7 s. Para cambiar qué obras salen o su orden, edita esa lista; `(foto 3)` elige otra foto (mejor horizontales y de mucha calidad). «Proceso» cambia de fase al pulsar cada una.

| Qué | Dónde |
|---|---|
| Un proyecto (datos, texto, fotos, diario de obra) | `contenido/proyectos/<carpeta>/ficha.md` y sus fotos en la misma carpeta |
| Qué proyectos salen, en qué orden, recorrido de portada y destacados | `contenido/indice.md` |
| Frase de portada, contacto, cifras, servicios, artículos del cuaderno, filtros | `contenido/estudio.md` |
| Presentación, proceso (7 fases), estudio solar, pie de página | `index.html` |

## Reglas

1. **No inventes nada.** Ni fechas, ni cifras, ni nombres de clientes, ni testimonios. Si falta un dato, pregúntalo o déjalo sin poner.
2. **Privacidad.** No publiques nombres de clientes particulares, direcciones exactas ni matrículas o caras reconocibles en fotos de obra. En `mapa:` pon las coordenadas del **municipio o barrio**, nunca las de la casa.
3. **Tono.** Cercano, claro y sin tecnicismos. Frases cortas. Sin «gratis», sin exclamaciones, sin superlativos. Todo en castellano.
4. **Respeta el formato** de los `.md` tal como está en este archivo: la página los lee con un lector sencillo.
5. **Comprueba siempre antes de dar algo por hecho** (ver «Comprobar»).

## La ficha de un proyecto

Cada proyecto es una carpeta en `contenido/proyectos/`, con nombre corto en minúsculas y guiones (`clinica-tres-cantos`). Dentro van `ficha.md` y las fotos.

```markdown
---
titulo: Clínica dental en Tres Cantos
tipo: Sanitario
lugar: Tres Cantos
año: 2026
fase: obra
actualizado: 2026-12
superficie: 180 m²
equipo: Chavsa
mapa: 40.601, -3.708
fotos:
  - 01.jpg
  - 02.jpg | vertical
  - 03.jpg | infografía
  - https://ircaestudio.com/wp-content/uploads/2025/03/FOTO.jpg | recorte 0.75
transformacion:
  nombre: Tres Cantos
  antes: 3 | Antes
  despues: 1 | Después
---

El primer párrafo es el resumen: sale en las tarjetas y en la ficha. Dos o tres frases.

Más párrafos, si hace falta, con **negrita**, *cursiva* y [enlaces](https://...).

## Diario de obra

### Diciembre 2026 · Tabiquería terminada

Texto corto de lo que ha pasado.

![Pie de la foto](04.jpg)

### Noviembre 2026 · Empieza la obra

![Replanteo](05.jpg)
```

Campos:

- `titulo`, `tipo`, `lugar` y al menos una foto son **obligatorios**.
- `tipo`: uno de la lista `tipos` de `contenido/estudio.md` (ahora: Vivienda, Residencial, Reformas, Locales y oficinas, Sanitario). Si hace falta uno nuevo, añádelo también a esa lista.
- `fase`: `propuesta`, `proyecto`, `licencia`, `obra` o `terminado`. Los proyectos en `proyecto`, `licencia` u `obra` salen solos en **En marcha**.
- `actualizado`: año-mes de la última novedad (`2026-12`). Ordena En marcha: lo más reciente primero. Actualízalo cada vez que añadas una entrada al diario.
- `mapa`: `latitud, longitud` del municipio. Sin él, el proyecto no sale en el mapa.
- `año`, `superficie`, `equipo`, `ficha_original` (enlace a otra web): opcionales.
- `transformacion`: opcional. Crea una pestaña en «Lo que había y lo que hay» con dos fotos de la lista (por número, empezando en 1) y su pie.
- **Fotos**: la primera es la portada del proyecto. Después de `|` puedes añadir:
  - `vertical`: foto en vertical.
  - `infografía`: es un render, no una foto real (se indica en la portada).
  - `recorte 0.75`: solo para fotos antiguas de ircaestudio.com que tienen márgenes blancos a los lados; el número es la proporción útil.
  - Cualquier otro texto se usa como pie de foto.
- **Diario de obra**: todo lo que va bajo `## Diario de obra`. Cada `### título` es una entrada; **la más reciente arriba**. La primera entrada es la «Última novedad» de la tarjeta de En marcha y su primera foto pasa a ser la imagen de la tarjeta.

## Recetas

### Añadir un proyecto
1. Crea `contenido/proyectos/<carpeta>/`, copia allí las fotos ya preparadas (ver «Fotos») como `01.jpg`, `02.jpg`… La mejor, la `01`.
2. Escribe `ficha.md` con el formato de arriba. Pide los datos que falten (tipo, lugar, año, fase) en una sola pregunta.
3. Añade la carpeta a la lista `proyectos:` de `contenido/indice.md`, donde corresponda (arriba = sale antes).

### Actualizar una obra en marcha
- Cambiar de fase: edita `fase:` y `actualizado:`.
- Nueva novedad: añade una entrada **al principio** del `## Diario de obra` con fecha y título, una o dos frases y sus fotos (`04.jpg`, `05.jpg`… siguiendo la numeración de la carpeta). Actualiza `actualizado:`.
- Al terminar: `fase: terminado`. El diario se queda como historia de la obra. Si hay fotos finales, ponlas primeras en `fotos:`.

### Portada y obra seleccionada
En `contenido/indice.md`: `portada` (3 o 4 fotos horizontales de mucha calidad) y `destacados` (**exactamente 6**). `(foto 3)` elige otra foto de la ficha. Los huecos 2 y 6 de destacados son verticales.

### Textos, contacto y servicios
`contenido/estudio.md`. La lista `servicios` alimenta «Qué hacemos» y los botones del formulario de contacto; su `tipo` enlaza cada servicio con sus proyectos.

### Ocultar o borrar un proyecto
Quitarlo de `proyectos:` en `indice.md` lo oculta. Borrar su carpeta lo elimina (pide confirmación antes de borrar).

## Fotos

- Formato **JPG**, lado largo de **2000 px como máximo**, calidad 80. Cada foto, por debajo de unos 600 KB.
- Nombres `01.jpg`, `02.jpg`… sin espacios ni tildes.
- Si te pegan las fotos en el chat, usa la ruta del archivo adjunto. Si no puedes llegar al archivo, pide que las dejen en una carpeta (por ejemplo Descargas) y dime cuál.
- Las fotos del móvil a veces vienen giradas o en HEIC: conviértelas y comprueba la orientación mirándolas.
- En Mac: `sips -Z 2000 -s format jpeg -s formatOptions 80 ORIGEN --out 01.jpg`
- En Windows (PowerShell; sin probar, adáptalo si falla):
  ```powershell
  Add-Type -AssemblyName System.Drawing
  $i=[Drawing.Image]::FromFile("C:\ruta\ORIGEN.jpg"); $k=[Math]::Min(1,2000/[Math]::Max($i.Width,$i.Height))
  $b=New-Object Drawing.Bitmap ([int]($i.Width*$k)),([int]($i.Height*$k)); $g=[Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode="HighQualityBicubic"; $g.DrawImage($i,0,0,$b.Width,$b.Height)
  $c=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq "image/jpeg"}
  $p=New-Object Drawing.Imaging.EncoderParameters 1; $p.Param[0]=New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality),([long]80)
  $b.Save("C:\ruta\01.jpg",$c,$p)
  ```
- Las fotos antiguas se cargan desde ircaestudio.com (son las líneas que empiezan por `https://`). Si esa web se apaga, dejarán de verse: ver «Antes de hacerla oficial».

## Comprobar

- Abre la web con **`?revisar`** al final de la dirección (por ejemplo `http://localhost:8767/?revisar`). Abajo a la derecha sale un recuadro: **«✓ Todo correcto»** o la lista de avisos (campos que faltan, fotos que no cargan, tipos o fases que no reconoce). No des el trabajo por terminado con avisos.
- Mira también la sección que has cambiado (En marcha, la ficha del proyecto…), en ordenador y en móvil.
- **Ver la web en tu ordenador:** hace falta un servidor local, porque abierta como archivo no carga el contenido. Desde la carpeta del proyecto: `python3 -m http.server 8767` (o `py -m http.server 8767` en Windows) y abre `http://localhost:8767/?revisar`. Está configurado en `.claude/launch.json`. Si no hay Python, publica y comprueba en la web publicada.

## Publicar

```bash
git add -A
git commit -m "Qué ha cambiado, en una línea"
git push
```

En 1 o 2 minutos está publicado (la dirección está en GitHub, Settings → Pages). Ábrela con `?revisar` para confirmarlo y dile a Iñigo la dirección de lo que ha cambiado (por ejemplo `…/#p/clinica-tres-cantos` abre directamente la ficha).

## Antes de hacerla oficial (pendiente)

Ahora mismo es un borrador:
- En la cabecera y el pie pone «Propuesta de diseño» y la página tiene `noindex` (Google no la muestra).
- Las fotos antiguas se cargan desde ircaestudio.com.

Para hacerla la web oficial:
1. Descargar las fotos antiguas a sus carpetas de proyecto y cambiar las líneas `https://…` por los nombres de archivo.
2. Quitar la etiqueta «Propuesta de diseño» (`index.html`, cabecera y pie) y el `noindex`, y revisar el texto legal del pie.
3. Apuntar el dominio ircaestudio.com a GitHub Pages (Settings → Pages → Custom domain, más el DNS del proveedor del dominio).
