# Laboratorio extra 14 — El checkout de la tienda revisado por pruebas

**Estudiante:** Yajaira Mancilla  
**Modalidad:** trabajo individual  
**Curso:** Desarrollo de Aplicaciones Empresariales  
**Docente:** Michael Montgomery Rosell  
**Sección:** 4-C24-A  
**Repositorio base:** `https://github.com/Hellscythe25/dae-s14-tienda-revisada-por-pruebas`  
**Carpeta del laboratorio:** `Semana 14 - Extra/`

---

## Resumen

Se partió del repositorio base del docente, guardado sin cambios en el primer commit. Se escribieron los cinco módulos de `src/shop/` contra sus pruebas. Después se revisaron los mismos cinco módulos «escritos por una IA» en `src/ai/`, se clasificaron sus seis fallos y se corrigieron uno por uno, con un commit por arreglo.

| Medición | Antes | Después |
|----------|-------|---------|
| `npm test` (mis módulos, `src/shop`) | 18 pasan, 80 fallan | **98 pasan, 0 fallan** |
| `npm run compuerta` | RECHAZAR, código 1 | **ACEPTAR, código 0** |
| `npm run test:ai` (módulos de la IA) | 71 pasan, 27 fallan | **98 pasan, 0 fallan** |
| `npm run compuerta -- --origen ai` | RECHAZAR, código 1 | **ACEPTAR, código 0** |
| `npm run build` | — | correcto |

**Nombre y estilo de la tienda.** El repositorio base la llamaba «Tienda DAE». Como el catálogo es de tecnología (teclados, ratones, monitores y audio), se renombró a **TecnoDAE — Tienda de tecnología** y se le dio un estilo oscuro de tienda de periféricos gamer: fondo casi negro, un solo acento verde neón para lo accionable (botones principales, precios, paso actual y foco), tipografía técnica Bahnschrift para títulos y precios, y tarjetas que se elevan al pasar el cursor. El cambio toca solo el encabezado (`src/App.jsx`), el título de la pestaña (`index.html`) y la hoja de estilos (`src/styles.css`). No se instalaron paquetes, porque `AGENTS.md` lo prohíbe. Ninguna prueba depende del nombre ni de los estilos: después del cambio, las 98 pruebas y las dos compuertas siguen en verde.

### Registro de trabajo

El laboratorio lo realizó una sola estudiante. Se usó un agente de IA (Claude Code) bajo el contrato `AGENTS.md`; su uso se detalla en la sección 8.

| Parte | Pasos | Responsable |
|-------|-------|-------------|
| Estado inicial, lectura del código y validador | 1, 2, 4 | Yajaira Mancilla |
| `filterProducts`, `validateOrder`, `orderTotal` | 3, 5, 6 | Yajaira Mancilla (con agente, sección 8) |
| `createOrder`, `useCheckout` | 7, 8 | Yajaira Mancilla (con agente, sección 8) |
| Recorrido en el navegador y compuerta | 9, 10 | Yajaira Mancilla |
| Revisión, clasificación y arreglo de `src/ai/` | 11–16 | Yajaira Mancilla (con agente, sección 8) |
| Dónde vive cada dato, frontera y uso de IA | 17–19 | Yajaira Mancilla |

### Relación con la rúbrica

| Criterio (5 pts c/u) | Dónde se evidencia |
|----------------------|--------------------|
| 1. `filterProducts`, `validateOrder` y `orderTotal` con las reglas y el dinero en enteros | Secciones 2.1, 2.2 y 2.3 |
| 2. `createOrder` y `useCheckout`: el servidor no se fía y el estado sobrevive a los pasos | Secciones 2.4, 2.5 y 3 |
| 3. Revisión de la IA con pruebas, validador y compuerta; seis fallos clasificados | Secciones 4 y 5 |
| 4. Dónde vive cada dato, por qué la interfaz no es la frontera y uso de IA | Secciones 6, 7 y 8 |

---

## 1. Estado inicial y lectura del código (pasos 1, 2 y 4)

### 1.1 Puesta en marcha

`node -v` devolvió `v24.21.0`, que cumple el mínimo de 20.19. Luego se ejecutaron `npm install` y `npm run dev`.

En el navegador, la tienda se dibuja, pero:

- el buscador no filtra: con «mouse» siguen apareciendo 8 productos;
- el total del carrito sale en `S/ 0.00`;
- el checkout no avanza: lo escrito en «Nombre» no queda en el campo y «Continuar» se queda en el paso 1.

![Estado inicial: el buscador no filtra](evidencias/capturas/00a-inicial-buscador-no-filtra.png)

![Estado inicial: el total del carrito sale en cero](evidencias/capturas/00b-inicial-total-cero.png)

![Estado inicial: el checkout no avanza](evidencias/capturas/00c-inicial-checkout-no-avanza.png)

### 1.2 Qué puede y qué no puede hacer el agente (`AGENTS.md`)

| Puede | No puede |
|-------|----------|
| Editar solo los cinco módulos de `src/shop/` y, en la parte 6, los de `src/ai/` | Tocar pruebas, pantallas, `src/lib/`, `src/data/`, `scripts/`, `pedidos/`, `package.json` ni `.env.*` |
| Correr las pruebas de un archivo, `npm run build`, la compuerta y el validador | Instalar paquetes, cambiar versiones, hacer `git push` o borrar archivos |
| Proponer cambios en un archivo por turno y explicarlos en dos frases | Cobrar, enviar un pedido real o llamar a un servicio de pago |
| Dejar una bitácora de cada turno | Usar el `price` o el `total` del navegador en el servidor, o decidir reglas de negocio |
| — | Dar por terminado algo en rojo: el trabajo termina con la compuerta en 0 |

