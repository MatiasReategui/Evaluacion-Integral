# Seguridad de la aplicación desplegada (Actividad 3)

Cada medida, el riesgo que atiende, dónde está en el código y cómo se comprobó. Las pruebas automáticas están en
`backend/test/api.test.js` y `backend/test/produccion.test.js`; la verificación contra la nube, en
`scripts/verify-fullstack.mjs`.

## Resumen

| Riesgo | Medida | Dónde |
| --- | --- | --- |
| Espionaje / alteración del tráfico (*man-in-the-middle*) | **HTTPS/TLS** de extremo a extremo + HSTS + cookie `Secure` | Vercel, Render, Atlas; `app.js`, `vercel.json`, `config.js` |
| **XSS** (inyección de scripts) | Escapado de React, saneamiento en el servidor, **CSP** estricta, cookie `httpOnly`, sin `dangerouslySetInnerHTML` | `seguridad.js`, `vercel.json`, `src/` |
| **CSRF** (acciones forzadas desde otro sitio) | Cookie `SameSite`, verificación de `Origin`, token anti-CSRF por sesión, CORS restringido | `seguridad.js`, `auth.js`, `app.js` |
| Cabeceras HTTP inseguras / fuga de información | **Helmet.js** | `app.js` |
| Fuerza bruta de contraseñas | *Rate limit* en login y general, bcrypt, mensaje único de error | `routes/auth.js`, `app.js` |
| Inyección NoSQL | Validación de tipos, rechazo de claves `$`/`.`, esquemas Mongoose estrictos, ids validados | `seguridad.js`, `data/mongo.js` |
| Acceso indebido a funciones | Autenticación (JWT) y autorización por rol (`admin`) | `middleware/auth.js`, `routes/solicitudes.js` |
| Fuga de secretos | Variables de entorno, `.gitignore`, logs con redacción, errores sin la URI | `config.js`, `logger.js`, `server.js` |

## 1. HTTPS / certificados SSL

**Riesgo:** sin cifrado, quien esté en la red (Wi-Fi público, un intermediario) puede leer contraseñas y cookies de
sesión o modificar las respuestas.

