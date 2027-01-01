# Guía del backend para el frontend

Este documento contiene lo necesario para construir el frontend del **taller de reparación de PCs** sin leer el código del backend: propósito, reglas del negocio, casos de uso y contrato de los 33 endpoints. Está pensado para copiarse al repositorio del frontend.

- **Versión:** 31/12/2026, backend en el PR #17.
- **Reemplaza** a `documentación-backend-pc-repair-management.md` y a `WorkOrderTypes.md`, que describen una API anterior. La [sección 11](#11-diferencias-con-la-documentación-anterior) lista lo que cambió.
- **Si algo no coincide con la API**, vale el OpenAPI que publica el backend: `GET /docs/json`. La página navegable está en `/docs`.

**Contenido:** [1. Propósito](#1-propósito) · [2. Conceptos](#2-conceptos) · [3. Roles y permisos](#3-roles-y-permisos) · [4. Ciclo de una orden](#4-ciclo-de-una-orden) · [5. Convenciones de la API](#5-convenciones-de-la-api) · [6. Tipos de TypeScript](#6-tipos-de-typescript) · [7. Endpoints](#7-endpoints) · [8. Casos de uso](#8-casos-de-uso) · [9. Códigos de error](#9-códigos-de-error) · [10. Lo que la API no ofrece](#10-lo-que-la-api-no-ofrece) · [11. Diferencias con la documentación anterior](#11-diferencias-con-la-documentación-anterior)

## 1. Propósito

En un taller chico, las órdenes suelen quedar en papel o en una planilla. Entonces no se sabe en qué estado está un equipo, quién usó un repuesto ni por qué cambió un total. El sistema acompaña al equipo desde que ingresa hasta que se entrega:

1. Se registra al cliente y se abre una orden con la falla que reporta.
2. Un técnico diagnostica, carga la mano de obra y los repuestos, y presupuesta.
3. Si el cliente acepta, se repara, se prueba y se entrega. Si no, se cancela.

Lo que el sistema garantiza, y el frontend debe reflejar:

- **Las etapas no se saltean.** Cada cambio guarda quién lo hizo, cuándo y por qué.
- **El stock es confiable.** Usar un repuesto lo descuenta; quitarlo o cancelar la orden lo devuelve.
- **El total se calcula solo.** Siempre es mano de obra más repuestos. Nadie lo escribe.
- **Cada técnico modifica solo sus órdenes**, aunque puede ver todas.

Lo usa el personal del taller. Los clientes no ingresan al sistema. Es un proyecto de portfolio, no comercial.

## 2. Conceptos

| Concepto | Qué es |
|---|---|
| **Usuario** | Persona del taller que inicia sesión. Es `ADMIN` o `TECH` |
| **Cliente** | Dueño del equipo. Lo identifica su DNI, que es único |
| **Orden** | Reparación de un equipo de un cliente. Tiene un `folio`: el número correlativo que se muestra a las personas. El `id` (UUID) se usa solo en las URL |
| **Técnico de la orden** | Quien creó la orden. No se puede cambiar |
| **Repuesto** (`InventoryItem`) | Artículo del catálogo, con stock y precio. Lo identifica su SKU, que es único. `nameKey` es el nombre visible, no una clave de traducción |
| **Repuesto de una orden** (`OrderPart`) | Uso de un repuesto en una orden, con cantidad y precio del momento. Tiene su propio `id`, distinto del `partId` del catálogo |
| **Movimiento de stock** | Registro de cada cambio de stock: quién, cuánto, por qué y cuánto quedó |
| **Historial** | Registro de cada cambio de una orden, con una copia de sus datos en ese momento |

## 3. Roles y permisos

| Acción | TECH | ADMIN |
|---|---|---|
| Ver órdenes, historial, clientes, repuestos y movimientos | Sí | Sí |
| Crear y editar clientes | Sí | Sí |
| Crear órdenes (queda como su técnico) | Sí | Sí |
| Modificar una orden: datos, estado, repuestos, cancelar, entregar | Solo las propias | Cualquiera |
| Crear y editar repuestos, ajustar stock, retirar del catálogo | No | Sí |
| Ver y gestionar usuarios | No | Sí |

Hay dos errores 403 distintos:

- `FORBIDDEN`: el rol no permite la operación.
- `ORDER_NOT_ASSIGNED_TO_USER`: un técnico intentó modificar una orden ajena.

El frontend debe ocultar o deshabilitar lo que el usuario no puede hacer. El backend lo controla igual.

```ts
const canModifyOrder = (user: User, order: Order) =>
  user.role === 'ADMIN' || order.technician?.id === user.id;
```

## 4. Ciclo de una orden

### Estados y cambios permitidos

| Estado | Significado | Puede pasar a | ¿Admite cambiar repuestos? | ¿Se puede cancelar? |
|---|---|---|---|---|
| `RECIBIDO` | El equipo ingresó | `DIAGNOSTICANDO` | No | Sí |
| `DIAGNOSTICANDO` | Se busca la falla | `PRESUPUESTADO` | Sí | Sí |
| `PRESUPUESTADO` | Espera la respuesta del cliente | `REPARANDO`, `ESPERANDO_REPUESTO`, `DIAGNOSTICANDO` | Sí | Sí |
| `ESPERANDO_REPUESTO` | Falta un repuesto | `REPARANDO` | Sí | Sí |
| `REPARANDO` | En reparación | `TESTEANDO`, `ESPERANDO_REPUESTO` | Sí | Sí |
| `TESTEANDO` | Se prueba la reparación | `LISTO`, `REPARANDO` | Sí | Sí |
| `LISTO` | Espera el retiro | `ENTREGADO` (con su operación), `REPARANDO` | No | No |
| `ENTREGADO` | Final | — | No | No |
| `CANCELADO` | Final | — | No | No |

La API no informa qué cambios admite una orden, así que el frontend necesita esta tabla:

```ts
/** Destinos válidos para PATCH /orders/:id/status. */
export const NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  RECIBIDO: ['DIAGNOSTICANDO'],
  DIAGNOSTICANDO: ['PRESUPUESTADO'],
  PRESUPUESTADO: ['REPARANDO', 'ESPERANDO_REPUESTO', 'DIAGNOSTICANDO'],
  ESPERANDO_REPUESTO: ['REPARANDO'],
  REPARANDO: ['TESTEANDO', 'ESPERANDO_REPUESTO'],
  TESTEANDO: ['LISTO', 'REPARANDO'],
  LISTO: ['REPARANDO'],
  ENTREGADO: [],
  CANCELADO: [],
};

const PARTS_STATUSES: readonly OrderStatus[] = [
  'DIAGNOSTICANDO',
  'PRESUPUESTADO',
  'ESPERANDO_REPUESTO',
  'REPARANDO',
  'TESTEANDO',
];

export const canChangeParts = (s: OrderStatus) => PARTS_STATUSES.includes(s);
export const canCancel = (s: OrderStatus) =>
  s === 'RECIBIDO' || PARTS_STATUSES.includes(s);
export const canDeliver = (s: OrderStatus) => s === 'LISTO';
export const canEdit = (s: OrderStatus) =>
  s !== 'ENTREGADO' && s !== 'CANCELADO';
```

Cada una de estas condiciones se combina con `canModifyOrder`.

### Reglas

- **Entregar y cancelar tienen su propia ruta.** Pedirlos por `/status` da `USE_DELIVER_OPERATION` o `USE_CANCEL_OPERATION`.
- **Pasar al estado actual es un error** (`INVALID_STATUS_TRANSITION`).
- **Cancelar** devuelve todos los repuestos al stock y los quita de la orden (`parts` queda vacío). El total queda igual a la mano de obra.
- **El precio de un repuesto se congela** al usarlo. Si después cambia en el catálogo, la orden no cambia.
- **Agregar dos veces el mismo repuesto crea dos renglones**, no suma cantidades. Para cambiar una cantidad hay que quitar el renglón y volver a agregarlo.
- **La mano de obra se puede editar** mientras la orden no esté entregada ni cancelada, incluso en `LISTO`.
- **Después de abrir la orden no se pueden cambiar** el cliente, el técnico ni la falla reportada.

## 5. Convenciones de la API

### Dirección y conexión

| Entorno | URL base |
|---|---|
| Demo publicada | `https://pc-repair-management.onrender.com` |
| Local | `http://localhost:3000` |

- No hay prefijo de versión ni `/api`. Los cuerpos y las respuestas son JSON.
- La demo se suspende sin uso. **El primer pedido puede demorar alrededor de un minuto**: conviene un tiempo de espera de 90 segundos o más y un aviso en pantalla.
- **CORS:** el backend acepta los orígenes de su variable `CORS_ORIGINS`; por defecto, cualquiera. Un origen es protocolo, dominio y puerto, **sin ruta**: un sitio en `https://usuario.github.io/mi-app/` tiene como origen `https://usuario.github.io`.
- La sesión no usa cookies. No hay que activar `withCredentials`.

Para levantar el backend local solo hace falta Docker. En su repositorio (`https://github.com/isama1978/pc-repair-management`):

```bash
docker compose up -d --build --wait
docker compose exec api node dist/database/seed
```

El segundo comando carga 54 repuestos, 4 clientes y 9 órdenes, una en cada estado. Las cuentas locales son `admin@taller.example` (ADMIN), `lucia@taller.example` y `diego@taller.example` (TECH), con la contraseña `demo1234`. Esa contraseña no es la de la demo publicada.

### Sesión

- `POST /auth/login` devuelve `access_token` y los datos del usuario. Todas las demás rutas, salvo `/health`, exigen `Authorization: Bearer <access_token>`.
- **Dura 8 horas** y no se renueva: al vencer hay que ingresar de nuevo.
- **No hay `/auth/me`.** Hay que guardar `user` junto con el token para conservar el nombre y el rol al recargar la página.
- **No hay logout en el servidor.** Cerrar sesión es borrar los datos guardados.
- La baja de un usuario o un cambio de rol tienen efecto inmediato, aunque el token siga vigente.
- Un 401 `UNAUTHORIZED` significa que la sesión falta, venció o ya no vale: hay que borrarla y volver al ingreso. Un 401 `INVALID_CREDENTIALS` solo ocurre en el login y no debe cerrar nada.

### Idioma

`Accept-Language` elige el idioma de `message` y `details`: `es` o `en`. **Si falta o es otro idioma, como `pt`, responden en inglés.** Los estados, los roles y los códigos de error no se traducen: sus etiquetas las define el frontend.

### Listados

Todos los listados paginados responden `{ items, total, page, limit }`:

| Parámetro | Por defecto | Límites |
|---|---|---|
| `page` | 1 | 1 o más. Una página inexistente responde `items: []`, sin error |
| `limit` | 20 | 1 a 100 |

`total` cuenta los resultados de todas las páginas. El orden es fijo, salvo en las órdenes, que aceptan `sort`.

**No enviar filtros vacíos.** `?search=` o `?status=` dan 400: hay que omitir el parámetro. Tampoco se aceptan parámetros desconocidos.

Los buscadores por texto (`search`, `name`) encuentran partes del valor y no distinguen mayúsculas, pero **sí los acentos**: `gomez` no encuentra a `Gómez`. `dni` y `serialNumber` buscan el valor exacto.

### Cuerpos

- **Un campo no declarado da 400** (`Este campo no se admite.`). No hay que reenviar el objeto recibido: solo los campos que admite cada ruta.
- En los `PATCH` se envían solo los campos que cambian.
- **Un campo opcional vacío se omite o se envía `null`, no `""`.** Un email o una fecha con `""` dan error. En `PATCH`, `null` borra el valor de un campo opcional.
- Los números van como número, no como texto. Los importes admiten hasta 2 decimales, y las cantidades son enteras.
- El tamaño máximo es de 100 KB.

### Respuestas

- **Un campo sin valor viene como `null`**; nunca falta.
- **Los importes son números** en la unidad de la moneda (`235.5`), sin símbolo. La API no define la moneda.
- **Toda operación sobre una orden devuelve la orden completa** (`OrderDetail`), igual que `GET /orders/:id`. No hace falta volver a pedirla. El historial es aparte y sí hay que recargarlo.
- Los `POST` de creación responden 201; todo lo demás, 200. No hay respuestas 204: `DELETE` también devuelve la orden.
- Cada respuesta trae el encabezado `X-Request-Id`, útil para reportar un error 500.

### Fechas

- Se reciben en ISO 8601 y UTC: `2026-12-31T23:11:24.795Z`.
- Se envían como `2027-01-15` o con hora y zona.
- **`deliveryDate` representa un día.** Si se envía `2027-01-15`, vuelve `2027-01-15T00:00:00.000Z`. Hay que mostrarla con `timeZone: 'UTC'`; en Argentina, la hora local mostraría el día anterior.
- **Los filtros `from` y `to` sin hora toman el día en UTC**, con ambos extremos incluidos. Para usar el día local hay que enviar el instante exacto, por ejemplo con `date.toISOString()`.

### Errores

Todos los errores tienen el mismo formato:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Hay datos inválidos. Revisá el detalle de cada campo.",
  "details": [
    { "field": "reason", "message": "Debe tener al menos 5 caracteres." }
  ],
  "timestamp": "2026-12-31T23:11:34.142Z"
}
```

- **`code` es estable:** la lógica se decide con él, nunca con el texto.
- `message` ya viene traducido y se puede mostrar.
- `details` solo tiene elementos con `VALIDATION_ERROR`. `field` es el nombre del campo enviado, así que sirve para marcarlo en el formulario. **Un campo puede aparecer varias veces**; alcanza con mostrar un mensaje.
- Los errores de reglas de negocio (`INSUFFICIENT_STOCK`, `DNI_ALREADY_EXISTS`) traen `details` vacío. Si corresponden a un campo, el frontend tiene que asociarlos por su código.
- Un error de red o de CORS no tiene cuerpo: hay que contemplar que `error.response` no exista.

## 6. Tipos de TypeScript

```ts
export type UserRole = 'ADMIN' | 'TECH';

export type OrderStatus =
  | 'RECIBIDO'
  | 'DIAGNOSTICANDO'
  | 'PRESUPUESTADO'
  | 'ESPERANDO_REPUESTO'
  | 'REPARANDO'
  | 'TESTEANDO'
  | 'LISTO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type StockMovementType =
  | 'STOCK_INICIAL'
  | 'INGRESO'
  | 'EGRESO'
  | 'USO_EN_ORDEN'
  | 'DEVOLUCION_DE_ORDEN';

/** Fecha ISO 8601 en UTC. */
export type IsoDate = string;

// ---------- Comunes ----------

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PageQuery {
  page?: number;
  limit?: number;
}

export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  details: { field: string; message: string }[];
  timestamp: IsoDate;
}