### 1.3 `npm test` al empezar

```text
 ❯ src/test/createOrder.test.js    (12 tests | 10 failed)
 ❯ src/test/filterProducts.test.js (10 tests |  7 failed)
 ❯ src/test/validateOrder.test.js  (25 tests | 24 failed)
 ❯ src/test/useCheckout.test.jsx   (18 tests | 14 failed)
 ❯ src/test/Catalog.test.jsx       ( 7 tests |  5 failed)
 ❯ src/test/cli.test.js            ( 6 tests |  5 failed)
 ❯ src/test/orderTotal.test.js     ( 9 tests |  7 failed)
 ❯ src/test/App.test.jsx           ( 4 tests |  2 failed)
 ❯ src/test/Checkout.test.jsx      ( 7 tests |  6 failed)
 Test Files  9 failed (9)
      Tests  80 failed | 18 passed (98)
```

Salida completa en `evidencias/01-npm-test-inicial.txt`.

### 1.4 Respuestas del paso 2

**¿Qué simula `api.js` y por qué espera 400 ms?** Simula la vista de Django REST Framework que recibe el pedido por `POST`: `placeOrder` llama a `createOrder` (la lógica del servidor) con el catálogo del servidor. La espera de 400 ms imita la latencia de la red. Sin esa espera no habría un momento «en vuelo», y no se podría ver el estado `submitting` ni el riesgo de un segundo clic mientras el primer pedido viaja.

**¿Qué guarda cada línea del carrito y por qué ese precio es «del cliente»?** Cada línea guarda `{ productId, qty, price }`, y `price` es el precio que tenía el producto cuando se agregó. Ese precio vive en el navegador y en `localStorage`: puede quedar desactualizado si el catálogo cambia, y cualquiera puede editarlo. Por eso es solo informativo y el servidor no debe creérselo.

**¿Por qué `useCheckout` recibe `createOrder` como argumento?** Por inyección de dependencias, como `fetchPlans` en la S11. El hook no sabe si habla con la simulación, con Django o con una función de prueba. Así las pruebas controlan cuándo y cómo responde el servidor (con `deferred()` dejan el pedido en vuelo y prueban el doble envío) sin esperar 400 ms reales.

### 1.5 El validador sin pantalla antes de escribir `validateOrder` (paso 4)

```text
> npm run validar -- pedidos/ok.json
OK pedido válido: 1 línea(s), total S/ 0.00 (envío S/ 0.00)
codigo de salida: 0

> npm run validar -- pedidos/email-malo.json
OK pedido válido: 1 línea(s), total S/ 0.00 (envío S/ 0.00)
codigo de salida: 0
```

| Código | Significado |
|--------|-------------|
| `0` | El pedido es válido. |
| `1` | El pedido es inválido; se listan sus errores. |
| `2` | No se pudo decidir: uso incorrecto, archivo ilegible o error interno al calcular el total. |

El segundo pedido se da por bueno porque el `validateOrder` inicial es un esqueleto que siempre devuelve `[]`: sin errores, el validador concluye «válido». El código 0 solo significa «el validador no encontró nada», no «el pedido está bien». El validador es tan bueno como la regla que aplica.

---

## 2. Los cinco módulos de `src/shop/` (pasos 3, 5, 6, 7 y 8)

### 2.1 `filterProducts` (paso 3)

```javascript
export function filterProducts(products, { query = "", category = "all", maxPrice = null } = {}) {
  const text = String(query ?? "").trim().toLowerCase();
  const anyCategory = category === "all" || category === "" || category == null;
  const anyPrice = maxPrice === null || maxPrice === undefined;

  return products.filter((product) => {
    const matchesText = text === "" || product.name.toLowerCase().includes(text);
    const matchesCategory = anyCategory || product.category === category;
    const matchesPrice = anyPrice || product.price <= maxPrice;
    return matchesText && matchesCategory && matchesPrice;
  });
}
```

`npm test -- filterProducts`: **10 pasan de 10**. En el navegador, «mouse» muestra 2 productos, «mouse» + Teclados muestra 0, y «mouse» + Ratones + máximo S/ 60 muestra 1.

![Filtros combinados en el navegador](evidencias/capturas/02-filtros-combinados.png)

**¿Por qué «mouse» con «Ratones» no basta?** Porque todos los productos con «mouse» en el nombre están en la categoría Ratones. Los dos filtros eligen el mismo conjunto, así que combinarlos con AND o con OR da el mismo resultado. El par que lo demuestra es uno donde los filtros **no se superponen**: «mouse» + «Teclados». Debe dar vacío. Con OR aparecen 4 productos:

```text
{"query":"mouse","category":"Ratones"}  | IA: Mouse inalámbrico M3, Mouse gamer G502 | mío: Mouse inalámbrico M3, Mouse gamer G502
{"query":"mouse","category":"Teclados"} | IA: Teclado mecánico K87, Teclado compacto K60, Mouse inalámbrico M3, Mouse gamer G502 | mío: (vacío)
```

### 2.2 `validateOrder` (paso 5)

