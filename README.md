# Plataforma de Gestión de Solicitudes Académicas — Evaluación Integral (EI)

**Curso:** Programación Web II (30690) · **Periodo:** 202620 · **Institución:** ISIL

## Integrantes

| # | Nombre completo | Rol | Participación |
| --- | --- | --- | --- |
| 1 | Matías Reategui | Backend y base de datos | Configuración, capa de datos con MongoDB Atlas (Mongoose), rutas de solicitudes, `/health`, `render.yaml` y README |
| 2 | Enzo Rodrigo Alvarado Vera | Frontend React | SPA: sesión por cookie `httpOnly` + token CSRF, cliente Axios, validación de respuestas, rutas protegidas, `vercel.json` |
| 3 | Christian Paolo Vera Palomino | Despliegue, verificación y auditoría | Despliegue en Vercel/Render/Atlas, scripts de verificación, auditoría Lighthouse y CI opcional |
| 4 | José Stuart Fonseca Vega | Seguridad y producción | Helmet, CSRF, XSS, límites de intentos, autenticación/autorización, pruebas de seguridad y documentación de seguridad |

**Video público de YouTube:** [PEGAR AQUÍ EL ENLACE]

## URLs de la solución desplegada

| Componente | URL |
| --- | --- |
| Frontend (Vercel) | [PEGAR AQUÍ LA URL DE VERCEL] |
| Backend (Render) — `GET /health` | [PEGAR AQUÍ LA URL DE RENDER] |
| Base de datos | MongoDB Atlas (cluster M0, base `solicitudes`; no tiene URL pública) |

> El backend usa el plan gratuito de Render: tras ~15 min sin uso se duerme y la primera petición tarda 30–60 s.
> Para revisarlo, abre primero `/health` y espera a que responda.

## Objetivo

Llevar la plataforma a un entorno de nube y demostrar operación full-stack, seguridad y auditoría: desplegar el frontend en
Vercel y el backend en Render con persistencia en MongoDB Atlas, proteger la aplicación (HTTPS, XSS, CSRF, Helmet.js) y
auditarla con Lighthouse, integrando lo aprendido en las sesiones 14 y 15 con los bloques previos del curso (React, Node.js/Express, JWT).

## Descripción

Plataforma para registrar y gestionar solicitudes académicas (constancias, rectificaciones, traslados, retiros,
convalidaciones). Los usuarios inician sesión; todos pueden consultar y registrar solicitudes y **solo el rol `admin` puede
resolverlas** (cambiar su estado).

## Solución propuesta

```text
 Navegador ──HTTPS──▶ Vercel (SPA React) ──rewrite /api──HTTPS──▶ Render (Express) ──TLS──▶ MongoDB Atlas
                       · CSP y cabeceras                          · Helmet, CSRF, rate limit      · usuarios
                       · mismo origen para el navegador           · JWT en cookie httpOnly        · solicitudes
```

Decisiones técnicas principales (justificación completa en `docs/`):

1. **El navegador solo habla con Vercel**, que reenvía `/api/*` a Render. La cookie de sesión es entonces "de primera
   parte" (`SameSite=Lax`) y no depende de cookies de terceros.
2. **JWT en cookie `httpOnly` + token anti-CSRF en memoria**, en lugar de guardar el token en `sessionStorage`: ya no hay
   nada robable por JavaScript si hubiera un XSS, y el CSRF se bloquea con `SameSite`, verificación de `Origin` y token.
3. **Repositorio de datos con dos implementaciones** (MongoDB y memoria) y la misma interfaz: producción exige
   MongoDB (el servidor no arranca sin `MONGODB_URI`); desarrollo y pruebas funcionan sin instalar una base.
4. **Fallar rápido:** el backend no arranca con secretos débiles, sin base de datos en producción o con una cookie insegura.

## Estructura del repositorio

