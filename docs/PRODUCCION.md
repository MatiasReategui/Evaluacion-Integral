# Preparación para producción (Actividad 4)

Qué se configuró en cada proyecto para dejarlo listo para un entorno real, qué evidencia hay de que funciona
y qué se deja para la Evaluación Integral.

## 1. Minificación y optimización

| Proyecto | Herramienta | Qué hace |
| --- | --- | --- |
| `frontend-next` | `next build` (SWC) | Minifica el JS, optimiza el CSS, divide el código por ruta y precompila las páginas SSG. |
| `frontend-react` | `vite build` (Rolldown) | Minifica JS y CSS, aplica *tree-shaking* y genera nombres con *hash* para cachear. |

**Resultado real de `next build`** (la tabla muestra cómo se renderiza cada ruta):

```text
Route (app)                                 Size  First Load JS
┌ ○ /                                      176 B         106 kB
├ ○ /_not-found                            131 B         103 kB
├ ƒ /api/health                            131 B         103 kB
├ ƒ /api/solicitudes                       131 B         103 kB
├ ƒ /solicitudes                           176 B         106 kB
├ ƒ /solicitudes/[id]                      176 B         106 kB
├ ○ /tramites                              176 B         106 kB
└ ● /tramites/[slug]                       176 B         106 kB
    ├ /tramites/constancia-de-estudios
    ├ /tramites/rectificacion-de-nota
    ├ /tramites/traslado-interno
    └ [+2 more paths]
○  (Static)   prerendered as static content
●  (SSG)      prerendered as static HTML (uses generateStaticParams)
ƒ  (Dynamic)  server-rendered on demand
```

**Resultado real de `vite build`** de la SPA (`frontend-react/vite.config.js` separa las librerías en un
bloque `vendor`):

```text
dist/index.html                             0.65 kB │ gzip:  0.37 kB
dist/assets/index-CC-ZtU7l.css              3.80 kB │ gzip:  1.18 kB
dist/assets/rolldown-runtime-XKyaHtl9.js    0.72 kB │ gzip:  0.42 kB
dist/assets/index-Cx3cDaSX.js              20.34 kB │ gzip:  6.75 kB
dist/assets/vendor-BP5GeRGY.js            305.12 kB │ gzip: 99.07 kB
```

Separar `vendor` **no reduce el peso total** (antes era un único archivo de 325,91 kB / 105,45 kB gzip); lo
que mejora es el **caché**: el código propio (20 kB) cambia en cada versión, pero `vendor` casi nunca, así
que el navegador solo vuelve a descargar lo pequeño.

Otros ajustes: `sourcemap: false` (no se publica el código fuente original) y
`productionBrowserSourceMaps: false` en Next.js.

## 2. Webpack y Babel

- **Next.js 15 empaqueta con Webpack.** `frontend-next/next.config.mjs` lo personaliza con
  `DefinePlugin` para incrustar la fecha de compilación (`__BUILD_TIME__`), que se ve en el pie de página.
  También integra `@next/bundle-analyzer` (`npm run analyze`) para ver el peso de cada módulo.
- **Babel: no se configura a propósito.** Next.js usa **SWC** (compilador en Rust que reemplaza a Babel).
  Si se agrega un archivo `.babelrc`, Next.js **desactiva SWC** y vuelve a Babel, con builds más lentos y
  sin las optimizaciones propias. Como no hay transformaciones que SWC no cubra, la decisión correcta es no
  añadirlo.
- **La SPA con Vite** no usa Webpack ni Babel (usa Rolldown/Oxc); su equivalente está en `vite.config.js`.
- **`compiler.removeConsole`** (Next.js) elimina `console.log` y `console.debug` en producción pero conserva
  `info`, `warn` y `error`, que son los que usa el logger. Se comprobó con un experimento: un `console.log`
  y un `console.info` de prueba en una página; tras `next build` + `next start`, el primero no aparece y el
  segundo sí.

## 3. Variables de entorno

Ningún secreto está en el código ni en el repositorio: cada proyecto trae un `.env.example` (sin valores
sensibles) y su `.gitignore` excluye `.env*`.