// ---------- Sesión y usuarios ----------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: IsoDate;
}

export interface CreateUserRequest {
  email: string; // máx. 255; se guarda en minúsculas
  fullName: string; // máx. 100
  role: UserRole;
  password: string; // 6 caracteres o más, máx. 72 bytes
}

export type UpdateUserRequest = Partial<CreateUserRequest>; // sin null

export interface UsersQuery extends PageQuery {
  search?: string; // parte del nombre o del email
  role?: UserRole;
  includeInactive?: boolean;
}

// ---------- Clientes ----------

export interface Client {
  id: string;
  dni: string;
  fullname: string; // con minúscula, a diferencia de User.fullName
  phone: string | null; // null solo en datos anteriores a la regla
  email: string | null;
  address: string | null;
  notes: string | null;
}

export interface CreateClientRequest {
  fullname: string; // máx. 255
  phone: string; // máx. 20
  dni: string; // máx. 40; admite letras
  email?: string | null; // máx. 255
  address?: string | null;
  notes?: string | null;
}

/** null borra email, address y notes; los demás no admiten null. */
export type UpdateClientRequest = Partial<CreateClientRequest>;

export interface ClientsQuery extends PageQuery {
  name?: string; // parte del nombre
  dni?: string; // exacto
}

// ---------- Inventario ----------