```text
backend/          API Node.js + Express + Mongoose (Render)
frontend-react/   SPA React + Vite (Vercel)  ← frontend del flujo end-to-end
frontend-next/    Next.js (SSR/SSG), entregado en la PA4; no forma parte del flujo desplegado de la EI
scripts/          verify-fullstack.mjs (verificación en la nube), servir-como-vercel.mjs (simulación local), verify-deploy.mjs (PA4)
docs/             Despliegue, seguridad, Lighthouse, pruebas, producción y evidencias
render.yaml       Blueprint opcional de Render
.github/          CI opcional (GitHub Actions)
```

## Cómo ejecutarlo en local

Requisitos: Node.js 20 o superior.

```bash
# 1) Backend  (http://localhost:4000)
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
# Edita .env: JWT_SECRET (≥32 caracteres), DEMO_USER_EMAIL y DEMO_USER_PASSWORD con valores PROPIOS.
# MONGODB_URI vacío = base en memoria; con tu cadena de Atlas usa MongoDB.
npm run dev

# 2) Frontend  (http://localhost:5173; Vite reenvía /api al backend)
cd frontend-react
npm install
cp .env.example .env
npm run dev
```

Inicia sesión con el correo y la contraseña que definiste en el `.env` del backend. Pruebas: `npm test` en `backend` (36) y
en `frontend-react` (4).

## Cómo desplegar y revisar

Guía paso a paso (Atlas → Render → Vercel → verificación): [`docs/DESPLIEGUE-NUBE.md`](docs/DESPLIEGUE-NUBE.md).
Verificación end-to-end de lo desplegado:

```bash
VERIFY_EMAIL=<correo-admin> VERIFY_PASSWORD=<clave-admin> \
  node scripts/verify-fullstack.mjs https://<proyecto>.vercel.app https://<servicio>.onrender.com
```

## Desarrollo por actividad

### Actividad 1 — Despliegue full-stack en la nube
Frontend en **Vercel** (`frontend-react/vercel.json`: *rewrite* de `/api`, fallback de la SPA y cabeceras de seguridad),
backend en **Render** (`render.yaml`, health check `/health`) y base de datos en **MongoDB Atlas** (Mongoose, esquemas con
validación, usuarios con contraseña hasheada). Variables de entorno documentadas en `docs/DESPLIEGUE-NUBE.md`; ningún secreto
está en el repositorio.

### Actividad 2 — Integración funcional y configuración remota
Flujo end-to-end: login → cookie de sesión → listado de solicitudes leído de MongoDB → registro de una solicitud → cambio de
estado (solo `admin`) → cierre de sesión. La configuración remota (`CORS_ORIGIN`, `MONGODB_URI`, `NODE_ENV=production`,
destino del *rewrite*) está tabulada en `docs/DESPLIEGUE-NUBE.md` y `scripts/verify-fullstack.mjs` la comprueba.

### Actividad 3 — Seguridad de la aplicación desplegada
HTTPS/SSL (certificados automáticos de Vercel/Render, HSTS, cookie `Secure` + `__Host-`), **XSS** (escapado de React,
saneamiento, CSP, cookie `httpOnly`), **CSRF** (`SameSite`, verificación de `Origin`, token por sesión) y **Helmet.js**,
además de límite de intentos, protección NoSQL y autorización por rol. Cada medida, el riesgo que atiende y su evidencia:
[`docs/SEGURIDAD.md`](docs/SEGURIDAD.md).

### Actividad 4 — Auditoría con Lighthouse, evidencias y mejora
Reportes en `docs/evidencias/lighthouse/`, interpretación, correcciones aplicadas y plan de mejora priorizado:
[`docs/LIGHTHOUSE.md`](docs/LIGHTHOUSE.md). Pruebas y resultados: [`docs/PRUEBAS.md`](docs/PRUEBAS.md). CI/CD con GitHub Actions
(`.github/workflows/ci.yml`) incluido solo como ampliación voluntaria.

## Evidencias

