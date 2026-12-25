# Mapa: inventario de monedas y billetes (Familia Vega Godínez)

App web estática en GitHub Pages (https://miguelv3g4-ctrl.github.io/inventario-monedas/), con un Worker de Cloudflare para entrar con clave, guardar y servir lo privado. Todo se escribe en español sencillo: la lee el hijo de Miguel.

## Reglas que no se rompen
- El repo es PÚBLICO. Imágenes de internet o catálogo, precios de WhatsApp, recibos y documentos van solo al KV privado (`privado:<clave>`); las fotos propias de Miguel son públicas en `fotos/`.
- No inventar precios, KM# ni fechas: solo lo que da Miguel o el catálogo.
- El 3D va primero en toda tarjeta que lo tenga.
- Probar sin navegador (jsdom, `node --check`). Nada de Playwright sin el visto bueno de Miguel. Un solo wrangler a la vez.
- `git pull --rebase` antes de publicar: la app también guarda sola en el repo.

## Quién hace qué
Opus orquesta y revisa; explorador (Haiku) lee; programador (Sonnet) escribe. Lo de 1-2 líneas lo hace Opus directo. Skills: crear-tarjeta-cr, cargar-album-cr, monedas-3d-cr, billetes-3d-cr, fechas-billetes-cr, grado-numismatico-cr.

## Archivos
| Archivo | Qué hace |
|---|---|
| `index.html` | toda la app (~3500 líneas): portada con clave (~2650), menú (~892), secciones, fichas, visor 3D CSS, `api()` (~1219), privados `ponerRef` (~1170), alertas de subida de precio del mercado (`mercadoPP`, `alertasMerc`, ventana `vAlertas`; el valor se cambia siempre a mano; piezas con valor aumentado —serie especial, combo, otra firma, pestañas con precio: `motivoAumento`— no se comparan) |
| `datos.json` | `otras` (tarjetas: id, nombre, categoria, seccion) y `piezas[id]` (tengo, fotos, notas, valor, costo, caras3d, medida3d…). Sangría de 1 espacio |
| `hoja.js` | hoja de conmemorativas del nuevo cono (no se toca) |
| `fotos/`, `fotos-3d/` | fotos propias y caras 3D públicas |
| `fotos-3d/cono/` | 3D trazado del cono 1995-2021 (dibujo propio, metal liso): `e-…`/`v-…` cara lista para galería y `…-relieve.webp` mapa para el visor (rojo y verde = pendiente, azul = altura: el visor recorre esa altura para que el dibujo sobresalga; `ALTURA`, `HONDO`); `…-mini.webp` 256 px para el álbum. En datos: `caras3d.relieve` [escudo, número] + `metal`; la foto de antes queda en `escudoFoto`/`reversoFoto`. En `index.html`: `matRelieve`, `luzEstudio`. Generador: `D:/Escritorio/prueba-3d-cono-1995/seccion/` |
| Sección «Álbumes» (`#albumes`, `ALBUMES`, `pintarAlbumes` en `index.html`) | Solo para ver, aparte del inventario (regla de Miguel): no suma piezas ni valor. Cada álbum es una subsección; un álbum nuevo = una entrada en `ALBUMES` |
| Álbum «Cono monetario 1995» (`#album95`, `piezasAlbum95`) | Pantalla completa; una hoja por año (nunca mezclar años) y al pasar la página, su reverso. Monedas y billetes 1:1 entre sí (`acomodarAlbum95`). `A95_BILLETES`: billetes desde el año siguiente a la hoja anterior; `A95_HITOS`: la frase. Piezas fuera de lo común con cinta y placa roja: `A95_ESPECIAL`. Reverso de monedas a 180° (`.a95Reverso`, alineación moneda). Dos secciones (`seccionAlbum95`): A monedas y billetes, B firmas. «Reproducir» (`tocarAlbum95`, `turnoAlbum95`) pasa las hojas solas, 3,5 s cada una (portada 1 s). En la B, una hoja por billete con todas sus fechas: billetes ENTEROS uno encima del otro (así lo pidió Miguel; no recortes de firmas), con fecha y firmantes al lado, y al pasar la hoja sus reversos (`A95_FIRMAS`, `hojasFirmas`, `firmasAlbum95`; nunca mezclar valores). `fotos-3d/firmas/` ya no se usa. A los lados, solo la seguridad principal de cada billete, un medallón por lado (`A95_SEG`, `seguridadAlbum95`; Miguel: no cargarlo, y sin dato confirmado no se pone). Ventanas transparentes siempre sobre fondo oscuro (`venA95`, claves `-v2`). El álbum es solo para ilustrar: sin «lo tengo», «me falta» ni grises (eso es del inventario). Billetes como nuevos: cara = id de tarjeta (con la serie, acuerdo y firmas de Miguel) o clave `valor-año` de `A95_BASE` (los de una fecha que no tiene; terminan en 9); imagen `privado:album-<cara>-a.jpg` y reverso `album-<tarjeta>-r.jpg` (KV; sin sesión cae a la foto de siempre). Uno nuevo = subir su cara y poner su fecha en `A95_FECHA`; año de la hoja y fecha impresa siempre concuerdan |
| `precios.html` | precios sugeridos para poner a la colección |
| `mercado.html` | «Mercado numismático»: líneas de tiempo (índice encadenado semanal `calcIndice`, gráfica de una pieza `pintarPieza`, ranking sube/baja `pintarRanking`; ofertas separadas por estado con `clasif`: certificado, UNC, usado, no dicho; se compara solo el estado de la pieza), tarjetas por pieza y buscador; precios de los grupos de WhatsApp; datos del Worker `GET /mercado` (KV `mercado.json`) |
| `worker/index.js` | Worker `inventario-monedas-api`: `/entrar`, `/datos`, `/privado/<x>.jpg`, `/mercado`, `/mercado-revisiones` (GET/PUT, KV `mercado-revisiones.json`), testamento. Secretos: USUARIO, CLAVE, FIRMA, GITHUB_TOKEN |
| `herramientas/` | `mapa.js` → `MAPA.txt` (ubicar piezas), `sugerir-precios.js`, `sinprecio.js` |

## Datos del mercado
`C:\Users\Miguel Vega\Documents\Numismatica-CR`: `precios_numismatica_cr.csv`/`.xlsx`, `estado.json` (última lectura por grupo), `generar_dashboard.ps1` (dashboard local + llama `subir_mercado.js`, que sube `mercado.json` al KV). Alertas: en la ventana y la ficha, «Subir mi valor a ₡Y» (usa el guardado normal de `/datos`, con «Deshacer») o «Mantener mi precio» con motivo de un toque; los motivos van a `/mercado-revisiones` (KV privado, nunca datos.json; copia en localStorage `alertasMercadoRevisiones`). `mercado-mapa.json` ({descripción: [ids]}) empareja ofertas con piezas; `subir_mercado.js` calcula `porPieza` (mediana 90 días; `sug` = precio sugerido por el grado de la pieza cuando las ofertas van de x a 2x o más), `porSuministro` (`SUM-acrilico`, `SUM-estuche`, `SUM-coleccionador-<fauna|hitos|provincias|patrimonio>`: acrílicos, estuches y coleccionadores vacíos; los coleccionadores de Miguel están llenos y nunca se comparan; en mercado.html «Suministros: ¿cuándo conviene comprar?», sin pantalla en la app) y `pendientes`; precio del Museo = menor costo de la emisión si ≤ 13 000; regla de Miguel: oferta de acrílico o estuche por debajo del precio del Museo (notas «Precio de compra en el Museo» o costo ≤ 15 000) = «sin moneda», se marca `'sm'` y no cuenta; `emparejar_pendientes.js` lista lo sin emparejar, baja `piezas_inventario.txt` y mezcla con `--agregar`. `catalogos.json`: catálogos de WhatsApp Business y tiendas web que la tarea lee una vez por semana (paso 8c); hoy: «Catálogo Billetes y Monedas CR» (Cubero), «Tienda Numismática Maleca (web)» y «Catálogo Pulpería Numismática» (solo accesorios: `SUM-base`, `SUM-acrilico-ajustable`, `SUM-capsula`, `SUM-caja-nuevo-cono`). Fotos de ofertas que disparan alerta: `fotos_pendientes.json` (por capturar, paso 8d de la tarea) / `fotos_ofertas.json` (guardadas), `oferta-<hash>.jpg` en KV privado, botón «📷 Ver la publicación».
Regla de Miguel (dic 2026) para subir valores: `subir_mercado.js` lleva cada oferta al grado de la pieza (`FACTOR_GRADO`: G 0.15 … UNC 1.00, MS 65+ 1.30; `pp.ga`/`pp.gm`; catálogos repetidos en `pp.dup`/`pp.dupf`) y la app (`sostenidoMerc` en index.html) solo da alerta si la mediana ajustada sigue >10 % arriba del valor 60 días (≥3 ofertas, ≥2 grupos); antes queda «👀 En observación: día X de 60».

## Probar y publicar
- `node <scratchpad>/prueba-dom/probar.js <repo>` → «errores: ninguno».
- Worker: `cd worker; npx wrangler deploy`. KV: `npx wrangler kv key put --remote --namespace-id 6b00a3c8734c451ba75bdc34a41fb64a <clave> --path <archivo>`.
- Publicar: pull --rebase, commit en español con Co-Authored-By, push a `main`.

## Pendientes
- Lectura diaria de WhatsApp: del 5 al 19-dic falló (la app de Windows pedía aprobación). Desde el 19-dic vuelve a WhatsApp Web en Chrome, que corre sola; Chrome debe estar abierto a las 7:10 p. m.
- Precios de los billetes de EE. UU.; combo de los ₡20 000 papel serie A.
