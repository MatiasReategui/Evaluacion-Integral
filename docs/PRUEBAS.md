# Pruebas y evidencias de ejecución

Resultados reales de las pruebas ejecutadas durante el desarrollo (entorno **local**). La verificación contra la nube
(Vercel + Render + Atlas) la ejecuta el equipo con `scripts/verify-fullstack.mjs` y adjunta su salida en `docs/evidencias/`.

## 1. Pruebas automáticas

| Suite | Comando | Resultado |
| --- | --- | --- |
| Backend (API, seguridad, esquemas, configuración de producción) | `cd backend && npm test` | **36 pruebas, 36 correctas** |
| SPA React (validación de respuestas) | `cd frontend-react && npm test` | **4 pruebas, 4 correctas** |
| Auditoría de dependencias | `npm audit` en `backend` y `frontend-next` | 0 vulnerabilidades |
| Auditoría de dependencias | `npm audit` en `frontend-react` | 2 moderadas conocidas (`react-router` 6; ver `SEGURIDAD.md`) |

Qué cubre la suite del backend: login y cookie (`HttpOnly`, `SameSite`), JWT fuera del cuerpo, `/me`, cookie manipulada,
JWT firmado con otro secreto, JWT `alg: none`, token vencido, logout, lectura/creación/validación de solicitudes,
autorización por rol (403), **CSRF** (sin token, token ajeno, `Origin` ajeno), **XSS** (saneamiento), inyección NoSQL,
JSON malformado, cuerpo demasiado grande (413), **Helmet**, `Cache-Control: no-store`, CORS, `/health`, **límite de
intentos (429)**, esquemas de MongoDB (validación, `strict`, `toJSON`) y la **configuración de producción** (falla sin
`MONGODB_URI`, cookie `Secure` + `__Host-`, `SameSite=None` solo con HTTPS, la URI nunca aparece en los logs).

**Misma suite contra MongoDB real:** con una base de pruebas (el nombre debe terminar en `_test`; al final se elimina):

```bash
cd backend
TEST_MONGODB_URI="mongodb+srv://<usuario>:<clave>@<cluster>.mongodb.net/solicitudes_test" npm test
```

> **Qué NO se pudo probar en el entorno de desarrollo:** no hubo un servidor MongoDB disponible, así que las pruebas
> automáticas usan el repositorio en memoria (misma interfaz) y los **esquemas** de Mongoose se validan sin conexión. El
> repositorio `data/mongo.js` se verifica contra Atlas con el comando de arriba y con `verify-fullstack.mjs`.

## 2. Prueba en navegador real (Chromium, SPA servida con las cabeceras de `vercel.json`)

```text
✅ ruta protegida sin sesión → /login
✅ credenciales malas → mensaje de error
✅ login correcto y listado desde la API
✅ cookie de sesión httpOnly=true sameSite=Lax
✅ document.cookie NO expone la sesión (JS no puede leerla)
✅ localStorage y sessionStorage vacíos (sin tokens)
✅ recargar la página conserva la sesión (GET /api/auth/me)
✅ XSS: no se ejecutó ningún script inyectado
✅ XSS: el marcado se eliminó en el servidor
✅ admin cambia el estado (PATCH con X-CSRF-Token)
✅ CSRF (formulario auto-enviado desde otro sitio): no se creó nada (6 → 6)
✅ CSRF (fetch con credenciales): bloqueado por CORS: Failed to fetch
✅ cerrar sesión borra la cookie
✅ sin violaciones de CSP en consola
```

En la prueba de CSRF, una página en otro origen (`localhost:5001`, que para las cookies cuenta como el *mismo sitio* que la
API) envió un formulario `POST` oculto con la sesión abierta. El log del servidor registró `POST /api/solicitudes` con
estado **403** y no se creó ningún registro. Captura de la SPA como administrador: `docs/evidencias/spa-detalle-admin.png`.

## 3. `verify-fullstack.mjs` en local (sin nube)

Ejecutado contra la SPA servida por `scripts/servir-como-vercel.mjs` y el backend **en memoria y en `development`**:

```text
✅ Frontend responde 200
✅ Frontend envía Content-Security-Policy estricta
✅ Frontend envía X-Content-Type-Options: nosniff
✅ Rutas de la SPA (/solicitudes) devuelven index.html
✅ Frontend reenvía /api al backend (GET /api/auth/me sin sesión → usuario:null)
✅ Datos protegidos: GET /api/solicitudes sin sesión → 401
✅ Login con contraseña incorrecta → 401
✅ Login correcto → 200 con token CSRF  (estado 200)
✅ El JWT NO viaja en el cuerpo de la respuesta
✅ Cookie de sesión: HttpOnly
✅ Cookie de sesión: SameSite=Lax/Strict
✅ Lectura de solicitudes desde la base de datos  (5 registros)
✅ CSRF: POST con cookie pero sin X-CSRF-Token → 403
✅ CSRF: POST desde un Origin no permitido → 403
✅ Escritura: POST con cookie + CSRF + Origin correctos → 201
✅ Persistencia: el registro recién creado se lee de vuelta
✅ XSS: el marcado HTML se elimina antes de guardar
✅ Cierre de sesión → 204
❌ Backend: /health con MongoDB Atlas conectado  (ambiente development, BD memoria)
❌ Backend: NODE_ENV=production
✅ Helmet: sin cabecera X-Powered-By
✅ Helmet: Content-Security-Policy
✅ Helmet: Strict-Transport-Security
✅ Helmet: nosniff y X-Frame-Options: DENY
```

Las dos ❌ son **esperadas en local** y demuestran que el script distingue una base en memoria de MongoDB Atlas: contra la
nube deben salir ✅. La evidencia que vale para la entrega es la ejecución contra las URLs de Vercel y Render.

## 4. Lighthouse

Ver `docs/LIGHTHOUSE.md` y los reportes en `docs/evidencias/lighthouse/`.