export interface InventoryItem {
  id: string;
  sku: string;
  nameKey: string; // nombre visible
  category: string | null;
  stock: number;
  unitPrice: number;
  minStockAlert: number;
  isLowStock: boolean; // stock <= minStockAlert
  isActive: boolean; // false: retirado del catálogo
  updatedAt: IsoDate;
}

export interface CreateInventoryItemRequest {
  sku: string; // máx. 50
  nameKey: string; // máx. 100
  category: string; // máx. 50
  stock: number; // entero, 0 o más
  unitPrice: number; // 0 o más
  minStockAlert?: number; // entero, 0 o más; por defecto 2
}

/** El stock no se edita: cambia con increase, decrease y las órdenes. */
export type UpdateInventoryItemRequest = Partial<
  Omit<CreateInventoryItemRequest, 'stock'>
>;

export interface AdjustStockRequest {
  quantity: number; // entero, 1 o más
  reason: string; // 5 a 500 caracteres
}

export interface InventoryQuery extends PageQuery {
  search?: string; // parte del SKU o del nombre
  lowStock?: boolean;
  includeInactive?: boolean;
}

export interface StockMovement {
  id: string;
  partId: string; // id del repuesto en el inventario
  type: StockMovementType;
  quantity: number; // siempre positiva; el tipo indica si suma o resta
  stockAfter: number;
  reason: string | null;
  user: { id: string; fullName: string } | null;
  orderId: string | null;
  createdAt: IsoDate;
}

export interface MovementsQuery extends PageQuery {
  partId?: string;
  orderId?: string;
}

// ---------- Órdenes ----------

export interface Person {
  id: string;
  fullName: string | null;
}

export interface Order {
  id: string;
  folio: number; // el número que se muestra
  status: OrderStatus;
  client: Person;
  technician: Person | null;
  equipmentType: string;
  brand: string;
  model: string | null;
  serialNumber: string | null;
  aestheticCondition: string | null;
  reportedFailure: string;
  technicalDiagnosis: string | null;
  laborCost: number;
  totalAmount: number; // laborCost + repuestos
  createdAt: IsoDate;
  updatedAt: IsoDate;
  deliveryDate: IsoDate | null; // prevista; es un día, mostrar en UTC
  deliveredAt: IsoDate | null; // real
  cancellationReason: string | null;
}

export interface OrderPart {
  id: string; // el que se usa para quitarlo de la orden
  partId: string; // id del repuesto en el inventario
  partName: string | null;
  quantity: number;
  unitPrice: number; // precio al momento de usarlo
  subtotal: number;
}

export interface OrderDetail extends Order {
  parts: OrderPart[];
}