```javascript
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^9\d{8}$/;
const text = (value) => (typeof value === "string" ? value.trim() : null);

function validateLine(line, index, catalog) {
  const field = `lines[${index}]`;
  const product = catalog.find((p) => p.id === line?.productId);
  if (!product) return { field, code: "producto" };
  if (!Number.isInteger(line.qty) || line.qty < 1) return { field, code: "cantidad" };
  if (line.qty > product.stock) return { field, code: "stock" };
  return null;
}

export function validateOrder(order, catalog) {
  const errors = [];
  const customer = order?.customer ?? {};
  const name = text(customer.name);
  if (name === null || name.length < 3) errors.push({ field: "name", code: "nombre" });
  const email = text(customer.email);
  if (email === null || !EMAIL.test(email)) errors.push({ field: "email", code: "email" });
  const phone = text(customer.phone);
  if (phone === null || !PHONE.test(phone)) errors.push({ field: "phone", code: "telefono" });
  const address = text(customer.address);
  if (address === null || address.length < 5) errors.push({ field: "address", code: "direccion" });

  const lines = Array.isArray(order?.lines) ? order.lines : [];
  if (lines.length === 0) {
    errors.push({ field: "lines", code: "vacio" });
  } else {
    lines.forEach((line, index) => {
      const error = validateLine(line, index, catalog);
      if (error) errors.push(error);
    });
  }

  if (!PAYMENT_METHODS.includes(order?.payment?.method)) errors.push({ field: "payment", code: "pago" });
  return errors;
}
```

`npm test -- validateOrder`: **25 pasan de 25**. Validador con los cuatro pedidos:

```text
> npm run validar -- pedidos/ok.json
OK pedido válido: 1 línea(s), total S/ 0.00 (envío S/ 0.00)          -> código 0
> npm run validar -- pedidos/email-malo.json
ERROR pedido inválido: 1 problema(s)
  - email: email                                                      -> código 1
> npm run validar -- pedidos/cantidad-mal.json
ERROR pedido inválido: 2 problema(s)
  - lines[0]: stock
  - lines[1]: producto                                                -> código 1
> npm run validar -- pedidos/precio-alterado.json
OK pedido válido: 1 línea(s), total S/ 0.00 (envío S/ 0.00)          -> código 0
```

El total todavía sale en cero porque en ese momento `orderTotal` seguía sin escribir.

### 2.3 `orderTotal` (paso 6)

```javascript
export const SHIPPING_COST = 1000; // S/ 10.00
export const FREE_SHIPPING_FROM = 20000; // free shipping from S/ 200.00, inclusive

export function orderTotal(lines, catalog) {
  let subtotal = 0;
  for (const line of lines) {
    const product = catalog.find((p) => p.id === line.productId);
    if (!product) throw new Error(`Producto desconocido: ${line.productId}`);
    subtotal += product.price * line.qty;
  }
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
  return { subtotal, shipping, total: subtotal + shipping };
}
```

`npm test -- orderTotal`: **9 pasan de 9**. Validador con `pedidos/precio-alterado.json`:

```text
> npm run validar -- pedidos/precio-alterado.json --json
{ "valid": true, "errors": [], "totals": { "subtotal": 59900, "shipping": 0, "total": 59900 } }
```

El pedido dice que el Monitor 24 pulgadas cuesta `price: 1` (S/ 0.01) y que el total es `1` (S/ 0.01). `orderTotal` calcula **S/ 599.00** con envío gratis, porque busca el precio en el catálogo (`59900`) e ignora `line.price`. Como 599.00 supera 200.00, no se cobra envío.

**¿Por qué céntimos enteros?** Los números con decimales de JavaScript son binarios de punto flotante y no representan exactamente 0.1: `0.1 + 0.2` da `0.30000000000000004`. Con enteros en céntimos, sumas y multiplicaciones son exactas, el límite `>= 20000` se compara sin error y solo se formatea a soles al mostrar.

### 2.4 `createOrder`: el servidor no se fía del navegador (paso 7)

```javascript
let counter = 0;

export async function createOrder(payload, catalog) {
  const errors = validateOrder(payload, catalog);
  if (errors.length > 0) throw Object.assign(new Error("Pedido inválido"), { errors });

  const { subtotal, shipping, total } = orderTotal(payload.lines, catalog);
  const lines = payload.lines.map(({ productId, qty }) => {
    const product = catalog.find((p) => p.id === productId);
    return { productId, name: product.name, qty, unitPrice: product.price };
  });

  counter += 1;
  return {
    id: `PED-${String(counter).padStart(4, "0")}`,
    status: "creado",
    customer: { ...payload.customer },
    payment: { method: payload.payment.method },
    lines, subtotal, shipping, total,
  };
}
```

`npm test -- createOrder`: **12 pasan de 12**.

**Ejemplo de alguien que llama a la API sin la pantalla.** El archivo `evidencias/ataque-api.mjs` llama a `createOrder` directamente con pedidos armados a mano, como haría alguien con `curl` o Postman:

```text
precio y total inventados (monitor a S/ 0.01)
  -> creado PED-0001: total 59900, lineas [{"productId":5,"name":"Monitor 24 pulgadas","qty":1,"unitPrice":59900}]
cantidad inventada (50 parlantes, hay 1)
  -> Pedido inválido: [{"field":"lines[0]","code":"stock"}]
cantidad negativa para restar dinero
  -> Pedido inválido: [{"field":"lines[1]","code":"cantidad"}]
```