| Proyecto | Variable | Para qué sirve | ¿Pública? |
| --- | --- | --- | --- |
| backend | `MONGODB_URI` | Cadena de conexión de MongoDB Atlas (obligatoria en producción) | **No** |
| backend | `NODE_ENV`, `COOKIE_SAMESITE`, `TRUST_PROXY`, `RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_MAX`, `SEED_DATA` | Ver `backend/.env.example` | No |
| backend | `JWT_SECRET` | Firma de los tokens (obligatoria, mínimo 32 caracteres; el servidor **no arranca** sin ella) | **No** |
| backend | `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `DEMO_USER_NAME` | Cuenta de demostración | **No** |
| backend | `JWT_EXPIRES_IN` | Vida del token (`1h` por defecto) | No |
| backend | `CORS_ORIGIN` | Orígenes del frontend permitidos | No |
| backend | `PORT`, `LOG_LEVEL` | Puerto y nivel de logs | No |
| frontend-react | `VITE_API_URL` | URL base de la API (Axios); vacía = mismo origen (recomendado) | Sí: queda en el JS del navegador |
| frontend-next | `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_APP_NAME` | Ambiente y nombre mostrados en el pie | Sí |
| frontend-next | `LOG_LEVEL` | Nivel de logs del servidor | No |

Reglas aplicadas:

- Las variables `VITE_*` y `NEXT_PUBLIC_*` **se incrustan en el código del navegador al compilar**, por eso
  nunca contienen secretos.
- Esas mismas variables se leen **en el build**, no al arrancar: se verificó que con
  `NEXT_PUBLIC_APP_ENV=production` definida al compilar el pie dice `production`, y que definirla solo al
  ejecutar `next start` no tiene efecto. En Vercel, cámbialas y **redespliega**.
- `backend/src/config.js` valida el entorno al iniciar y falla con un mensaje claro si falta algo.

## 4. Logs y monitoreo

**Backend** (`backend/src/utils/logger.js`, `middleware/requestLogger.js`): una línea JSON por evento, con
nivel configurable y **redacción de campos sensibles** (contraseñas, tokens, cookies). Salida real:

```text
{"ts":"2026-11-22T04:04:07.965Z","level":"info","msg":"servidor_iniciado","port":4000,"env":"development"}
{"ts":"2026-11-22T04:04:09.273Z","level":"info","msg":"login_exitoso","usuarioId":1}
{"ts":"2026-11-22T04:04:09.276Z","level":"info","msg":"http_request","method":"POST","path":"/api/auth/login","status":200,"ms":83.4}
{"ts":"2026-11-22T04:04:09.368Z","level":"warn","msg":"login_fallido","email":"demo@example.com"}
{"ts":"2026-11-22T04:04:09.369Z","level":"warn","msg":"http_request","method":"POST","path":"/api/auth/login","status":401,"ms":81.9}
{"ts":"2026-11-22T04:04:09.383Z","level":"warn","msg":"http_request","method":"GET","path":"/api/solicitudes","status":401,"ms":0.4}
```

Se comprobó que ni la contraseña ni el token aparecen en los logs, y que la *query string* no se registra.
Un código 4xx se registra como `warn` y un 5xx como `error`.

**Monitoreo básico:** `GET /health` (backend) y `GET /api/health` (Next.js) devuelven el estado, la memoria
y el tiempo activo; el backend añade contadores por clase de respuesta y la latencia promedio:

```json
{ "status": "ok", "env": "development", "uptimeSegundos": 2, "memoriaMB": 73,
  "peticiones": { "total": 4, "2xx": 2, "3xx": 0, "4xx": 2, "5xx": 0 }, "latenciaPromedioMs": 41.1 }
```

**Next.js** (`lib/logger.js`): las páginas SSR registran líneas como
`{"level":"info","msg":"ssr_solicitudes","filtro":"Pendiente","total":2}` y
`{"level":"warn","msg":"ssr_solicitud_no_encontrada","id":"999"}`. En Vercel se consultan en
**el proyecto → Logs**.

## 5. Seguridad de dependencias

`npm audit` en `frontend-next` reportó una vulnerabilidad alta en `postcss` (versión 8.4.31 fijada por
Next.js 15.5.29). Se resolvió con un `overrides` en `package.json` (`postcss ^8.5.23`) sin cambiar de
versión mayor de Next.js; tras reinstalar, `npm audit` reporta **0 vulnerabilidades** y el build sigue
funcionando.

`npm audit` en `frontend-react` reporta **2 vulnerabilidades moderadas** en `react-router` 6.x
(redirección abierta con `\` en `<Link>`/`useNavigate` y un problema de hidratación SSR). Se **dejaron
sin corregir a propósito**: la solución exige pasar a React Router 7 (cambio mayor) y la app no está
expuesta a ninguna de las dos (todos los enlaces son fijos, sin URLs ingresadas por el usuario, y no usa
SSR con React Router). Se evaluará la migración en la Evaluación Integral. `backend` y `frontend-next`
reportan 0 vulnerabilidades.

## 6. Lista de verificación antes de publicar

- [ ] `npm run build` termina sin errores en `frontend-next` y `frontend-react`.
- [ ] `npm test` pasa en `backend` y en `frontend-react`.
- [ ] No hay archivos `.env` en el repositorio (solo `.env.example`).
- [ ] Las variables de entorno están cargadas en Vercel **antes** de compilar.
- [ ] `node scripts/verify-deploy.mjs <URL>` da todo ✅.
- [ ] `npm audit` sin vulnerabilidades altas o críticas (hay 2 moderadas conocidas en `frontend-react`, ver sección 5).

## 7. Evaluación Integral (completado)

Lo que en la PA4 quedó pendiente se implementó en la Evaluación Integral: despliegue del backend en Render y de la SPA en
Vercel, MongoDB Atlas, Helmet, protección XSS/CSRF, HTTPS y Lighthouse. Ver `DESPLIEGUE-NUBE.md`, `SEGURIDAD.md`,
`LIGHTHOUSE.md` y `PRUEBAS.md`. Cambios de producción relevantes respecto de la PA4: `NODE_ENV=production` activa la
cookie `Secure` con prefijo `__Host-`, exige `MONGODB_URI` y confía en el proxy de Render; el JWT ya no se guarda en el
navegador (cookie `httpOnly`).