/** Copia de la orden después de cada cambio. */
export interface OrderHistoryEntry {
  id: string;
  orderId: string;
  userId: string | null; // solo el id, sin nombre
  previousStatus: OrderStatus | null; // null al abrir la orden
  newStatus: OrderStatus; // igual al anterior si no cambió el estado
  notes: string | null;
  serialNumber: string | null;
  aestheticCondition: string | null;
  reportedFailure: string | null;
  technicalDiagnosis: string | null;
  laborCost: number | null;
  totalAmount: number | null;
  createdAt: IsoDate;
}

export interface CreateOrderRequest {
  clientId: string;
  equipmentType: string; // máx. 50; texto libre: Laptop, PC...
  brand: string; // máx. 50
  reportedFailure: string;
  model?: string; // máx. 50
  serialNumber?: string; // máx. 100
  aestheticCondition?: string;
  laborCost?: number; // 0 o más; por defecto 0
  deliveryDate?: string; // 2027-01-15
  notes?: string; // primera nota del historial
}

/** null borra los campos que lo admiten. */
export interface UpdateOrderRequest {
  notes: string; // obligatoria, 5 caracteres o más; va al historial
  equipmentType?: string; // máx. 50
  brand?: string; // máx. 50
  model?: string | null; // máx. 50
  serialNumber?: string | null; // máx. 100
  aestheticCondition?: string | null;
  technicalDiagnosis?: string | null;
  laborCost?: number;
  deliveryDate?: string | null;
}

export interface ChangeStatusRequest {
  status: Exclude<OrderStatus, 'ENTREGADO' | 'CANCELADO'>;
  notes: string; // 5 caracteres o más
}

export interface CancelOrderRequest {
  reason: string; // 5 a 500 caracteres
}

export interface DeliverOrderRequest {
  notes?: string;
}

export interface AddPartRequest {
  partId: string; // id del repuesto en el inventario
  quantity: number; // entero, 1 o más
}

export interface OrdersQuery extends PageQuery {
  status?: OrderStatus;
  technicianId?: string; // un id, o 'me' para las propias
  dni?: string; // DNI exacto del cliente
  serialNumber?: string; // exacto
  from?: string; // fecha de ingreso, desde
  to?: string; // hasta, inclusive
  sort?: 'asc' | 'desc'; // por folio; desc (por defecto): las nuevas primero
}
```

## 7. Endpoints

En la columna **Errores** no se repiten los que valen para todas las rutas: `UNAUTHORIZED` (401, salvo rutas públicas), `VALIDATION_ERROR` (400, si hay cuerpo o filtros), `INVALID_ID` (400, si hay un id en la URL que no es un UUID), `FORBIDDEN` (403, en las rutas de `ADMIN`) e `INTERNAL_SERVER_ERROR` (500).

### 7.1 Sesión

| Método y ruta | Quién | Cuerpo | Respuesta | Errores |
|---|---|---|---|---|
| `POST /auth/login` | Pública | `LoginRequest` | 200 `LoginResponse` | 401 `INVALID_CREDENTIALS` · 429 `TOO_MANY_LOGIN_ATTEMPTS` |

- `INVALID_CREDENTIALS` es igual si no existe la cuenta, la contraseña es incorrecta o el usuario está desactivado. El frontend no debe intentar distinguirlos.
- Se bloquea por 15 minutos después de 5 intentos fallidos con la misma cuenta desde la misma conexión, o de 20 en total. El mensaje indica cuánto falta.

```json
{
  "access_token": "eyJhbGciOi...",
  "user": {
    "id": "a7faa62c-ac6c-43cf-bf9e-0437c115188e",
    "email": "admin@taller.example",
    "fullName": "Ada Administradora",
    "role": "ADMIN",
    "isActive": true,
    "createdAt": "2026-12-31T23:11:20.186Z"
  }
}
```

### 7.2 Órdenes

| Método y ruta | Para qué | Cuerpo o filtros | Respuesta | Errores |
|---|---|---|---|---|
| `GET /orders` | Buscar | `OrdersQuery` | 200 `Page<Order>` (sin `parts`) | — |
| `POST /orders` | Abrir una orden | `CreateOrderRequest` | 201 `OrderDetail` | 400 `LABOR_COST_CANNOT_BE_NEGATIVE` · 404 `CLIENT_NOT_FOUND` |
| `GET /orders/:id` | Ver el detalle | — | 200 `OrderDetail` | 404 `ORDER_NOT_FOUND` |
| `PATCH /orders/:id` | Cargar diagnóstico, mano de obra y datos del equipo | `UpdateOrderRequest` | 200 `OrderDetail` | 400 `CANNOT_UPDATE_DELIVERED_ORDER`, `CANNOT_UPDATE_CANCELLED_ORDER`, `LABOR_COST_CANNOT_BE_NEGATIVE` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND` |
| `PATCH /orders/:id/status` | Cambiar el estado | `ChangeStatusRequest` | 200 `OrderDetail` | 400 `INVALID_STATUS_TRANSITION`, `USE_CANCEL_OPERATION`, `USE_DELIVER_OPERATION` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND` |
| `PATCH /orders/:id/deliver` | Entregar | `DeliverOrderRequest` (puede faltar) | 200 `OrderDetail` | 400 `INVALID_STATUS_TRANSITION` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND` |
| `PATCH /orders/:id/cancel` | Cancelar | `CancelOrderRequest` | 200 `OrderDetail` | 400 `INVALID_STATUS_TRANSITION` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND` |
| `GET /orders/:id/history` | Ver el historial | — | 200 `OrderHistoryEntry[]`, sin paginar, lo más reciente primero | 404 `ORDER_NOT_FOUND` |
| `GET /orders/:id/parts` | Ver solo los repuestos (ya vienen en el detalle) | — | 200 `OrderPart[]` | 404 `ORDER_NOT_FOUND` |
| `POST /orders/:id/parts` | Usar un repuesto | `AddPartRequest` | 201 `OrderDetail` | 400 `INSUFFICIENT_STOCK`, `CANNOT_CHANGE_PARTS_IN_STATUS`, `ITEM_INACTIVE`, `QUANTITY_MUST_BE_GREATER_THAN_ZERO` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND`, `ITEM_NOT_FOUND` |
| `DELETE /orders/:id/parts/:orderPartId` | Quitar un repuesto | — | 200 `OrderDetail` | 400 `CANNOT_CHANGE_PARTS_IN_STATUS` · 403 `ORDER_NOT_ASSIGNED_TO_USER` · 404 `ORDER_NOT_FOUND`, `ORDER_PART_NOT_FOUND` |