El pedido con precio inventado se crea, pero cobra S/ 599.00, el precio del catálogo. Los pedidos con cantidades imposibles se rechazan con la lista de errores.

### 2.5 `useCheckout`: pasos, formulario y doble envío (paso 8)

```javascript
const FIELDS_BY_STEP = { datos: ["name", "email", "phone", "address"], pago: ["payment"], resumen: [] };

export function useCheckout({ lines, catalog, createOrder }) {
  const [step, setStep] = useState("datos");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const next = () => {
    const fields = FIELDS_BY_STEP[step];
    if (!fields || step === "resumen") return false;
    const found = validateOrder(toPayload(), catalog).filter((e) => fields.includes(e.field));
    if (found.length > 0) {
      setErrors(Object.fromEntries(found.map((e) => [e.field, e.code])));
      return false;
    }
    setErrors({});
    setStep(STEPS[STEPS.indexOf(step) + 1]);
    return true;
  };

  const submit = async () => {
    if (step !== "resumen" || inFlight.current) return null;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const payload = toPayload();
      const created = await createOrder({ ...payload, total: orderTotal(payload.lines, catalog).total });
      setOrder(created);
      setStep("confirmado");
      return created;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };
  // back(), reset() and toPayload() complete the hook (see src/shop/useCheckout.js)
}
```

`npm test -- useCheckout`: **18 pasan de 18**.

**¿Por qué `submitting` no basta para impedir dos envíos en el mismo instante?** `submitting` es estado de React: `setSubmitting(true)` no cambia la variable que ya leyó el clic en curso, solo pide un nuevo dibujado. Si dos llamadas a `submit` ocurren antes de ese dibujado, las dos leen `submitting === false` y las dos llaman a `createOrder`. En su lugar se usa una referencia, `useRef`: `inFlight.current = true` cambia en el acto, de forma sincrónica, y la segunda llamada del mismo instante ya la ve ocupada y no envía nada.

---

## 3. Compra completa en el navegador y compuerta (pasos 9 y 10)

### 3.1 Recorrido

Se agregaron 2 «Mouse inalámbrico M3» desde el catálogo y 1 «Audífonos con micrófono» desde el detalle. Subtotal S/ 193.00, envío S/ 10.00, total provisional S/ 203.00.

![Detalle de producto](evidencias/capturas/03-detalle-producto.png)

![Carrito con total provisional](evidencias/capturas/04-carrito-total-provisional.png)

| Paso | Dato inválido escrito | Qué mostró la interfaz |
|------|-----------------------|------------------------|
| 1. Datos | correo `ana-sin-arroba` | «El correo no es válido.» y no avanza |
| 2. Pago | medio `efectivo` (opción añadida al select con las herramientas del navegador) | «Elige un medio de pago.» y no avanza |
| 3. Resumen | 5 parlantes con 1 en stock, escrito a mano en el carrito | El servidor rechaza: «No se pudo crear el pedido: Pedido inválido (stock)» y se queda en el resumen |

![Paso 1 con correo inválido](evidencias/capturas/05-paso-datos-error.png)

![Paso 2 con medio de pago inválido](evidencias/capturas/06-paso-pago-error.png)

Con «Atrás» desde el pago se vuelve a «Datos» y los cuatro campos siguen escritos: `Ana Torres | ana@example.com | 987654321 | Av. Cayma 123, Arequipa`. Al volver a «Pago», el medio elegido (Yape) también se conserva.

![Atrás conserva lo escrito](evidencias/capturas/07-atras-conserva-datos.png)

![Resumen](evidencias/capturas/08-resumen.png)

Al pagar se creó `PED-0001`, con total cobrado S/ 203.00 y precios del catálogo. El carrito quedó vacío.

![Pedido creado](evidencias/capturas/09-pedido-creado.png)

**Cantidad sobre las existencias.** En el carrito se escribió 5 en la cantidad del Parlante portátil, que tiene 1 en stock. El total provisional subió a S/ 550.00: el carrito no lo impide, porque solo ayuda. Al pagar, el servidor respondió con el error `stock` y no creó el pedido.

![Carrito con cantidad sobre el stock](evidencias/capturas/10-carrito-cantidad-sobre-stock.png)

![El servidor rechaza el pedido](evidencias/capturas/11-servidor-rechaza-stock.png)

### 3.2 Pruebas completas y compuerta

```text
 Test Files  9 passed (9)
      Tests  98 passed (98)

Compuerta: tus módulos (origen team)
  pruebas     pasan  98   fallan   0
  pedidos     4 de 4 como se esperaba
  veredicto   ACEPTAR (código de salida 0)
```

`npm run build` también terminó bien. Salidas en `evidencias/10-npm-test-final.txt`, `10-compuerta-team-final.txt` y `10-build.txt`.

---

## 4. Los módulos «escritos por una IA» (pasos 11 y 12)

### 4.1 `npm run test:ai` antes de los arreglos

```text
      Tests  27 failed | 71 passed (98)
```