**Qué se hizo:**
- **Vercel y Render emiten y renuevan automáticamente certificados TLS** (Let's Encrypt / Google Trust Services) para
  `*.vercel.app` y `*.onrender.com`, y redirigen HTTP → HTTPS. No hay que gestionar certificados a mano.
- **MongoDB Atlas** solo acepta conexiones TLS (`mongodb+srv://`); el servidor de Atlas presenta un certificado válido.
- **HSTS** (`Strict-Transport-Security: max-age=63072000; includeSubDomains`): le indica al navegador que use siempre
  HTTPS con ese dominio (lo envían Helmet en la API y `vercel.json` en la SPA).
- La cookie de sesión lleva **`Secure`** (solo viaja por HTTPS) y el prefijo **`__Host-`**, que obliga al navegador a
  exigir `Secure`, `Path=/` y que no tenga `Domain` (no se puede fijar desde un subdominio).
- `upgrade-insecure-requests` en la CSP del frontend: el navegador convierte recursos `http://` en `https://`.
- Express confía en **un** proxy (`trust proxy`) para saber que la conexión original fue HTTPS.

**Evidencia:** `verify-fullstack.mjs` comprueba la redirección HTTP→HTTPS, HSTS y los atributos de la cookie; el
candado del navegador (certificado emitido por una autoridad pública) y Lighthouse (*Uses HTTPS*) en la URL de Vercel.

## 2. XSS (Cross-Site Scripting)

**Riesgo:** un atacante consigue que se ejecute JavaScript suyo en la página (por ejemplo, escribiendo
`<script>…</script>` en el título de una solicitud). Con él podría actuar como el usuario o robar su sesión.

**Defensa en capas:**
1. **Escapado de salida (la principal).** React convierte en texto todo lo que se interpola en JSX; la SPA no usa
   `dangerouslySetInnerHTML` ni `innerHTML`.
2. **Saneamiento de entrada.** El servidor elimina etiquetas HTML y caracteres de control antes de guardar
   (`limpiarTexto` en `seguridad.js`) y valida longitudes. Así la base no almacena marcado.
3. **Content-Security-Policy.** En `vercel.json` la SPA declara `script-src 'self'` (solo se ejecuta JavaScript del propio
   sitio: un `<script>` o un `onerror=` inyectado quedaría bloqueado), `object-src 'none'`, `base-uri 'self'`,
   `frame-ancestors 'none'`. La API usa `default-src 'none'`.
4. **Cookie `httpOnly`.** Aunque hubiera un XSS, el JavaScript **no puede leer** la cookie de sesión: no hay token en
   `localStorage`/`sessionStorage` (en la PA4 el JWT estaba en `sessionStorage`; se cambió por esta razón).
5. `X-Content-Type-Options: nosniff` evita que el navegador interprete como script un archivo que no lo es.

**Evidencia:** pruebas automáticas ("XSS: las etiquetas HTML se eliminan antes de guardar"); prueba en navegador real:
se registró una solicitud con `<script>` y `<img onerror=…>` y no se ejecutó nada ni quedó marcado en pantalla; consola sin
violaciones de CSP (ver `docs/PRUEBAS.md`).

**Límite honesto:** `style-src 'self'` no permite estilos en línea; la SPA actual no los usa. Si se agregaran, habría
que usar *nonces* o *hashes*, no `'unsafe-inline'`.

## 3. CSRF (Cross-Site Request Forgery)

**Riesgo:** mientras el usuario tiene la sesión abierta, un sitio malicioso hace que su navegador envíe una petición al
backend (un formulario oculto que crea o modifica datos). El navegador adjunta la cookie automáticamente, así que el
servidor creería que la acción es legítima. Al pasar de `Authorization: Bearer` a una cookie, este riesgo existe y por eso
se agregan las defensas:

1. **`SameSite=Lax`** en la cookie: el navegador no la envía en peticiones POST originadas en otros sitios.
2. **Verificación de `Origin`** (`verificarOrigen`): toda petición que modifica datos con un `Origin` distinto de
   `CORS_ORIGIN` se rechaza (403 `ORIGEN_NO_PERMITIDO`).
3. **Token anti-CSRF por sesión** (`exigirCsrf`): al iniciar sesión el servidor genera un valor aleatorio, lo guarda dentro
   del JWT (cookie `httpOnly`) y lo entrega a la SPA en el cuerpo de la respuesta. La SPA lo conserva **solo en memoria** y lo
   envía en `X-CSRF-Token`. El servidor compara (en tiempo constante) ese encabezado con el valor del JWT. Un sitio atacante
   puede provocar que se envíe la cookie, pero **no puede leer ese token** (la política de mismo origen / CORS se lo impide),
   así que no puede construir una petición válida (403 `CSRF_INVALIDO`).
4. **CORS restringido** a los orígenes de `CORS_ORIGIN`, con `credentials: true` solo para ellos.
5. **Mismo origen vía Vercel**: la SPA llama a `/api` en su propio dominio.

**Evidencia:** pruebas automáticas (sin token → 403, token de otra sesión → 403, `Origin` ajeno → 403). Ataque simulado en
navegador real: una página en otro origen envía un formulario `POST` auto-enviado al backend con la sesión abierta; el
servidor respondió 403 y no se creó ningún registro (ver `docs/PRUEBAS.md`).

## 4. Helmet.js

**Riesgo:** los navegadores tienen protecciones que solo se activan si el servidor las pide por cabeceras; Express por
defecto envía muy pocas y además delata la tecnología (`X-Powered-By: Express`).

`app.js` usa `helmet()` y ajusta lo siguiente:

| Cabecera | Qué evita |
| --- | --- |
| `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'…` | Que la respuesta de la API cargue o ejecute contenido (es solo JSON) o se incruste en otra página |
| `Strict-Transport-Security` (2 años) | Degradación a HTTP |
| `X-Content-Type-Options: nosniff` | Que el navegador adivine un tipo MIME y ejecute contenido |
| `X-Frame-Options: DENY` | *Clickjacking* (incrustar la app en un `<iframe>` ajeno) |
| `Referrer-Policy: no-referrer` | Fuga de URLs a terceros |
| `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy: same-origin` | Aislamiento entre ventanas y lectura de recursos desde otros orígenes |
| (se elimina) `X-Powered-By` | Revelar que se usa Express |

**Evidencia:** prueba automática de cabeceras y `verify-fullstack.mjs` contra Render (sección "Helmet"); también visible en
*DevTools → Network → Headers*.

## 5. Otras medidas

- **Autenticación:** contraseñas con bcrypt (coste 10); respuesta idéntica para correo inexistente y contraseña errónea, y
  comparación siempre contra un hash (evita enumerar cuentas por tiempo de respuesta); JWT HS256 con algoritmo fijado (se
  rechaza `alg: none`), expiración de 1 h y `JWT_SECRET` ≥ 32 caracteres.
- **Autorización:** solo el rol `admin` puede cambiar el estado de una solicitud (403 para `estudiante`).
- **Fuerza bruta:** 10 intentos fallidos de login cada 15 min por IP (429), y 300 peticiones por IP cada 15 min.
- **Inyección NoSQL:** el cuerpo con claves `$…` o con `.` se rechaza; los `id` deben ser ObjectId de 24 hex; Mongoose
  descarta campos no definidos en el esquema (`strict`) y valida enumeraciones.
- **Datos en tránsito/almacenamiento:** respuestas de `/api` con `Cache-Control: no-store`; límite de cuerpo de 50 kB.
- **Secretos:** solo en variables de entorno de Render; los logs redactan campos sensibles y el arranque nunca imprime la
  URI de MongoDB aunque falle la conexión (probado).

## Limitaciones conocidas y mejoras

- El límite de intentos vive en la memoria de cada instancia; con varias instancias habría que usar un almacén compartido
  (Redis o MongoDB).
- La sesión dura 1 h sin renovación; un esquema de *refresh tokens* con rotación sería el siguiente paso.
- `frontend-react` usa `react-router` 6.x con 2 avisos moderados de `npm audit` (la solución exige pasar a la versión 7);
  no son explotables en esta app (enlaces fijos, sin SSR de React Router).
- Atlas acepta `0.0.0.0/0` porque el plan gratuito de Render no tiene IP fija; con un plan de pago se restringiría.
- No hay autenticación de dos factores ni bloqueo de cuenta por intentos.