- **`:orderPartId` es `parts[].id`, no `parts[].partId`.** Con el segundo responde `ORDER_PART_NOT_FOUND`.
- `POST /orders` todavía acepta `clientName`, pero lo ignora. No hay que enviarlo.
- Los filtros de `GET /orders` se pueden combinar. Ejemplo: `/orders?technicianId=me&status=REPARANDO&page=1`.

Ejemplo de `OrderDetail`:

```json
{
  "id": "af71f56f-8b99-41e5-b14e-89a6cefe80d5",
  "folio": 1,
  "status": "ENTREGADO",
  "client": { "id": "0900cea6-544b-4f17-8c59-5fa83ce58242", "fullName": "Clara Gómez" },
  "technician": { "id": "b13a0f4b-5632-4ac7-9fd1-491893c7735e", "fullName": "Lucía Técnica" },
  "equipmentType": "Laptop",
  "brand": "Dell",
  "model": "Latitude 5420",
  "serialNumber": "DEMO-ORDEN-1",
  "aestheticCondition": "Tapa rayada",
  "reportedFailure": "La batería dura menos de una hora",
  "technicalDiagnosis": "Batería agotada",
  "laborCost": 60,
  "totalAmount": 130,
  "createdAt": "2026-12-31T23:11:23.993Z",
  "updatedAt": "2026-12-31T23:11:24.795Z",
  "deliveryDate": null,
  "deliveredAt": "2026-12-31T23:11:24.795Z",
  "cancellationReason": null,
  "parts": [
    {
      "id": "2b885f0d-abc8-4e77-a5d7-23e7094bd4f2",
      "partId": "dc8f7869-e2d7-476a-928a-37436a3de2c4",
      "partName": "Baterías Western Digital Modelo V13",
      "quantity": 1,
      "unitPrice": 70,
      "subtotal": 70
    }
  ]
}
```

Historial de esa misma orden, resumido y de lo más reciente a lo más antiguo:

| `previousStatus` | `newStatus` | `notes` |
|---|---|---|
| `LISTO` | `ENTREGADO` | Equipo entregado al cliente |
| `TESTEANDO` | `LISTO` | Pruebas correctas; se avisó al cliente |
| `REPARANDO` | `TESTEANDO` | Reparación terminada |
| `PRESUPUESTADO` | `REPARANDO` | Presupuesto aprobado |
| `DIAGNOSTICANDO` | `PRESUPUESTADO` | Presupuesto enviado al cliente |
| `DIAGNOSTICANDO` | `DIAGNOSTICANDO` | Repuesto agregado: Baterías Western Digital Modelo V13 × 1 |
| `DIAGNOSTICANDO` | `DIAGNOSTICANDO` | Diagnóstico terminado |
| `RECIBIDO` | `DIAGNOSTICANDO` | Empieza la revisión |
| `null` | `RECIBIDO` | Orden registrada |

Las notas automáticas (alta, repuestos y entrega sin nota) se guardan siempre en español.

### 7.3 Clientes

| Método y ruta | Para qué | Cuerpo o filtros | Respuesta | Errores |
|---|---|---|---|---|
| `GET /clients` | Buscar; ordenados por nombre | `ClientsQuery` | 200 `Page<Client>` | — |
| `GET /clients/:id` | Ver uno | — | 200 `Client` | 404 `CLIENT_NOT_FOUND` |
| `POST /clients` | Registrar | `CreateClientRequest` | 201 `Client` | 409 `DNI_ALREADY_EXISTS` |
| `PATCH /clients/:id` | Editar | `UpdateClientRequest` | 200 `Client` | 400 `CLIENT_NAME_REQUIRED`, `CLIENT_PHONE_REQUIRED`, `CLIENT_DNI_REQUIRED` (si se envían en `null`) · 404 `CLIENT_NOT_FOUND` · 409 `DNI_ALREADY_EXISTS` |

- Para ver las órdenes de un cliente: `GET /orders?dni=<dni>`.
- Si `GET /clients?dni=...` no encuentra al cliente, responde 200 con `items: []`, no 404.

```json
{
  "id": "0900cea6-544b-4f17-8c59-5fa83ce58242",
  "dni": "DEMO-1",
  "fullname": "Clara Gómez",
  "phone": "11 5555-0101",
  "email": "clara@cliente.example",
  "address": "Av. Siempreviva 742",
  "notes": null
}
```

### 7.4 Inventario

| Método y ruta | Quién | Para qué | Cuerpo o filtros | Respuesta | Errores |
|---|---|---|---|---|---|
| `GET /inventory` | Todos | Buscar; ordenados por SKU | `InventoryQuery` | 200 `Page<InventoryItem>` | — |
| `GET /inventory/:id` | Todos | Ver uno, aunque esté retirado | — | 200 `InventoryItem` | 404 `ITEM_NOT_FOUND` |
| `GET /inventory/movements` | Todos | Ver movimientos; lo más reciente primero | `MovementsQuery` | 200 `Page<StockMovement>` | — |
| `POST /inventory` | ADMIN | Dar de alta | `CreateInventoryItemRequest` | 201 `InventoryItem` | 400 `PRICE_CANNOT_BE_NEGATIVE`, `STOCK_CANNOT_BE_NEGATIVE`, `MIN_STOCK_CANNOT_BE_NEGATIVE` · 409 `SKU_ALREADY_EXISTS` |
| `PATCH /inventory/:id` | ADMIN | Editar, sin el stock | `UpdateInventoryItemRequest` | 200 `InventoryItem` | 400 `PRICE_CANNOT_BE_NEGATIVE`, `MIN_STOCK_CANNOT_BE_NEGATIVE` · 404 `ITEM_NOT_FOUND` · 409 `SKU_ALREADY_EXISTS` |
| `PATCH /inventory/:id/increase` | ADMIN | Ingresar mercadería | `AdjustStockRequest` | 200 `InventoryItem` | 400 `ITEM_INACTIVE`, `QUANTITY_MUST_BE_GREATER_THAN_ZERO` · 404 `ITEM_NOT_FOUND` |
| `PATCH /inventory/:id/decrease` | ADMIN | Registrar una merma o corrección | `AdjustStockRequest` | 200 `InventoryItem` | 400 `INSUFFICIENT_STOCK`, `ITEM_INACTIVE`, `QUANTITY_MUST_BE_GREATER_THAN_ZERO` · 404 `ITEM_NOT_FOUND` |
| `PATCH /inventory/:id/deactivate` | ADMIN | Retirar del catálogo | — | 200 `InventoryItem` | 404 `ITEM_NOT_FOUND` |
| `PATCH /inventory/:id/activate` | ADMIN | Reincorporar | — | 200 `InventoryItem` | 404 `ITEM_NOT_FOUND` |