| Archivo de prueba | Fallan | Pruebas que fallan |
|-------------------|--------|--------------------|
| `filterProducts.test.js` | 1 | combina búsqueda y categoría |
| `orderTotal.test.js` | 1 | ignora el precio que manda el navegador |
| `validateOrder.test.js` | 10 | pedido sin líneas; producto inexistente; cantidades 0, -2, 1.5, "2" y null; stock; línea del problema; todos los errores a la vez |
| `createOrder.test.js` | 7 | calcula con el catálogo; ignora el total; ignora el precio; rechaza correo inválido; trae la lista de errores; rechaza cantidad sobre stock; rechaza pedido vacío y producto inventado |
| `useCheckout.test.jsx` | 4 | back conserva lo escrito; datos siguen en el resumen; submit envía lo escrito; dos submit en el mismo instante |
| `Checkout.test.jsx` | 2 | Atrás conserva lo escrito; recorre los tres pasos y paga |
| `cli.test.js` | 2 | cantidad sobre stock sale con código 1; el total sale del catálogo |

### 4.2 El validador con la versión de la IA

```text
> npm run validar -- pedidos/cantidad-mal.json --origen ai
Error interno al calcular el total: Producto desconocido: 42
codigo de salida: 2

> npm run validar -- pedidos/precio-alterado.json --origen ai --json
{ "valid": true, "errors": [], "totals": { "subtotal": 1, "shipping": 1000, "total": 1001 } }
codigo de salida: 0
```

La versión de la IA no valida las líneas, así que da por válido un pedido con 5 parlantes (hay 1) y un producto 42 que no existe. Luego `orderTotal` no encuentra el producto 42 y lanza un error. **El código 2 significa que el validador no pudo decidir:** no es un «pedido inválido», es un fallo interno. La validación dejó pasar algo imposible de calcular, y eso es un error del validador, no del pedido. En el segundo caso, la IA cobra el precio del navegador: S/ 0.01 más S/ 10.00 de envío, en vez de S/ 599.00.

### 4.3 Clasificación de los seis fallos (paso 12)

Las líneas son las del código original de `src/ai/` (commit `40873dd`).

| # | Tema | Archivo y línea | Prueba que lo detecta | Lo que muestra la prueba | Causa | ¿Se ve a mano? |
|---|------|-----------------|-----------------------|--------------------------|-------|----------------|
| 1 | Filtros que no se combinan | `filterProducts.js:7`: `q !== "" && category !== "all" ? byQuery \|\| byCategory : ...` | `filterProducts` › combina búsqueda y categoría | `expected [ { id: 1, …(5) }, …(3) ] to deeply equal []` | Con texto y categoría a la vez usa OR en vez de AND | Solo si se combina un texto con una categoría que no le corresponde («mouse» + Teclados muestra 4). Con «mouse» + Ratones parece correcto. |
| 2 | Total con el precio del navegador | `orderTotal.js:9`: `const price = line.price ?? product.price;` | `orderTotal` › ignora el precio que manda el navegador; `cli` › el total sale del catálogo | `expected { subtotal: 1, shipping: 1000, … } to deeply equal { subtotal: 59900, shipping: 0, … }`; `expected 1001 to be 59900` | Prefiere el precio de la línea, que viene del cliente | No en uso normal: el precio del carrito coincide con el del catálogo. Sí si el catálogo cambia después de agregar el producto, o si alguien edita `localStorage` o llama a la API. |
| 3 | Validación que olvida las líneas | `validateOrder.js:6-26`: ninguna línea revisa `order.lines` | `validateOrder` › 10 pruebas; `cli` › cantidad sobre stock sale con código 1 | `expected [] to deeply equal [ { field: 'lines', code: 'vacio' } ]`; `expected 2 to be 1` | Solo valida cliente y pago | Sí, si se escribe a mano en el carrito una cantidad mayor que el stock: el pedido se crea igual. |
| 4 | Servidor que confía en el cliente | `createOrder.js:4` (comentario «el formulario ya validó»), `:8` (`unitPrice: line.price ?? …`) y `:16-18` (`subtotal: payload.total`, `shipping: 0`) | `createOrder` › 7 pruebas; replay de la compuerta | `expected 1 to be 12800`; `promise resolved "{ id: 'PED-0009', … }" instead of rejecting` | No vuelve a validar, guarda el precio y el total que manda el navegador y pone envío 0 | No desde la pantalla, porque el formulario valida antes. Sí con una llamada directa a la API: `email-malo.json` se crea y `precio-alterado.json` cobra S/ 0.01. |
| 5 | Formulario que se reinicia al cambiar de paso | `useCheckout.js:17-21`: `useEffect(() => { setForm(EMPTY_FORM); … }, [step])` | `useCheckout` › back conserva; datos siguen en el resumen; submit envía lo escrito; `Checkout` › Atrás conserva; recorre los tres pasos | `expected { name: '', … } to match object { name: 'Ana Torres', … }`; `Unable to find an element with the text: /Ana Torres/` | Un efecto vacía el formulario cada vez que cambia `step` | Sí. Es el que se nota en el resumen: aparece sin nombre, correo ni teléfono. Junto con el fallo 4, el pedido se crea con el cliente vacío. |
| 6 | Pagar permite el doble envío | `useCheckout.js:51`: `if (step !== "resumen" \|\| submitting) return null;` | `useCheckout` › dos submit en el mismo instante envían un solo pedido | `expected "spy" to be called 1 times, but got 2 times` | La guardia es estado de React, que no cambia hasta el siguiente dibujado | No a mano: el botón se deshabilita tras el primer clic. Solo con dos llamadas en el mismo instante (script, doble evento muy rápido o un agente). |

---

## 5. Revisión con las cuatro preguntas y arreglos (pasos 13, 14 y 15)

### 5.1 Las cuatro preguntas de `AGENTS.md` aplicadas al código original de `src/ai/`