Se guardan en `docs/evidencias/`. Completa y marca cuando estén subidas:

- [ ] Atlas: cluster, usuario de base de datos (sin mostrar la contraseña) y colección `solicitudes` con documentos
- [ ] Render: servicio *Live*, variables de entorno (sin valores secretos) y `/health` con `"tipo":"mongodb"`
- [ ] Vercel: despliegue *Ready*, Root Directory `frontend-react` y la URL pública
- [ ] Flujo end-to-end en la URL de Vercel (login, crear solicitud, recargar, ver el documento en Atlas)
- [ ] Salida de `scripts/verify-fullstack.mjs` contra Vercel y Render
- [ ] Cookie de sesión en *DevTools → Application → Cookies* (`HttpOnly`, `Secure`, `SameSite`) y cabeceras de seguridad en *Network*
- [ ] Reportes de Lighthouse sobre la URL de Vercel
- [x] Pruebas automáticas y verificación local: [`docs/PRUEBAS.md`](docs/PRUEBAS.md) · Lighthouse local: `docs/evidencias/lighthouse/`

## Relación con los contenidos del sílabo

| Contenido | Dónde se aplicó |
| --- | --- |
| Despliegue de frontend (Vercel) y backend (Render); base remota (MongoDB Atlas) | `frontend-react/vercel.json`, `render.yaml`, `backend/src/data/mongo.js`, `docs/DESPLIEGUE-NUBE.md` |
| Variables de entorno y configuración remota | `backend/src/config.js`, `backend/.env.example`, tabla de variables |
| HTTPS/SSL | Certificados de Vercel/Render/Atlas, HSTS, cookie `Secure` |
| XSS y CSRF | `backend/src/middleware/seguridad.js`, `frontend-react/vercel.json`, `frontend-react/src/api/http.js` |
| Helmet.js | `backend/src/app.js` |
| Auditoría con Lighthouse | `docs/LIGHTHOUSE.md` |
| Bloques previos integrados: React (Context, rutas, Axios), Express, JWT, Next.js | `frontend-react/`, `backend/`, `frontend-next/` |

## Conclusiones

1. Desplegar en la nube obliga a pensar en lo que en local no se ve: variables de entorno por servicio, orden de
   despliegue (Atlas → Render → Vercel → `CORS_ORIGIN`), y que el plan gratuito de Render "duerme" el backend.
2. Hacer que el navegador hable solo con Vercel (*rewrite* de `/api`) simplificó la seguridad: la cookie de sesión es de
   primera parte, funciona en todos los navegadores y no hace falta abrir CORS más de lo necesario.
3. Mover el JWT de `sessionStorage` a una cookie `httpOnly` elimina el robo de sesión por XSS, pero introduce el riesgo de
   CSRF; por eso se combinaron `SameSite`, verificación de `Origin` y un token anti-CSRF. La seguridad se logra con capas, no con una sola medida.
4. Helmet, la CSP y los límites de intentos son baratos de aplicar y se pueden probar de forma automática; las pruebas de
   ataque (formulario CSRF desde otro sitio, scripts inyectados) dan más confianza que solo leer la configuración.
5. Lighthouse es útil pero hay que interpretarlo: los dos hallazgos reales (un error 401 "esperado" en consola y un
   `robots.txt` ausente) eran detalles de diseño; además, auditar en local no reemplaza auditar la URL desplegada.
6. Separar el repositorio de datos (MongoDB / memoria) con la misma interfaz permitió probar la lógica de negocio sin una
   base instalada, y dejar la verificación contra Atlas como un paso explícito y documentado.
7. Aprendimos que "funciona en mi máquina" no es evidencia: `verify-fullstack.mjs` convierte la revisión en un comando repetible.

## Limitaciones y mejoras

Ver "Plan breve de mejora" en [`docs/LIGHTHOUSE.md`](docs/LIGHTHOUSE.md) y "Limitaciones conocidas" en [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md).