- Los repuestos no se borran, se retiran. Un repuesto retirado no aparece en el listado, salvo con `includeInactive=true`, y no se puede usar ni ajustar. Las órdenes que ya lo usaron lo conservan.
- `quantity` siempre es positiva en los movimientos. Suman `STOCK_INICIAL`, `INGRESO` y `DEVOLUCION_DE_ORDEN`; restan `EGRESO` y `USO_EN_ORDEN`.

```json
{
  "id": "f30e7a6f-46ed-446f-bd6e-06934da60291",
  "sku": "BAT-IPH13",
  "nameKey": "Battery iPhone 13 Premium",
  "category": "Batteries",
  "stock": 5,
  "unitPrice": 4500.5,
  "minStockAlert": 2,
  "isLowStock": false,
  "isActive": true,
  "updatedAt": "2026-12-31T23:11:20.796Z"
}
```

```json
{
  "id": "2b3f23ed-43c4-464b-8ac9-7fd0e74e2e43",
  "partId": "2f5152d9-4809-4f83-87f0-460af783f476",
  "type": "USO_EN_ORDEN",
  "quantity": 1,
  "stockAfter": 13,
  "reason": null,
  "user": { "id": "b13a0f4b-5632-4ac7-9fd1-491893c7735e", "fullName": "Lucía Técnica" },
  "orderId": "daff62b3-d7d0-4316-9021-694b43564f9c",
  "createdAt": "2026-12-31T23:11:26.933Z"
}
```

### 7.5 Usuarios

Todas estas rutas son solo para `ADMIN`.

| Método y ruta | Para qué | Cuerpo o filtros | Respuesta | Errores |
|---|---|---|---|---|
| `GET /users` | Buscar; ordenados por nombre | `UsersQuery` | 200 `Page<User>` | — |
| `GET /users/:id` | Ver uno | — | 200 `User` | 404 `USER_NOT_FOUND` |
| `POST /users` | Crear | `CreateUserRequest` | 201 `User` | 400 `PASSWORD_TOO_LONG` · 409 `EMAIL_ALREADY_EXISTS` |
| `PATCH /users/:id` | Editar datos, rol o contraseña | `UpdateUserRequest` | 200 `User` | 400 `LAST_ADMIN_REQUIRED`, `PASSWORD_TOO_LONG` · 404 `USER_NOT_FOUND` · 409 `EMAIL_ALREADY_EXISTS` |
| `PATCH /users/:id/deactivate` | Quitar el acceso | — | 200 `User` | 400 `LAST_ADMIN_REQUIRED` · 404 `USER_NOT_FOUND` |
| `PATCH /users/:id/activate` | Devolver el acceso | — | 200 `User` | 404 `USER_NOT_FOUND` |

- Los usuarios no se borran, se desactivan. El listado los omite, salvo con `includeInactive=true`.
- Siempre debe quedar un administrador activo. Un administrador puede desactivarse a sí mismo si hay otro: conviene pedir confirmación, porque pierde el acceso en el acto.
- La contraseña nunca se devuelve.

### 7.6 Estado del servicio

| Método y ruta | Quién | Respuesta | Errores |
|---|---|---|---|
| `GET /health` | Pública | 200 `{ "status": "ok" }` si la API responde | — |
| `GET /health/ready` | Pública | 200 `{ "status": "ok" }` si además responde la base | 503 `SERVICE_UNAVAILABLE` |

`/health` sirve para despertar la demo al abrir la página de ingreso. Conviene llamarla una vez, no en forma periódica.

## 8. Casos de uso

Cada caso indica las llamadas en orden. Las reglas ya explicadas no se repiten.

### Sesión

**CU-01 · Iniciar sesión** (todos)
`POST /auth/login` → guardar `access_token` y `user` → ir a las órdenes. Con `TOO_MANY_LOGIN_ATTEMPTS`, mostrar el mensaje y no reintentar.

**CU-02 · Cerrar sesión o quedarse sin ella** (todos)
Borrar los datos guardados e ir al ingreso. Con un 401 `UNAUTHORIZED` se hace lo mismo y se avisa que la sesión terminó.

### Recepción

**CU-03 · Registrar el ingreso de un equipo** (todos)
1. Buscar al cliente: `GET /clients?dni=` o `GET /clients?name=`.
2. Si no existe, crearlo en el mismo flujo: `POST /clients`. Con `DNI_ALREADY_EXISTS`, ofrecer el cliente existente buscándolo por DNI.
3. `POST /orders` con `clientId`, equipo y falla. El técnico es quien está conectado.
4. Mostrar el `folio` de la respuesta: es el número para el cliente.

**CU-04 · Consultar y editar clientes** (todos)
`GET /clients` → `GET /clients/:id` junto con `GET /orders?dni=` para mostrar sus reparaciones → `PATCH /clients/:id`.

### Trabajo del técnico

**CU-05 · Ver el trabajo pendiente** (todos)
`GET /orders?technicianId=me`, con filtro por estado. Para ver todas, sin `technicianId`. La API filtra por un solo estado a la vez.