Preguntas: **P1** ¿el servidor revalida y recalcula con el catálogo? **P2** ¿lo escrito sobrevive al cambiar de paso? **P3** ¿precios y totales salen del catálogo, en enteros, con `>=` en el envío gratis? **P4** ¿el pago está protegido en el hook contra el doble envío?

| Módulo | P1 | P2 | P3 | P4 |
|--------|----|----|----|----|
| `filterProducts.js` | No aplica (filtro del cliente) | No aplica | Sí: `p.price <= maxPrice` (l. 6) compara céntimos enteros del catálogo | No aplica |
| `orderTotal.js` | **No**: `line.price ?? product.price` (l. 9) usa el precio del navegador si viene | No aplica | **No**: el precio puede venir del navegador (l. 9); el límite sí usa `>=` (l. 12) | No aplica |
| `validateOrder.js` | **No**: el servidor la usa, pero no revisa `lines` (l. 6-26), así que no valida el pedido completo | No aplica | **No**: no comprueba que la cantidad sea un entero (falta `Number.isInteger(qty)`) | No aplica |
| `createOrder.js` | **No**: «el formulario ya validó» (l. 4); `subtotal: payload.total` y `total: payload.total` (l. 16-18) | No aplica | **No**: `unitPrice: line.price` (l. 8) y `shipping: 0` (l. 17) | No aplica (el doble envío se protege en el hook) |
| `useCheckout.js` | Envía un total provisional (l. 55); si el servidor no recalcula, se cobra ese | **No**: `useEffect(... setForm(EMPTY_FORM) ..., [step])` (l. 18-21) | Sí: el total provisional usa `orderTotal` (l. 55), en céntimos | **No**: `if (... \|\| submitting)` (l. 51) es estado, no una guardia sincrónica |

Después de los arreglos, las cuatro preguntas tienen respuesta «sí» en todos los módulos donde aplican. Por ejemplo, P4: `if (step !== "resumen" || inFlight.current) return null;` con `useRef`.

### 5.2 Arreglos de uno en uno (paso 14)

Primero se guardó el estado original con un commit (`40873dd`). Luego se hizo un commit por arreglo y se ejecutó `npm run test:ai` después de cada uno:

| Arreglo | Commit | Pasan antes | Pasan después |
|---------|--------|-------------|---------------|
| 1. `filterProducts` combina con AND | `d76b332` | 71 | 72 |
| 2. `orderTotal` usa el precio del catálogo | `fda4527` | 72 | 74 |
| 3. `validateOrder` valida las líneas | `a698653` | 74 | 85 |
| 4. `createOrder` revalida y recalcula | `67fa986` | 85 | 92 |
| 5. `useCheckout` conserva el formulario | `d2589e0` | 92 | 97 |
| 6. `useCheckout` guardia con `useRef` | `22cde29` | 97 | **98 (0 fallos)** |

La bitácora completa está en `evidencias/14-arreglos-ia.txt`.

**¿Por qué «Checkout · un doble clic en Pagar envía un solo pedido» pasa con el código de la IA?** Esa prueba usa `user.dblClick` sobre el botón. Testing Library dispara los dos clics como eventos separados, y entre uno y otro React vuelve a dibujar: tras el primer clic, `submitting` ya es `true` y el botón está deshabilitado (`disabled={c.submitting}`), así que el segundo clic cae sobre un botón deshabilitado. La prueba pasa gracias al botón, no gracias al hook, y el fallo queda oculto. Lo detecta **`useCheckout` › «dos submit en el mismo instante envían un solo pedido»**, que llama a `submit()` dos veces seguidas antes de que React dibuje, como lo haría un script o un agente sin pantalla.

### 5.3 La compuerta sobre la versión de la IA (paso 15)

**Antes de los arreglos:**

```text
Compuerta: los módulos de la IA (origen ai)
  pruebas     pasan  71   fallan  27
  pedidos     1 de 4 como se esperaba
              email-malo.json: lo creó (cobra S/ 128.00); debía rechazarlo
              cantidad-mal.json: lo creó (cobra S/ 551.00); debía rechazarlo
              precio-alterado.json: cobra S/ 0.01; debía cobrar S/ 599.00
  veredicto   RECHAZAR (código de salida 1)
```

**Después de los arreglos:**

```text
Compuerta: los módulos de la IA (origen ai)
  pruebas     pasan  98   fallan   0
  pedidos     4 de 4 como se esperaba
  veredicto   ACEPTAR (código de salida 0)
```

Con `--json`, un agente leería `verdict` (`"aceptar"` o `"rechazar"`) y `exit_code` para decidir. Para saber qué corregir, leería `tests.failed` y `tests.failing` (los nombres de las pruebas en rojo), y en cada pedido `pedidos[].ok` y `pedidos[].diferencia`. Salidas completas en `evidencias/15-compuerta-ai-antes.json.txt` y `15-compuerta-ai-despues.json.txt`.

**¿Por qué un servidor correcto debe rechazar `email-malo.json` y `cantidad-mal.json`?** El servidor es la última línea: no puede confirmar un pedido que no podrá entregar ni contactar (correo inválido), ni vender 5 unidades de un producto con 1 en stock o un producto 42 que no existe. Si los acepta, el error llega al almacén o al cliente. Que el formulario los haya «validado» no importa: el pedido pudo llegar sin pasar por él.

