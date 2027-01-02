# Plan de implementación del frontend

Plan de trabajo para completar el frontend del **gestor de taller de reparación de PCs**, con las historias de usuario, su orden y cuándo se dan por terminadas.

- **Fecha:** 01/01/2027. El punto de partida (sección 2) describe el commit `c4e8cc6`; lo ya resuelto figura en el [seguimiento](#11-seguimiento).
- **Se apoya en:** [`guia-frontend.md`](guia-frontend.md) (contrato y reglas del negocio), [`guia-estilos.md`](guia-estilos.md) (diseño) y las [maquetas](https://claude.ai/artifact/8VjD3gvsd1Qyw1wZQZoDpV). Este plan no repite su contenido: lo referencia.
- **Si hay contradicciones:** para la API vale el OpenAPI (`GET /docs/json`); para la arquitectura, este plan; para lo visual, la guía de estilos.

**Contenido:** [1. Alcance](#1-alcance) · [2. Punto de partida](#2-punto-de-partida) · [3. Decisiones técnicas](#3-decisiones-técnicas) · [4. Estructura del código](#4-estructura-del-código) · [5. Orden de trabajo](#5-orden-de-trabajo) · [6. Historias del MVP](#6-historias-del-mvp) · [7. Segunda instancia](#7-segunda-instancia) · [8. Definición de terminado](#8-definición-de-terminado) · [9. Riesgos](#9-riesgos) · [10. Decisiones tomadas](#10-decisiones-tomadas) · [11. Seguimiento](#11-seguimiento)

## 1. Alcance

| Instancia | Qué incluye | Qué necesita del backend |
|---|---|---|
| **Primera: MVP** | Los 18 casos de uso de `guia-frontend.md`: sesión, órdenes, clientes, inventario y usuarios | Nada. Los 33 endpoints ya están en producción |
| **Segunda: proyecto completo** | Lo que hoy la API no ofrece (sección 10 de la guía) y mejoras de experiencia | Casi todo requiere endpoints nuevos |

El MVP está completo cuando una persona puede llevar un equipo **desde la recepción hasta la entrega** usando solo el frontend, y un administrador puede mantener el inventario y los usuarios.

## 2. Punto de partida

### Lo que hay

React 19, TypeScript 6, Vite 8, MUI 9, Redux Toolkit, React Router 7, React Hook Form, Zod y Axios, organizado por funcionalidad (`features/`). Existen el ingreso, el listado de órdenes, un detalle parcial, el selector de idioma (es, en, pt), el modo oscuro y la publicación automática en GitHub Pages.

La base tecnológica sirve y se conserva. El código de órdenes sigue la API anterior y hay que rehacerlo.

### Qué se comprobó

| Comprobación | Resultado |
|---|---|
| `tsc` y `vite build` | Compilan. Un solo archivo JS de 727 kB |
| `eslint` | 1 error: variable sin usar en `workOrdersSlice.ts:149` |
| Tests | No hay ninguno |
| Backend en producción | Responde. El primer pedido tardó 18 s. Sus 33 rutas coinciden con la guía y CORS acepta cualquier origen |
| Código del tema Ciruela | Compila en modo estricto con las versiones ya instaladas. No hace falta actualizar nada para usarlo |
| Sitio publicado | La portada abre y apunta al backend correcto. Entrar directo a `/orders` da 404 |

### Qué hay que corregir

| # | Problema | Consecuencia | Historia |
|---|---|---|---|
| 1 | Las órdenes se leen como `[{ props }]`, pero la API devuelve `{ items, total, page, limit }` | El listado falla | HU-03 |
| 2 | Se llama a `/orders/my-orders` y a otras rutas que ya no existen | 404 o 400 | HT-04 |
| 3 | El detalle usa la orden elegida en el listado y nunca la pide | Al recargar queda en "Cargando…" para siempre | HU-05 |
| 4 | El detalle ofrece los estados viejos (`RECEIVED`, `READY`…), sin nota | La API rechaza todos los cambios | HU-12 |
| 5 | Los repuestos se agregan escribiendo un UUID; quitar y cancelar no hacen nada | No se puede trabajar una orden | HU-14, HU-15, HU-17 |
| 6 | Solo se guarda el token, no el usuario | Al recargar se pierden el nombre y el rol: un ADMIN pierde sus permisos en pantalla | HT-04, HU-02 |
| 7 | Un 401 solo escribe en la consola | La sesión vencida no lleva al ingreso | HU-02 |
| 8 | Un TECH no puede ver todas las órdenes | Contradice los permisos del backend | HU-03 |
| 9 | Los filtros se aplican en el navegador, sobre lo ya cargado | Con paginación darían resultados incompletos | HU-03 |
| 10 | El router no conoce la subcarpeta de GitHub Pages | La dirección sale de la app, y recargar o compartir un enlace da 404 | HT-02 |
| 11 | `vite.config.ts` pide `src/setupTests.ts`, que no existe | El primer test que se agregue va a fallar | HT-01 |
| 12 | `zod` se importa, pero no está en `package.json` | Funciona solo porque lo trae una herramienta de desarrollo | HT-01 |
| 13 | El workflow dice `node-node: 20` en lugar de `node-version` | La versión de Node no queda fijada | HT-01 |
| 14 | `apiClient` importa el store, y el store termina importando `apiClient` | Dependencia circular, frágil al reordenar imports | HT-04 |
| 15 | `rootReducer.ts`, `theme/index.ts`, `App.css` e `index.css` están vacíos; `@mui/lab` y `material-react-table` no se usan; falta el favicon; el README es el de la plantilla | Ruido | HT-01 |

## 3. Decisiones técnicas

| Tema | Decisión | Por qué |
|---|---|---|
| **Datos del servidor** | **RTK Query**, con una sola `baseApi` y endpoints por funcionalidad. Reemplaza a los thunks y a `workOrdersSlice` | Ya viene en Redux Toolkit: no suma dependencias. Resuelve caché, carga, errores y actualización tras cada cambio, que hoy se escriben a mano |
| **HTTP** | Se conserva Axios, como `baseQuery` de RTK Query, con espera de 90 s. El token y el idioma salen del estado que recibe el `baseQuery` | Elimina la dependencia circular (problema 14) |
| **Estado propio** | Redux solo para sesión e idioma. Los filtros viven en la URL | Un listado filtrado se puede recargar, compartir y recuperar con "atrás" |
| **Tema** | El de la guía, **copiado tal cual** (`tokens`, `theme`, `ThemeContext`, `AppThemeProvider`) | Está probado y compila acá. Se quita `mode` de `uiSlice`: MUI ya guarda la elección y habría dos fuentes de verdad |
| **Estados de una orden** | `orderStatus.ts` conserva tramos y colores. **Los textos pasan a los diccionarios** | La guía los escribe fijos en español, y el proyecto ya es multilenguaje |
| **Componentes de órdenes** | `OrderProgress` y `LaptopDrawing` van en `features/work-orders/components` y no en `components/` | Son propios del negocio, y así está organizado el proyecto |
| **Textos** | Diccionarios propios tipados, separados por funcionalidad. Si falta una traducción, no compila | Alcanza para este tamaño; no hace falta una librería |
| **Tablas** | `Table` de MUI con paginación del servidor. Se desinstala `material-react-table` | No se usa, y su estilo no encaja con el diseño |
| **Formularios** | React Hook Form con Zod, más un ayudante que pasa los errores de la API a sus campos | Ya están instalados |
| **Rutas** | `createBrowserRouter` con `basename` y una copia de `index.html` como `404.html` | GitHub Pages no redirige rutas. Así las direcciones quedan limpias, aunque la primera carga de un enlace directo responda con código 404 |
| **Tests** | Vitest y Testing Library, más **MSW** y `user-event`. Playwright para un recorrido final | MSW simula la API según el contrato, sin depender de la demo |

Dependencias nuevas: `zod` (ya presente de forma indirecta), `@fontsource-variable/newsreader`, `@fontsource-variable/instrument-sans` y, de desarrollo, `msw`, `@testing-library/user-event` y `@playwright/test`.

### Diferencias entre las maquetas y la API

| En la maqueta | Qué se construye |
|---|---|
| Un solo buscador "DNI o número de serie" | Un selector (DNI o número de serie) junto al campo, con la aclaración de que busca el valor exacto. La API tiene dos filtros distintos y, si se envían juntos, exige que coincidan ambos |
| "Clienta" y "Técnica" | "Cliente" y "Técnico": la API no informa el género |
| "Sin presupuesto" en lugar del total | Se muestra si el total es 0 y el estado es `RECIBIDO` o `DIAGNOSTICANDO`. En los demás casos, el importe |
| Dibujo de notebook | Solo si `equipmentType` se reconoce como notebook o laptop. Para lo demás, nada |
| Barra superior sin modo, idioma ni salida | Un menú en el nombre del usuario reúne rol, idioma, modo y cerrar sesión |
| Sin edición, repuestos ni cambios de estado | Se resuelven con diálogos (HU-12 a HU-17) |
| Solo escritorio | Toda la app es responsive. En pantallas angostas, los listados pasan a filas apiladas, los diálogos ocupan la pantalla y los filtros se agrupan en un panel |

## 4. Estructura del código

```text
src/
  app/            store, hooks, router
  config/         environment
  i18n/           useTranslation y diccionarios por funcionalidad (es, en)
  theme/          tokens, mui.d.ts, theme, ThemeContext, AppThemeProvider
  services/       apiClient, baseApi, apiError
  components/     Layouts/ y piezas comunes: PageHeader, DataState,
                  Pagination, ConfirmDialog, Notifier, MoneyText
  utils/          formato de importes y fechas, filtros en la URL
  test/           setup, servidor MSW, datos de ejemplo, renderWithProviders
  features/
    auth/         slice, api, LoginPage
    work-orders/  api, types, domain/, components/, pages/
    clients/      ídem
    inventory/    ídem
    users/        ídem
```

- `domain/` contiene funciones puras con las reglas del negocio: `NEXT_STATUSES`, `canCancel`, `canChangeParts`, `canModifyOrder`. Ningún componente compara estados por su cuenta.
- Cada funcionalidad carga sus páginas con `lazy`, para dividir el archivo de 727 kB.

### Rutas

| Ruta | Pantalla | Quién |
|---|---|---|
| `/login` | Ingreso | Pública |
| `/orders` | Listado de órdenes | Todos |
| `/orders/new` | Nueva orden. Admite `?clientId=` | Todos |
| `/orders/:id` | Detalle de una orden | Todos |
| `/clients`, `/clients/:id` | Listado y ficha | Todos |
| `/inventory`, `/inventory/:id` | Listado y ficha con movimientos | Todos |
| `/users` | Usuarios | ADMIN |
| `*` | No encontrado | — |

### Actualización de datos

Toda operación sobre una orden devuelve la orden completa. Se guarda directo en la caché del detalle y se marca como vencido lo que cambió de forma indirecta:

| Operación | Qué se vuelve a pedir |
|---|---|
| Editar, cambiar de estado, entregar | Historial y listados de órdenes |
| Agregar o quitar un repuesto, cancelar | Lo anterior, más inventario y movimientos |
| Crear o editar un cliente | Clientes; si cambió el nombre, también órdenes |
| Crear, editar, ajustar, retirar o reincorporar un repuesto | Inventario y movimientos |
| Cerrar sesión | Se vacía toda la caché |

## 5. Orden de trabajo

Cada hito termina con algo que se puede usar y publicar. Lo que se envía a `main` se publica solo, así que **cada historia va en su rama y entra con un pull request** que pasa los controles. La siguiente empieza cuando la anterior ya está en `main`.

| Hito | Contenido | Resultado visible |
|---|---|---|
| **H0 · Base** | HT-01 a HT-06 | La app con el diseño Ciruela, controles automáticos y enlaces que funcionan |
| **H1 · Sesión y consulta** | HU-01 a HU-06 | Ingresar, encontrar una orden y leerla completa |
| **H2 · Trabajo del técnico** | HU-12 a HU-17 | Llevar una orden desde el diagnóstico hasta la entrega |
| **H3 · Recepción y clientes** | HU-07 a HU-11 | Registrar clientes y abrir órdenes. **El ciclo queda completo** |
| **H4 · Inventario** | HU-18 a HU-22 | Mantener el catálogo y el stock |
| **H5 · Usuarios** | HU-23 a HU-25 | Administrar el personal |
| **H6 · Cierre** | HT-07 y HT-08 | MVP publicado |

H2 va antes que H3 porque concentra las reglas más difíciles, y los datos de ejemplo del backend ya traen una orden en cada estado para probarlo. H4 y H5 no dependen entre sí.

**Entorno de desarrollo:** el backend local con Docker (sección 5 de la guía), no la demo. Las pruebas modifican datos.

## 6. Historias del MVP

**HT** son historias técnicas y **HU**, de usuario. El tamaño es relativo: **S** chica, **M** mediana, **L** grande. Esta numeración reemplaza a la que aparece en comentarios del código, como "US-03".

Todas suponen la [definición de terminado](#8-definición-de-terminado); acá figura solo lo propio de cada una.

### H0 · Base

#### HT-01 · Poner en orden el proyecto — M

- [x] `zod` figura en `dependencies`. Se quitan `@mui/lab`, `material-react-table` y los archivos vacíos.
- [x] Existen `src/test/setup.ts` (referenciado en `vite.config.ts`), MSW y `renderWithProviders`, con un primer test que pasa.
- [x] El workflow fija `node-version: 24`. Lint, tests y build corren en cada pull request; la publicación, solo en `main`.
- [x] Se quita `--passWithNoTests` y el lint pasa sin errores.
- [x] Se usa una sola variable, `VITE_API_BASE_URL`, documentada en `.env.example`. Se elimina `VITE_APP_API_URL`.
- [x] Hay favicon, título "P.C.R.M", `lang="es"` y un README propio.

#### HT-02 · Rutas que funcionan en GitHub Pages — S

- [x] El router usa `import.meta.env.BASE_URL` como `basename`.
- [x] El pipeline genera `404.html` a partir de `index.html`.
- [x] En el sitio publicado, recargar `/orders` o abrir un enlace directo muestra la app.
- [x] Una ruta inexistente muestra "No encontrado" en lugar de redirigir en silencio.

#### HT-03 · Tema Ciruela — M

- [x] Están los archivos de la sección 9 de la guía de estilos, las dos fuentes y el script que evita el destello.
- [x] `App.tsx` ya no crea un tema, y `uiSlice` ya no guarda el modo.
- [x] El modo sigue al dispositivo, se puede alternar y se conserva al recargar.
- [x] No queda ningún color hexadecimal fuera de `theme/` e `index.html`.

#### HT-04 · Conexión con la API — L

- [x] Los tipos de la sección 6 de la guía reemplazan a los actuales, repartidos por funcionalidad.
- [x] `baseApi` envía el token y `Accept-Language`, espera hasta 90 s y omite los filtros vacíos.
- [x] Todo error llega con la misma forma (`code`, `message`, `details`, `requestId`), incluso sin respuesta del servidor.
- [x] `applyApiErrors` marca en el formulario los campos de `details` y los códigos asociados a un campo, como `DNI_ALREADY_EXISTS`.
- [x] El token y el usuario se guardan y se recuperan juntos. Si falta alguno o está dañado, no hay sesión.
- [x] Hay tests de errores, filtros vacíos y recuperación de la sesión.
- [x] Ya no existen `workOrdersService`, `workOrdersSlice` ni la dependencia circular.

#### HT-05 · Textos y formatos — M

- [x] `useTranslation('orders')` devuelve textos tipados. Una clave que falta en un idioma no compila.
- [x] Están los nueve estados, los roles y los cinco tipos de movimiento.
- [x] `formatMoney` da `$ 185.000` y solo muestra decimales si los hay: `$ 235,50`.
- [x] `formatDay` muestra la entrega prevista en UTC. Un test con la zona horaria de Argentina comprueba que no retrocede un día.
- [x] Los filtros de fecha convierten el día local en instantes exactos de inicio y fin.

#### HT-06 · Marco y piezas comunes — M

- [x] La barra superior tiene el nombre de la app (`APP_NAME`), la navegación como enlaces y el menú del usuario. "Usuarios" aparece solo para ADMIN.
- [x] Un control de rol protege `/users`: un TECH que escribe la dirección ve que no tiene permiso.
- [x] `DataState` resuelve igual en todas partes la carga (`Skeleton`), el error con "Reintentar" y la falta de resultados.
- [x] Si un pedido demora más de 3 s, avisa que el servidor puede estar arrancando.
- [x] Están `PageHeader`, `Pagination` ("1 a 20 de 128"), `ConfirmDialog` y los avisos breves.
- [x] La navegación se adapta a los cinco anchos de la [definición de terminado](#8-definición-de-terminado): en pantallas angostas pasa a un menú.

### H1 · Sesión y consulta

#### HU-01 · Iniciar sesión — S · CU-01

**Como** persona del taller, **quiero** ingresar con mi email y contraseña **para** usar el sistema.

- [x] Los datos correctos llevan a las órdenes, o a la página que se quería abrir.
- [x] `INVALID_CREDENTIALS` muestra el mensaje en el formulario, sin aclarar qué dato falló.
- [x] `TOO_MANY_LOGIN_ATTEMPTS` muestra el mensaje con los minutos y no reintenta.
- [x] Al abrir la pantalla se llama una vez a `/health`, y se avisa si el servidor está arrancando.
- [x] La contraseña solo se valida como obligatoria: las cuentas pueden tener reglas anteriores.

#### HU-02 · Conservar y cerrar la sesión — S · CU-02

**Como** persona del taller, **quiero** seguir conectada al recargar y poder salir **para** trabajar sin interrupciones y no dejar mi cuenta abierta.

- [x] Al recargar se conservan el nombre, el rol y la página.
- [x] "Cerrar sesión" borra los datos guardados y la caché. Otra cuenta no ve datos de la anterior.
- [x] Un 401 `UNAUTHORIZED` cierra la sesión, avisa que terminó y lleva al ingreso. Con varios pedidos a la vez, avisa una sola vez.
- [x] Un 401 `INVALID_CREDENTIALS` no cierra nada.
- [x] Salir en una pestaña cierra las demás. Si en otra ingresa otra cuenta, todas muestran lo de esa cuenta.

#### HU-03 · Ver y filtrar órdenes — L · CU-05

**Como** técnico, **quiero** ver las órdenes y filtrarlas **para** saber en qué trabajar.

- [x] La tabla sigue la maqueta: folio, equipo, cliente, estado con tramos, ingreso y total.
- [x] "Todas" y "Mis órdenes" están disponibles para ambos roles. Un TECH empieza en "Mis órdenes" y un ADMIN, en "Todas".
- [x] Se filtra por estado, fechas de ingreso y DNI o número de serie exactos. Los filtros se combinan y quedan en la URL.
- [x] Cambiar un filtro vuelve a la página 1. Volver desde el detalle conserva filtros y página.
- [x] La fila abre el detalle y también se alcanza con el teclado, mediante un enlace.
- [x] Sin resultados, ofrece quitar los filtros. Si no hay ninguna orden, lo dice.
- [x] En pantallas angostas se ven filas apiladas, con los mismos datos y sin desplazamiento horizontal.

#### HU-04 · Supervisar por técnico — S · CU-18

**Como** administrador, **quiero** filtrar las órdenes por técnico **para** seguir el trabajo de cada uno.

- [x] Solo ADMIN ve el filtro. Un TECH nunca llama a `/users`.
- [x] Incluye a los técnicos desactivados, identificados como tales, y a los administradores, que también pueden tener órdenes.

#### HU-05 · Ver el detalle de una orden — M · CU-06

**Como** persona del taller, **quiero** ver una orden completa **para** saber qué pasó y qué falta.

- [x] Sigue la maqueta: folio, equipo, avance, falla y diagnóstico, ficha e importe con los repuestos y la mano de obra.
- [x] Se abre bien con un enlace directo y al recargar.
- [x] Cancelada, muestra el motivo en lugar del avance. Entregada, la fecha real de entrega.
- [x] Los datos vacíos dicen "Sin datos", no quedan en blanco.
- [x] En una orden ajena, un TECH ve el modo lectura y de quién es la orden.
- [x] `ORDER_NOT_FOUND` e `INVALID_ID` muestran "No encontrada", con un enlace al listado.

#### HU-06 · Ver el historial — S · CU-06

**Como** persona del taller, **quiero** ver los cambios de una orden **para** saber cuándo ocurrieron y por qué.

- [x] Muestra fecha, nota y estado, de lo más reciente a lo más antiguo. Se ven los últimos cambios, y "Ver todos" despliega el resto.
- [x] Identifica a la persona cuando se puede: el usuario conectado, el técnico de la orden o, para un ADMIN, mediante `/users/:id`. Si no, "Otro usuario".
- [x] Si falla el historial, el resto del detalle se sigue viendo.

### H2 · Trabajo del técnico

En todas estas historias, las acciones aparecen solo si las permiten **el estado y el usuario**. Si otra persona cambió la orden mientras tanto (`INVALID_STATUS_TRANSITION`, `CANNOT_CHANGE_PARTS_IN_STATUS`, `CANNOT_UPDATE_*`), se avisa y se recarga.

#### HU-12 · Cambiar el estado — M · CU-07, CU-09, CU-10

**Como** técnico, **quiero** avanzar o retroceder una orden con una nota **para** que todos sepan en qué está.

- [x] Solo se ofrecen los destinos de `NEXT_STATUSES`. El paso habitual es el botón principal; los demás son secundarios.
- [x] Los botones dicen la acción: "Pasar a prueba", "Esperar repuesto", "Volver a reparación".
- [x] La nota es obligatoria, de 5 caracteres o más. Al responder un presupuesto, se pide registrar lo que dijo el cliente.
- [x] Al confirmar se actualizan el avance, las acciones y el historial, sin recargar la página.
- [x] Un test recorre los nueve estados y comprueba las acciones disponibles en cada uno.

#### HU-13 · Cargar diagnóstico, mano de obra y datos — M · CU-07

**Como** técnico, **quiero** registrar el diagnóstico, la mano de obra y la entrega prevista **para** armar el presupuesto.

- [x] Se pueden editar todos los campos de `UpdateOrderRequest`, también en `LISTO`. Nunca en una orden entregada o cancelada.
- [x] Cliente, técnico y falla reportada se muestran, pero no se editan.
- [x] Se envían solo los campos que cambiaron, más la nota obligatoria. Vaciar un dato opcional envía `null`.
- [x] Sin cambios, no se puede guardar. Al cerrar con cambios, pide confirmación.
- [x] La mano de obra admite 0 y hasta 2 decimales. El total se toma de la respuesta, no se calcula en el frontend.

#### HU-14 · Usar un repuesto — M · CU-08

**Como** técnico, **quiero** agregar repuestos buscándolos por nombre o SKU **para** que se descuenten del stock y sumen al total.

- [x] Un buscador con espera breve muestra nombre, SKU, precio y stock. Los agotados no se pueden elegir.
- [x] La cantidad va de 1 al stock disponible, y se ve el subtotal antes de confirmar.
- [x] Avisa que el stock se descuenta en el momento, aunque el presupuesto no esté aprobado.
- [x] `INSUFFICIENT_STOCK` se muestra en la cantidad y actualiza el stock. `ITEM_INACTIVE` actualiza la búsqueda.
- [x] Si el repuesto ya está en la orden, avisa que se agregará otro renglón.

#### HU-15 · Quitar un repuesto — S · CU-08

**Como** técnico, **quiero** quitar un repuesto que no usé **para** devolverlo al stock y corregir el total.

- [x] Pide confirmación con el nombre y la cantidad que vuelve al stock.
- [x] Envía `parts[].id`, no `partId`. Un test lo comprueba.
- [x] `ORDER_PART_NOT_FOUND` recarga la orden.

#### HU-16 · Entregar el equipo — S · CU-11

**Como** técnico, **quiero** registrar la entrega **para** cerrar la orden.

- [x] Solo aparece en `LISTO`, como acción principal.
- [x] El diálogo muestra el total a cobrar y avisa que es definitivo. La nota es opcional; vacía, no se envía.
- [x] Después, la orden queda en lectura, con su fecha de entrega.

#### HU-17 · Cancelar una orden — S · CU-12

**Como** técnico, **quiero** cancelar una orden con su motivo **para** cerrarla si el cliente no acepta.

- [x] Está disponible desde `RECIBIDO` hasta `TESTEANDO`, con un motivo de 5 a 500 caracteres.
- [x] El diálogo avisa que los repuestos vuelven al stock, cuánto queda por cobrar de mano de obra y que es definitivo.
- [x] Si la mano de obra es mayor que 0, recuerda que para no cobrarla hay que ponerla en 0 antes, y ofrece ir a editarla.

### H3 · Recepción y clientes

#### HU-07 · Elegir el cliente de una orden nueva — M · CU-03

**Como** persona que recibe un equipo, **quiero** buscar al cliente por DNI o nombre **para** no cargarlo dos veces.

- [x] Es el primer paso de "Nueva orden". Busca por parte del nombre o por DNI exacto.
- [x] Los resultados muestran nombre, DNI y teléfono, para distinguir homónimos.
- [x] Una búsqueda por nombre sin resultados sugiere revisar los acentos. El botón para crear el cliente llega con el formulario, en HU-08.
- [x] Con `?clientId=` se llega con el cliente ya elegido. El enlace desde su ficha se agrega en HU-11.

#### HU-08 · Registrar un cliente — M · CU-03, CU-04

**Como** persona que recibe un equipo, **quiero** registrar un cliente sin salir de la orden **para** no perder lo que estoy haciendo.

- [x] Una búsqueda sin resultados en "Nueva orden" ofrece crear el cliente (viene de HU-07).
- [x] El formulario sirve para "Nueva orden" y para "Clientes", que lo usa desde HU-10. Lo ya buscado, DNI o nombre, aparece cargado.
- [x] Nombre, teléfono y DNI son obligatorios. Los opcionales vacíos no se envían como `""`.
- [x] `DNI_ALREADY_EXISTS` marca el campo y ofrece usar el cliente existente.

#### HU-09 · Abrir una orden — M · CU-03

**Como** persona que recibe un equipo, **quiero** registrar el equipo y su falla **para** iniciar la reparación y darle un número al cliente.

- [x] Segundo paso, en una columna de 640 px. Tipo, marca y falla son obligatorios; volver al paso anterior conserva lo escrito.
- [x] El tipo de equipo sugiere opciones comunes y admite texto libre.
- [x] Al crear se abre el detalle y se destaca el folio, que es el número para el cliente.
- [x] Un doble clic no crea dos órdenes.
- [x] El listado suma el botón "Nueva orden" y, si no hay ninguna, ofrece crear la primera (viene de HU-03).

#### HU-10 · Consultar clientes — S · CU-04

**Como** persona del taller, **quiero** buscar clientes **para** ver sus datos de contacto.

- [ ] Listado paginado con nombre, DNI, teléfono y email, con búsqueda por nombre o DNI.
- [ ] Se puede registrar un cliente con el formulario de HU-08.

#### HU-11 · Ver y editar un cliente — M · CU-04

**Como** persona del taller, **quiero** ver la ficha de un cliente con sus reparaciones **para** conocer sus antecedentes.

- [ ] Muestra sus datos y sus órdenes paginadas (`GET /orders?dni=`), con enlace a cada una.
- [ ] Se puede editar. Se envía solo lo que cambió; vaciar email, dirección o notas envía `null`.
- [ ] Desde la ficha se puede abrir una orden nueva.

### H4 · Inventario

#### HU-18 · Consultar el catálogo — M · CU-13

**Como** técnico, **quiero** buscar repuestos y ver su stock **para** saber con qué cuento.

- [ ] Listado paginado con SKU, nombre, categoría, stock y precio, con búsqueda por nombre o SKU.
- [ ] Hay un filtro de stock bajo. "Stock bajo" y "Agotado" se indican con texto, no solo con color.
- [ ] Un ADMIN puede incluir los retirados, identificados como tales.

#### HU-19 · Ver la ficha y los movimientos — M · CU-16

**Como** persona del taller, **quiero** ver los movimientos de un repuesto **para** saber por qué cambió su stock.

- [ ] La ficha muestra los datos y los movimientos paginados: fecha, tipo, cantidad con signo según el tipo, stock resultante, persona y motivo.
- [ ] Los movimientos de una orden enlazan a ella.

#### HU-20 · Crear y editar repuestos — M · CU-14

**Como** administrador, **quiero** mantener el catálogo **para** que los técnicos usen datos correctos.

- [ ] El alta pide el stock inicial. La edición no lo muestra como campo: explica que se ajusta aparte.
- [ ] Al cambiar el precio, aclara que las órdenes existentes no cambian.
- [ ] `SKU_ALREADY_EXISTS` marca el campo y aclara que puede ser de un repuesto retirado.

#### HU-21 · Ajustar el stock — S · CU-15

**Como** administrador, **quiero** registrar ingresos y egresos con un motivo **para** que el stock coincida con la realidad.

- [ ] Dos operaciones claras, "Ingresar" y "Descontar", con el stock resultante antes de confirmar.
- [ ] La cantidad es entera, de 1 o más, y el motivo tiene de 5 a 500 caracteres.
- [ ] `INSUFFICIENT_STOCK` se muestra en la cantidad. En un repuesto retirado, no se ofrece.

#### HU-22 · Retirar y reincorporar — S · CU-14

**Como** administrador, **quiero** retirar un repuesto del catálogo **para** que no se use más, sin perder su historia.

- [ ] Retirar pide confirmación y aclara que las órdenes que lo usaron lo conservan.
- [ ] Reincorporar está disponible desde la ficha.

### H5 · Usuarios

#### HU-23 · Ver los usuarios — S · CU-17

**Como** administrador, **quiero** ver quién tiene acceso **para** controlar el personal.

- [ ] Listado paginado, con búsqueda y filtros de rol e inactivos.

#### HU-24 · Crear y editar usuarios — M · CU-17

**Como** administrador, **quiero** crear cuentas, cambiar datos y restablecer contraseñas **para** dar acceso a cada persona.

- [ ] La contraseña exige 6 caracteres o más y 72 **bytes** como máximo: los acentos ocupan más de uno.
- [ ] Al editar, la contraseña es opcional y vacía no se envía.
- [ ] `EMAIL_ALREADY_EXISTS` marca el campo. `LAST_ADMIN_REQUIRED` muestra el mensaje.
- [ ] Si el ADMIN edita su propio nombre o rol, la sesión guardada se actualiza. Si deja de ser ADMIN, sale de "Usuarios".

#### HU-25 · Desactivar y reactivar — S · CU-17

**Como** administrador, **quiero** quitar o devolver el acceso **para** que solo ingrese quien corresponde.

- [ ] Desactivar pide confirmación y aclara que tiene efecto inmediato.
- [ ] Desactivarse a uno mismo exige un aviso propio; después se cierra la sesión.

### H6 · Cierre

#### HT-07 · Revisión completa — M

- [ ] Todas las pantallas se revisan en claro y oscuro, en los cinco anchos y en ambos idiomas.
- [ ] La revisión automática de accesibilidad (axe, WCAG AA) no encuentra fallas, tampoco con diálogos abiertos.
- [ ] El flujo completo se puede hacer solo con el teclado.

#### HT-08 · Recorrido completo y publicación — M

- [ ] Playwright recorre, contra el backend local: ingreso, cliente, orden, diagnóstico, repuesto, presupuesto, reparación, prueba y entrega. Un segundo recorrido cancela una orden y comprueba que el stock vuelve.
- [ ] El sitio publicado se prueba en modo lectura contra la demo.
- [ ] El README incluye capturas, cómo levantarlo y el enlace. Se etiqueta la versión `v1.0.0`.

### Cobertura de los casos de uso

| Casos | Historias | Casos | Historias |
|---|---|---|---|
| CU-01, CU-02 | HU-01, HU-02 | CU-11 | HU-16 |
| CU-03 | HU-07, HU-08, HU-09 | CU-12 | HU-17 |
| CU-04 | HU-08, HU-10, HU-11 | CU-13 | HU-18 |
| CU-05 | HU-03 | CU-14 | HU-20, HU-22 |
| CU-06 | HU-05, HU-06 | CU-15 | HU-21 |
| CU-07 | HU-12, HU-13 | CU-16 | HU-19 |
| CU-08 | HU-14, HU-15 | CU-17 | HU-23, HU-24, HU-25 |
| CU-09, CU-10 | HU-12 | CU-18 | HU-04 |

## 7. Segunda instancia

Son historias candidatas, sin detallar: se completan al cerrar el MVP, según lo que se haya aprendido. Las que necesitan backend **empiezan por ahí** y después actualizan `guia-frontend.md`.

| # | Historia | Qué falta en el backend | Prioridad |
|---|---|---|---|
| HU-26 | Buscar órdenes por folio, nombre del cliente o varios estados | Filtros nuevos en `GET /orders` | Alta |
| HU-27 | Ver quién hizo cada cambio del historial | Nombre del usuario en `/history` | Alta |
| HU-28 | Reasignar una orden a otro técnico | Operación nueva, y lista de técnicos para TECH | Alta |
| HU-29 | Cambiar mi propia contraseña | `/auth/me` y cambio de contraseña | Alta |
| HU-30 | Tablero del taller: órdenes por estado, demoradas, stock bajo e ingresos | Endpoint de indicadores. Los conteos ya se pueden obtener con `total` | Media |
| HU-31 | Imprimir el comprobante de ingreso y el presupuesto | Nada para una versión imprimible; sí para guardar PDF | Media |
| HU-32 | Registrar pagos y saldo | Modelo de pagos | Media |
| HU-33 | Registrar la decisión del cliente como dato | Campo en la orden | Media |
| HU-34 | Adjuntar fotos del equipo | Almacenamiento de archivos | Media |
| HU-35 | Que el cliente consulte su orden por un enlace | Acceso público limitado | Media |
| HU-36 | Filtrar repuestos por categoría | Lista y filtro de categorías | Baja |
| HU-37 | Renovar la sesión sin volver a ingresar | Renovación del token | Baja |
| HU-38 | Ver los cambios de otros en el momento | Avisos en tiempo real. Como alternativa, volver a consultar cada cierto tiempo | Baja |
| HU-39 | Usar la app en portugués. Va casi al final | Mensajes en `pt` | Baja |
| HT-09 | Dibujos de PC de escritorio y all in one | Nada | Baja |

## 8. Definición de terminado

Una historia está terminada cuando:

1. Cumple sus criterios, con tests de las reglas del negocio y del flujo principal, incluido al menos un error de la API.
2. Pasan `npm run lint`, `npm run test`, `npm run build` y `npm run size`.
3. Resuelve carga, error, sin resultados y falta de permisos.
4. Es responsive: se revisó en claro y en oscuro a 360, 390, 768, 1024 y 1440 px. Nada se corta, la página no se desplaza en horizontal, no falta ninguna función en celular y las zonas táctiles miden 44 px o más.
5. Se puede usar con teclado, y los campos e íconos tienen nombre accesible.
6. Los textos están en los diccionarios y los colores salen del tema.
7. La lógica de errores usa `code`, nunca el texto del mensaje.
8. Entró por pull request y se actualizó el [seguimiento](#11-seguimiento).

## 9. Riesgos

| Riesgo | Cómo se maneja |
|---|---|
| La demo se suspende y el primer pedido puede demorar cerca de un minuto | Espera de 90 s, aviso a los 3 s y `/health` en el ingreso |
| Cada envío a `main` se publica | Ramas, pull requests y controles obligatorios desde HT-01 |
| Entre H0 y H2 el sitio publicado queda incompleto | Las secciones sin construir no aparecen en la navegación. La excepción es "Usuarios", que solo ve un ADMIN y avisa que está en construcción: sirve para probar el control de rol |
| El detalle de una orden reúne siete historias | Reglas en `domain/` y cada acción en su propio diálogo |
| El token queda en `localStorage`, expuesto si hubiera un script malicioso | Se acepta en el MVP: la API no usa cookies. No se usa HTML sin sanear ni scripts externos |
| La API cambia durante el desarrollo | Comparar los tipos con `/docs/json` al empezar cada hito |
| Los agregados de la segunda instancia crecen sin límite | Cada uno se define y se prioriza después del MVP |

## 10. Decisiones tomadas

| Tema | Decisión |
|---|---|
| **Datos del servidor** | RTK Query reemplaza a los thunks. Hecho en HT-04 |
| **Portugués** | Fuera del MVP. Se retoma casi al final del proyecto (HU-39) |
| **Nombre de la app** | "P.C.R.M" (Personal Computer Repair Manager), provisorio. Está en `APP_NAME`, `index.html` y el README, para cambiarlo fácil |
| **Responsive** | En toda la app, como condición para terminar cada historia |
| **Cuentas de demostración** | El seed ya creó en producción una cuenta ADMIN y dos TECH (sección 5 de la guía). Para mostrar el proyecto conviene compartir **solo una TECH**: una cuenta ADMIN pública permitiría cambiar contraseñas y desactivar usuarios. Las contraseñas no se escriben en el repositorio |
| **Pipeline** | El de [pipeline-para-ia.md](pipeline-para-ia.md). El JavaScript puede pesar hasta 350 kB con gzip: un 20 % más que los 289 kB medidos el 01/01/2027. Conviene bajarlo cuando las páginas carguen con `lazy` |
| **Formatos en inglés** | Los importes usan los separadores del idioma (`$ 1,235.50`), pero las fechas van siempre con el día primero, porque el taller está en Argentina |

## 11. Seguimiento

| Hito | Historias | Estado |
|---|---|---|
| H0 · Base | HT-01 y HT-04 | Hecho |
| H0 · Base | Pipeline de CI/CD | Hecho |
| H0 · Base | HT-02, HT-03, HT-05 y HT-06 | Hecho |
| H1 · Sesión y consulta | HU-01, HU-02, HU-03, HU-04, HU-05 y HU-06 | Hecho |
| H2 · Trabajo del técnico | HU-12, HU-13, HU-14, HU-15, HU-16 y HU-17 | Hecho |
| H3 · Recepción y clientes | HU-07, HU-08 y HU-09 | Hecho |
| H3 · Recepción y clientes | HU-10, HU-11 | Pendiente |
| H4 · Inventario | HU-18, HU-19, HU-20, HU-21, HU-22 | Pendiente |
| H5 · Usuarios | HU-23, HU-24, HU-25 | Pendiente |
| H6 · Cierre | HT-07, HT-08 | Pendiente |

Con HT-04 se adaptaron el ingreso, el listado y el detalle al contrato actual, y con HT-03 pasaron al tema Ciruela. El listado (HU-03) y el detalle (HU-05 y HU-06) ya siguen sus maquetas. El detalle tiene todas sus acciones definitivas (HU-12 a HU-17).