**CU-06 · Consultar una orden** (todos)
`GET /orders/:id` y `GET /orders/:id/history` en paralelo. Mostrar solo las acciones que permiten el estado y el usuario ([sección 4](#4-ciclo-de-una-orden)).

**CU-07 · Diagnosticar** (técnico de la orden o ADMIN)
1. `PATCH /orders/:id/status` a `DIAGNOSTICANDO`.
2. `PATCH /orders/:id` con `technicalDiagnosis`, `laborCost` y, si corresponde, `deliveryDate`.
3. Agregar los repuestos previstos (CU-08).

**CU-08 · Usar o quitar un repuesto** (técnico de la orden o ADMIN)
- Buscar con `GET /inventory?search=` y agregar con `POST /orders/:id/parts`. Limitar la cantidad al `stock` recibido, pero contemplar `INSUFFICIENT_STOCK`: otro técnico pudo usarlo antes. En ese caso, volver a consultar el repuesto.
- Quitar con `DELETE /orders/:id/parts/:orderPartId`.
- El stock se descuenta al agregarlo, aunque el presupuesto no esté aprobado.

**CU-09 · Presupuestar y registrar la respuesta** (técnico de la orden o ADMIN)
1. `PATCH .../status` a `PRESUPUESTADO`. El presupuesto es `totalAmount`.
2. Según la respuesta del cliente: `REPARANDO` si acepta, `ESPERANDO_REPUESTO` si falta algo, `DIAGNOSTICANDO` si hay que revisarlo, o cancelar si lo rechaza (CU-12).

La API no tiene un campo para la decisión del cliente: se escribe en `notes`.

**CU-10 · Reparar y probar** (técnico de la orden o ADMIN)
`REPARANDO` → `TESTEANDO` → `LISTO`, cada uno con `PATCH .../status` y su nota. Si falla la prueba, vuelve a `REPARANDO`.

**CU-11 · Entregar** (técnico de la orden o ADMIN)
Solo desde `LISTO`. Mostrar el total a cobrar, confirmar y llamar a `PATCH /orders/:id/deliver`. Es definitivo. La API no registra pagos.

**CU-12 · Cancelar** (técnico de la orden o ADMIN)
Pedir el motivo y confirmar, avisando que los repuestos vuelven al stock, que queda por cobrar la mano de obra (`laborCost`) y que es definitivo. Después, `PATCH /orders/:id/cancel`. Si no se va a cobrar nada, primero hay que poner `laborCost` en 0 con `PATCH /orders/:id`: una orden cancelada ya no se edita.

### Inventario

**CU-13 · Consultar el catálogo** (todos)
`GET /inventory` con buscador. Para detectar faltantes, `lowStock=true`; con `stock === 0` está agotado.

**CU-14 · Mantener el catálogo** (ADMIN)
`POST /inventory`, `PATCH /inventory/:id`, `.../deactivate` y `.../activate`. Cambiar un precio no afecta a las órdenes que ya usaron el repuesto.

**CU-15 · Ajustar el stock** (ADMIN)
`PATCH /inventory/:id/increase` por una compra, o `.../decrease` por roturas o correcciones, siempre con un motivo.

**CU-16 · Ver de dónde sale el stock** (todos)
`GET /inventory/movements?partId=` en la ficha de un repuesto, u `orderId=` para una orden. Incluye el nombre del usuario.

### Administración

**CU-17 · Gestionar usuarios** (ADMIN)
`GET /users`, `POST /users`, `PATCH /users/:id`, `.../deactivate` y `.../activate`. Para restablecer una contraseña olvidada, `PATCH /users/:id` con `password`.

**CU-18 · Supervisar el taller** (ADMIN)
`GET /orders?technicianId=<id>`, con los técnicos de `GET /users?role=TECH`. Puede modificar cualquier orden.

### Pantallas sugeridas

| Pantalla | Casos | Quién |
|---|---|---|
| Ingreso | CU-01 | Pública |
| Órdenes: listado con filtros | CU-05, CU-18 | Todos |
| Nueva orden | CU-03 | Todos |
| Detalle de una orden: datos, repuestos, historial y acciones | CU-06 a CU-12 | Todos; las acciones, según permisos |
| Clientes: listado y ficha | CU-04 | Todos |
| Inventario: listado y ficha con movimientos | CU-13 a CU-16 | Todos; los cambios, solo ADMIN |
| Usuarios | CU-17 | ADMIN |

## 9. Códigos de error

| Código | Estado | Cuándo | Qué hacer en el frontend |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | Algún campo no es válido | Marcar los campos de `details` |
| `INVALID_DATA` | 400 | Un valor no entra en la base: muy grande, o `null` donde no se admite | Mostrar el mensaje |
| `INVALID_ID` | 400 | El id de la URL no es un UUID | Tratarlo como no encontrado |
| `BAD_REQUEST` | 400 | El JSON está mal formado | Es un error del frontend |
| `UNAUTHORIZED` | 401 | Falta la sesión, venció o el usuario fue desactivado | Borrar la sesión e ir al ingreso |
| `INVALID_CREDENTIALS` | 401 | Login incorrecto | Mostrar el mensaje en el formulario |
| `FORBIDDEN` | 403 | El rol no alcanza | Mostrar el mensaje; revisar por qué se ofrecía la acción |
| `ORDER_NOT_ASSIGNED_TO_USER` | 403 | La orden es de otro técnico | Mostrar la orden en modo lectura |
| `ROUTE_NOT_FOUND` | 404 | La ruta no existe | Es un error del frontend |
| `CLIENT_NOT_FOUND` | 404 | No existe el cliente | Mostrar "no encontrado" |
| `ORDER_NOT_FOUND` | 404 | No existe la orden | Mostrar "no encontrado" |
| `ITEM_NOT_FOUND` | 404 | No existe el repuesto | Mostrar "no encontrado" |
| `USER_NOT_FOUND` | 404 | No existe el usuario | Mostrar "no encontrado" |
| `ORDER_PART_NOT_FOUND` | 404 | El repuesto ya no está en la orden, o se envió `partId` | Recargar la orden |
| `DNI_ALREADY_EXISTS` | 409 | DNI repetido | Asociarlo al campo `dni` |
| `SKU_ALREADY_EXISTS` | 409 | SKU repetido, incluso de un repuesto retirado | Asociarlo al campo `sku` |
| `EMAIL_ALREADY_EXISTS` | 409 | Email repetido, sin distinguir mayúsculas | Asociarlo al campo `email` |
| `PAYLOAD_TOO_LARGE` | 413 | Más de 100 KB | Mostrar el mensaje |
| `TOO_MANY_LOGIN_ATTEMPTS` | 429 | Demasiados ingresos fallidos | Mostrar el mensaje, que indica los minutos |
| `INTERNAL_SERVER_ERROR` | 500 | Error inesperado | Mostrar el mensaje y el `X-Request-Id` |
| `SERVICE_UNAVAILABLE` | 503 | La base no responde (`/health/ready`) | Ofrecer reintentar |
| `INVALID_STATUS_TRANSITION` | 400 | El estado actual no permite el cambio | Recargar la orden: pudo cambiarla otra persona |
| `USE_CANCEL_OPERATION`, `USE_DELIVER_OPERATION` | 400 | Se pidió cancelar o entregar por `/status` | Usar la ruta propia |
| `CANNOT_CHANGE_PARTS_IN_STATUS` | 400 | El estado no admite cambiar repuestos | Recargar la orden |
| `CANNOT_UPDATE_DELIVERED_ORDER`, `CANNOT_UPDATE_CANCELLED_ORDER` | 400 | La orden está cerrada | Recargar la orden |
| `INSUFFICIENT_STOCK` | 400 | No alcanza el stock; el mensaje dice cuánto hay | Asociarlo a la cantidad y actualizar el repuesto |
| `ITEM_INACTIVE` | 400 | El repuesto está retirado | Actualizar el catálogo |
| `QUANTITY_MUST_BE_GREATER_THAN_ZERO` | 400 | Cantidad 0 o negativa | Validarlo en el formulario |
| `LABOR_COST_CANNOT_BE_NEGATIVE` | 400 | Mano de obra negativa | Validarlo en el formulario |
| `PRICE_CANNOT_BE_NEGATIVE`, `STOCK_CANNOT_BE_NEGATIVE`, `MIN_STOCK_CANNOT_BE_NEGATIVE` | 400 | Valores negativos en un repuesto | Validarlo en el formulario |
| `PASSWORD_TOO_LONG` | 400 | Más de 72 bytes | Asociarlo al campo `password` |
| `LAST_ADMIN_REQUIRED` | 400 | Se quitaría al último administrador activo | Mostrar el mensaje |
| `CLIENT_NAME_REQUIRED`, `CLIENT_PHONE_REQUIRED`, `CLIENT_DNI_REQUIRED` | 400 | Se envió `null` en un dato obligatorio | Validarlo en el formulario |

Quedan otros códigos de respaldo que las validaciones anteriores evitan en el uso normal, como `EQUIPMENT_BRAND_REQUIRED` (una marca con solo espacios al crear la orden). Para cualquier código desconocido alcanza con mostrar `message`.

## 10. Lo que la API no ofrece

No hay que inventar llamadas para esto. Si una pantalla lo necesita, primero hay que agregarlo al backend.

| Falta | Alternativa actual |
|---|---|
| Datos del usuario conectado (`/auth/me`) y renovación del token | Guardar `user` del login |
| Que cada usuario cambie su contraseña | La cambia un ADMIN |
| Reasignar una orden a otro técnico | Ninguna |
| Nombre del usuario en el historial (solo `userId`) | Compararlo con `order.technician` y con el usuario conectado. Un ADMIN puede consultar `/users/:id`; un TECH, no |
| Lista de técnicos para un TECH | Ofrecer "mis órdenes" y "todas" |
| Decisión del cliente sobre el presupuesto | Estado y `notes` |
| Buscar órdenes por folio, nombre del cliente o varios estados | Filtros por DNI, número de serie, técnico, estado y fechas |
| Indicadores o totales del taller | Con `limit=1`, `total` da la cantidad de cada filtro |
| Lista de categorías de repuestos o filtro por categoría | Texto libre |
| Pagos, comprobantes, fotos o adjuntos | Ninguna |
| Consulta del estado para el cliente | Ninguna |
| Avisos en tiempo real | Volver a consultar |
| Borrar clientes, órdenes, repuestos o usuarios | Cancelar, retirar o desactivar |

## 11. Diferencias con la documentación anterior

El código actual del frontend (`authService`, `workOrdersService` y `types/index.ts`) y las especificaciones `speckit.*` siguen la documentación anterior. Hay que actualizarlos.

### Rutas

| Antes | Ahora |
|---|---|
| `GET /orders/my-orders` | `GET /orders?technicianId=me` |
| `GET /orders/:dni/dni` | `GET /orders?dni=` |
| `GET /orders/:serialNumber/serial-number` | `GET /orders?serialNumber=` |
| `GET /orders/:status/orders` | `GET /orders?status=` |
| `DELETE /orders/:orderId/parts/:partId` | `DELETE /orders/:id/parts/:orderPartId`, con `parts[].id` |
| `GET /inventory/low-stock` | `GET /inventory?lowStock=true` |
| `GET /clients/:dni` | `GET /clients?dni=` |
| `GET /clients/:name` | `GET /clients?name=` |
| `PATCH /clients/id/:id` | `PATCH /clients/:id` |
| — | Nuevas: `GET /orders/:id`, `PATCH /orders/:id`, `PATCH /orders/:id/deliver`, `GET /inventory/:id`, `GET /inventory/movements`, `activate` y `deactivate`, todo `/users` y `/health` |

### Datos

| Antes | Ahora |
|---|---|
| Estados `RECEIVED`, `IN_PROGRESS`, `READY`, `DELIVERED`, `CANCELLED` | Los nueve estados en español de la [sección 4](#4-ciclo-de-una-orden) |
| Los listados eran un arreglo | `{ items, total, page, limit }` |
| `{ message, item }`, `{ message, newStock }`, `{ message, newTotalAmount }` | Se devuelve directamente el objeto actualizado |
| `{ props: WorkOrder }` | Se devuelve la orden, sin envoltorio |
| `clientId`, `clientName` y `technicianId` en la orden | `client: { id, fullName }` y `technician: { id, fullName } \| null` |
| `model` siempre presente | Puede ser `null` |
| Cancelar con `{ notes }` | `{ reason }`, obligatorio, de 5 a 500 caracteres |
| Cambiar el estado con `{ status }` | `{ status, notes }`, con nota obligatoria |
| Ajustar stock con `{ quantity }` | `{ quantity, reason }`, solo para ADMIN |
| Repuesto de una orden con `nameKey` y `totalPrice` | `partName` y `subtotal` |
| Historial con `changeDescription` y `timestamp` | `notes` y `createdAt`, más la copia de los datos |
| Cliente con `fullName` | `fullname` |
| Contraseña `123` en los ejemplos | 6 caracteres o más al crearla |
| Los roles no se controlaban | Se controlan en cada pedido |