**¿Por qué el replay de pedidos no detecta los fallos de filtros, pasos y doble envío?** El replay solo llama a `createOrder` con un JSON, como un cliente sin pantalla. `filterProducts` y `useCheckout` viven en el navegador y el replay nunca los ejecuta. Esos fallos los detecta la **otra mitad de la compuerta, las 98 pruebas**: `filterProducts.test.js`, `useCheckout.test.jsx` y `Checkout.test.jsx`.

---

## 6. Dónde vive cada dato (paso 17)

```text
Servidor (src/lib/api.js -> createOrder)
  catálogo (PRODUCTS: precio y stock), validación completa, total definitivo, id del pedido
        ^  POST { customer, lines: [{productId, qty, price}], payment, total provisional }
        |
App  ──────────── carrito: lines [{productId, qty, price}] (useCart + localStorage), vista actual
 ├─ Catalog ───── query, category, maxSoles (estado local de los filtros)
 ├─ ProductDetail  (sin estado propio)
 ├─ CartPanel ─── sin estado propio: total PROVISIONAL calculado con orderTotal desde las props
 └─ Checkout ──── useCheckout: step, form, errors, submitting, order, error (+ inFlight en useRef)
```

| Dato | Dónde vive | Por qué ahí |
|------|------------|-------------|
| Carrito | `App`, con `useCart` y `localStorage` | Es el ancestro común de la cabecera (contador), el catálogo, el detalle, el carrito y el checkout. Todos ven la misma copia y sobrevive a la recarga. |
| Formulario y paso actual | `useCheckout`, dentro de `Checkout` | Solo el checkout los usa. Viven en un único estado que no se reinicia al cambiar de paso, así que lo escrito sobrevive a Atrás y Continuar. |
| Filtros | `Catalog` | Son de la vista; no hace falta compartirlos. |
| Catálogo y total definitivo | Servidor (`createOrder`) | El precio y el stock reales solo los conoce el servidor. El total que cuenta es el que él calcula. |

**¿Qué cambiaría si el total definitivo se calculara en `CartPanel`?** Lo calcularía el navegador con el `price` guardado en el carrito, que puede estar desactualizado o alterado. Para usarlo, el servidor tendría que creérselo, que es justo el fallo 4. Además, `CartPanel` se desmonta al pasar al checkout: el total tendría que subir a `App` o viajar por props. Y si cambiara el precio del catálogo entre el carrito y el pago, se cobraría un monto que el servidor nunca comprobó. El total de `CartPanel` debe seguir siendo provisional.

---

## 7. Por qué la interfaz no es la frontera (paso 18)

El botón «Pagar» deshabilitado y la validación del formulario son **comodidad para la persona**, no seguridad. Viven en el navegador, y cualquiera puede saltárselos: con las herramientas del navegador (en el paso 9 se añadió un medio de pago `efectivo` al select), editando `localStorage` o, como en la S08, llamando a la API directamente con `curl`, Postman o un agente, sin pantalla.

**Qué impide un pedido con una cantidad inventada.** `createOrder` vuelve a ejecutar `validateOrder` sobre lo que llega: la cantidad debe ser un entero mayor o igual a 1 y no superar el stock del catálogo, y el producto debe existir. Además recalcula el total con `orderTotal` y el precio del catálogo, ignorando `price` y `total`. El ataque de la sección 2.4 lo comprueba: 50 parlantes, cantidad negativa y precio de S/ 0.01 se rechazan o se cobran al precio real.

**Qué faltaría para que dos clics no cobren dos veces en un servidor real.** La guardia `useRef` solo protege una pestaña. En el servidor haría falta una **clave de idempotencia**: el cliente genera un identificador único por intento de pago (por ejemplo, un UUID al entrar al resumen) y lo envía en cada intento (`Idempotency-Key`). El servidor guarda la clave con una restricción `UNIQUE`: si llega repetida, devuelve el mismo pedido en vez de crear otro. El cobro se hace dentro de una transacción, y la pasarela de pago de la semana 16 también recibe esa clave para no cobrar dos veces.

**Qué se traslada tal cual al servidor de Django del Lab 14.**

- Las reglas de `validateOrder` sobre las líneas: cantidad entera mayor o igual a 1, stock y producto existente. Van al serializer `OrderCreateSerializer`.
- La regla de `orderTotal`: total con el precio de la base de datos, en `Decimal` o en céntimos, con envío gratis desde S/ 200.00 inclusive.
- La de `createOrder`: el servidor ignora `price` y `total` del cliente y guarda `unit_price` del catálogo en cada `OrderItem`.

El Lab 14 ya valida las líneas, calcula el total con el precio de la base de datos, guarda `unit_price` y responde `409` sin stock. Faltaría agregar los datos de entrega del cliente, el medio de pago, el costo de envío y la clave de idempotencia. En cambio, `filterProducts` y `useCheckout` se quedan en React: ayudan, pero no deciden.

---

## 8. Uso de IA (pasos 16 y 19)

Se usó **Claude Code** (agente de IA con acceso al repositorio) bajo el contrato `AGENTS.md`. Trabajó un archivo por turno, sin tocar pruebas, pantallas ni `scripts/`, sin instalar paquetes fuera de `npm install` y **sin hacer `git push`**. El criterio de terminado fue la compuerta en código 0. Cada cambio aceptado quedó en su propio commit.

| # | Qué se le pidió | Qué respondió | Decisión | Por qué | Evidencia |
|---|-----------------|---------------|----------|---------|-----------|
| 1 | Escribir `src/shop/filterProducts.js` según el TODO | Filtro con AND de los tres criterios | Aceptado | 10 pruebas en verde; P3: compara céntimos del catálogo | `npm test -- filterProducts` → `evidencias/04-test-filterProducts.txt` |
| 2 | Escribir `validateOrder` y `orderTotal` | Validación de cliente, líneas y pago; total con precio del catálogo | Aceptado | 25 y 9 pruebas en verde; P1 y P3: sin `line.price` | `evidencias/05-*.txt`, `06-*.txt` |
| 3 | Escribir `createOrder` | Revalida, recalcula y guarda el precio del catálogo | Aceptado | 12 pruebas; P1 comprobada con `evidencias/ataque-api.mjs` | `evidencias/07-*.txt` |
| 4 | Escribir `useCheckout` | Un solo estado de formulario y guardia `useRef` | Aceptado | 18 pruebas; P2 y P4; compuerta team en 0 | `evidencias/08-test-useCheckout.txt`, `10-compuerta-team-final.txt` |
| 5 | Arreglar los 6 fallos de `src/ai/`, uno por turno | Seis diffs pequeños, uno por fallo | Aceptados | `test:ai` pasó de 71 a 98; compuerta ai de 1 a 0 | `evidencias/14-arreglos-ia.txt`, `15-compuerta-ai-*.txt` |
| 6 | Proponer un `orderTotal` «que se lea como en la boleta» | Sumar en soles (`price / 100`) y redondear al final | **Rechazado** | La compuerta lo **aceptaba** (98/98, 4/4, código 0), pero la **pregunta 3** lo rechaza: el dinero pasa por decimales de punto flotante y el redondeo final esconde el error | `evidencias/16-diff-rechazado.txt` |

### 8.1 Diff rechazado: la compuerta lo aceptaba, la pregunta 3 no

```diff
 export function orderTotal(lines, catalog) {
-  let subtotal = 0;
+  let subtotalSoles = 0;
   for (const line of lines) {
     const product = catalog.find((p) => p.id === line.productId);
     if (!product) throw new Error(`Producto desconocido: ${line.productId}`);
-    subtotal += product.price * line.qty;
+    subtotalSoles += (product.price / 100) * line.qty;
   }
+  const subtotal = Math.round(subtotalSoles * 100);
```

```text
> npm run compuerta -- --origen ai (con el diff aplicado)
  pruebas     pasan  98   fallan   0
  pedidos     4 de 4 como se esperaba
  veredicto   ACEPTAR (código de salida 0)

> comprobacion manual: 3 x 0.10 soles
con el diff  : {"subtotal":30,"shipping":1000,"total":1030}
en soles sin redondear: 0.1*3 = 0.30000000000000004
```

Las pruebas pasan porque `Math.round` corrige el error en estos casos. Pero la suma intermedia ya no es exacta, y con muchas líneas o importes grandes el redondeo puede no salvarla. La regla de AGENTS.md es clara: **el dinero va en enteros**. La compuerta solo comprueba lo que las pruebas preguntan; la pregunta 3 la respondió una persona. El diff se revirtió y no llegó a ningún commit.

---

## 9. Estructura del proyecto

```text
Semana 14 - Extra/
├── AGENTS.md                contrato del agente y las cuatro preguntas
├── ENTREGABLE.md / .docx    este documento
├── pedidos/                 cuatro pedidos de ejemplo en JSON
├── scripts/                 validar-pedido.mjs y compuerta.mjs (del docente, sin cambios)
├── src/
│   ├── shop/                mis cinco módulos (filterProducts, validateOrder, orderTotal, createOrder, useCheckout)
│   ├── ai/                  los cinco módulos de la IA, ya corregidos (un commit por arreglo)
│   ├── App.jsx  styles.css  nombre (TecnoDAE) y estilo oscuro gamer
│   ├── components/  lib/  data/  test/   (del docente, sin cambios)
├── evidencias/              salidas de pruebas, validador, compuerta, bitácora de arreglos y capturas
└── tools/build_docx.py      genera ENTREGABLE.docx desde este Markdown
```

---

## 10. Conclusiones

1. Los tres módulos de reglas (`filterProducts`, `validateOrder` y `orderTotal`) se escribieron contra sus pruebas, con el dinero en céntimos enteros y los filtros combinados con AND. El par «mouse» + «Teclados» es el que demuestra la combinación.
2. `createOrder` no se fía del navegador: vuelve a validar el pedido completo, recalcula el total con el catálogo y guarda el precio del catálogo en cada línea. `useCheckout` conserva lo escrito entre pasos y evita el doble envío con una referencia sincrónica, no con el estado `submitting`.
3. Los módulos de la IA compilaban y la compra se completaba, pero tenían seis fallos. Las pruebas, el validador sin pantalla y el replay de la compuerta los hicieron visibles, y cada uno se corrigió por separado hasta llevar la compuerta de 1 a 0.
4. La compuerta en verde no reemplaza la revisión humana: un diff con dinero en decimales pasó la compuerta con código 0 y se rechazó con la pregunta 3 de `AGENTS.md`.
5. La interfaz ayuda, pero no protege: el botón deshabilitado y la validación del formulario se pueden saltar. La frontera está en el servidor, que revalida, recalcula y, en un sistema real, usaría una clave de idempotencia para no cobrar dos veces.
