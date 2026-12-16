# README — Evaluación Integral (EI)

> **Curso:** PROGRAMACION WEB - II  
> **Código:** 30690  
> **Periodo:** 202620 · **Institución:** ISIL  
> **Evaluación:** EI — Evaluación Integral (Sesión 16 · Sesiones evaluadas 14 y 15)  
> **Proyecto:** Plataforma de Gestión de Solicitudes Académicas  
> **Equipo:** G8

---

## 1. Integrantes

| # | Nombre completo | Rol | Aporte principal |
|---|---|---|---|
| 1 | Matias Reynaldo Reategui Sotelo | Backend y base de datos | Configuración, capa de datos con MongoDB Atlas (Mongoose), rutas de solicitudes, `/health`, `render.yaml` y README. |
| 2 | Jose Stuart Fonseca Vega | Frontend React | SPA: sesión por cookie `httpOnly` + token CSRF, cliente Axios, validación de respuestas, rutas protegidas y `vercel.json`. | Seguridad y producción |
| 3 | Christian Paolo Vera Palomino | Despliegue, verificación y auditoría | Despliegue en Vercel/Render/Atlas, scripts de verificación, auditoría Lighthouse y CI opcional. | Helmet, CSRF, XSS, límite de intentos, autenticación/autorización, pruebas de seguridad y documentación de seguridad. |

---

## 2. Descripción y objetivo

**Problema:**  
Una solución que solo corre en local no demuestra capacidad de despliegue, integración entre servicios ni seguridad en un entorno real expuesto a Internet. La plataforma de solicitudes académicas (constancias, rectificaciones, traslados, retiros, convalidaciones) necesitaba pasar a la nube, conservar sus funciones y protegerse contra riesgos comunes.

**Objetivo:**  
Llevar la plataforma a un entorno de nube y demostrar operación full-stack, seguridad y auditoría: desplegar el frontend en Vercel y el backend en Render con persistencia en MongoDB Atlas, proteger la aplicación (HTTPS, XSS, CSRF, Helmet.js) y auditarla con Lighthouse, integrando lo aprendido en las sesiones 14 y 15 con los bloques previos del curso (React, Node.js/Express, JWT).

**Solución desarrollada:**  
Los usuarios inician sesión; todos pueden consultar y registrar solicitudes y **solo el rol `admin` puede resolverlas** (cambiar su estado).

```
 Navegador ──HTTPS──▶ Vercel (SPA React) ──rewrite /api──HTTPS──▶ Render (Express) ──TLS──▶ MongoDB Atlas
                       · CSP y cabeceras                          · Helmet, CSRF, rate limit      · usuarios
                       · mismo origen para el navegador           · JWT en cookie httpOnly        · solicitudes
```

Decisiones técnicas principales (justificación completa en `docs/`):

1. **El navegador solo habla con Vercel**, que reenvía `/api/*` a Render. La cookie de sesión es de primera parte (`SameSite=Lax`) y no depende de cookies de terceros.
2. **JWT en cookie `httpOnly` + token anti-CSRF en memoria**, en lugar de `sessionStorage`: no hay nada robable por JavaScript ante un XSS, y el CSRF se bloquea con `SameSite`, verificación de `Origin` y token.
3. **Repositorio de datos con dos implementaciones** (MongoDB y memoria) con la misma interfaz: producción exige MongoDB; desarrollo y pruebas funcionan sin instalar una base.
4. **Fallar rápido:** el backend no arranca con secretos débiles, sin base de datos en producción o con una cookie insegura.

### URLs de la solución desplegada

| Componente | URL |
|---|---|
| Frontend (Vercel) | https://evaluacion-integral-azure.vercel.app/ |
| Backend (Render) — `GET /health` | https://evaluacion-integral.onrender.com/health |
| Base de datos | MongoDB Atlas (cluster M0, base `solicitudes`; sin URL pública) |


### Estructura del repositorio

```
backend/          API Node.js + Express + Mongoose (Render)
frontend-react/   SPA React + Vite (Vercel) — frontend del flujo end-to-end
frontend-next/    Next.js (SSR/SSG), entregado en la PA4; no forma parte del flujo desplegado de la EI
scripts/          verify-fullstack.mjs (verificación en la nube), servir-como-vercel.mjs (simulación local), verify-deploy.mjs (PA4)
docs/             Despliegue, seguridad, Lighthouse, pruebas, producción y evidencias
render.yaml       Blueprint opcional de Render
.github/          CI opcional (GitHub Actions)
```

### Desarrollo por actividad

**Actividad 1 — Despliegue full-stack en la nube**  
Frontend en **Vercel** (`frontend-react/vercel.json`: *rewrite* de `/api`, fallback de la SPA y cabeceras de seguridad), backend en **Render** (`render.yaml`, health check `/health`) y base de datos en **MongoDB Atlas** (Mongoose, esquemas con validación, contraseñas hasheadas). Variables de entorno documentadas en [`docs/DESPLIEGUE-NUBE.md`](docs/DESPLIEGUE-NUBE.md); ningún secreto está en el repositorio.

**Actividad 2 — Integración funcional y configuración remota**  
Flujo end-to-end: login → cookie de sesión → listado de solicitudes leído de MongoDB → registro de una solicitud → cambio de estado (solo `admin`) → cierre de sesión. La configuración remota (`CORS_ORIGIN`, `MONGODB_URI`, `NODE_ENV=production`, destino del *rewrite*) está tabulada en `docs/DESPLIEGUE-NUBE.md` y `scripts/verify-fullstack.mjs` la comprueba.

**Actividad 3 — Seguridad de la aplicación desplegada**

| Medida | Riesgo que atiende |
|---|---|
| HTTPS/SSL (certificados automáticos de Vercel/Render, HSTS, cookie `Secure` + prefijo `__Host-`) | Intercepción y alteración del tráfico. |
| XSS: escapado de React, saneamiento, CSP, cookie `httpOnly` | Inyección de scripts y robo de sesión. |
| CSRF: `SameSite`, verificación de `Origin`, token por sesión | Peticiones no autorizadas desde otros sitios. |
| Helmet.js (`backend/src/app.js`) | Cabeceras HTTP inseguras por defecto en Express. |
| Límite de intentos, protección NoSQL, autorización por rol | Fuerza bruta, inyección NoSQL y escalada de privilegios. |

Detalle y evidencias: [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md).

**Actividad 4 — Auditoría con Lighthouse, evidencias y mejora**  
Reportes en `docs/evidencias/lighthouse/`, interpretación, correcciones aplicadas y plan de mejora priorizado en [`docs/LIGHTHOUSE.md`](docs/LIGHTHOUSE.md). Pruebas y resultados en [`docs/PRUEBAS.md`](docs/PRUEBAS.md). El CI/CD con GitHub Actions (`.github/workflows/ci.yml`) se incluye solo como ampliación voluntaria, no calificada.

### Relación con los contenidos del sílabo

| Contenido | Dónde se aplicó |
|---|---|
| Despliegue en Vercel y Render; base remota en MongoDB Atlas | `frontend-react/vercel.json`, `render.yaml`, `backend/src/data/mongo.js`, `docs/DESPLIEGUE-NUBE.md` |
| Variables de entorno y configuración remota | `backend/src/config.js`, `backend/.env.example` |
| HTTPS/SSL | Certificados de Vercel/Render/Atlas, HSTS, cookie `Secure` |
| XSS y CSRF | `backend/src/middleware/seguridad.js`, `frontend-react/vercel.json`, `frontend-react/src/api/http.js` |
| Helmet.js | `backend/src/app.js` |
| Auditoría con Lighthouse | `docs/LIGHTHOUSE.md` |
| Bloques previos integrados (React, Express, JWT, Next.js) | `frontend-react/`, `backend/`, `frontend-next/` |

---

## 3. Cómo ejecutar o revisar

**Requisitos:** Node.js 20 o superior.

```bash
# 1) Backend (http://localhost:4000)
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
# Editar .env: JWT_SECRET (≥32 caracteres), DEMO_USER_EMAIL y DEMO_USER_PASSWORD con valores propios.
# MONGODB_URI vacío = base en memoria; con la cadena de Atlas usa MongoDB.
npm run dev

# 2) Frontend (http://localhost:5173; Vite reenvía /api al backend)
cd frontend-react
npm install
cp .env.example .env
npm run dev

# Pruebas automáticas
cd backend && npm test          # 36 pruebas
cd frontend-react && npm test   # 4 pruebas
```

**Verificación end-to-end sobre lo desplegado:**

```bash
VERIFY_EMAIL=<correo-admin> VERIFY_PASSWORD=<clave-admin> \
  node scripts/verify-fullstack.mjs https://<proyecto>.vercel.app https://<servicio>.onrender.com
```

**Pasos de revisión:**
1. Abrir `<URL de Render>/health` y esperar la respuesta (el servicio puede estar dormido). Debe indicar `"tipo":"mongodb"`.
2. Abrir la URL de Vercel e iniciar sesión con el usuario de revisión indicado por el equipo.
3. Listar solicitudes, registrar una nueva y recargar la página para comprobar la persistencia en MongoDB Atlas.
4. Con un usuario `admin`, cambiar el estado de una solicitud; con un usuario común, comprobar que no puede.
5. En *DevTools → Application → Cookies* verificar `HttpOnly`, `Secure` y `SameSite`; en *Network* revisar las cabeceras de seguridad.


> No se publican contraseñas, tokens, credenciales ni datos sensibles en este repositorio.

---

## 4. Conclusiones

1. Desplegar en la nube obliga a considerar lo que en local no se ve: variables de entorno por servicio, el orden de despliegue (Atlas → Render → Vercel → `CORS_ORIGIN`) y que el plan gratuito de Render "duerme" el backend.
2. Que el navegador hable solo con Vercel (*rewrite* de `/api`) simplificó la seguridad: la cookie de sesión es de primera parte, funciona en todos los navegadores y no hace falta abrir CORS más de lo necesario.
3. Mover el JWT de `sessionStorage` a una cookie `httpOnly` elimina el robo de sesión por XSS, pero introduce riesgo de CSRF; por eso se combinaron `SameSite`, verificación de `Origin` y un token anti-CSRF. La seguridad se logra por capas.
4. Helmet, la CSP y los límites de intentos son baratos de aplicar y se prueban de forma automática; las pruebas de ataque (formulario CSRF desde otro sitio, scripts inyectados) dan más confianza que solo leer la configuración.
5. Lighthouse es útil pero hay que interpretarlo: los dos hallazgos reales (un error 401 "esperado" en consola y un `robots.txt` ausente) eran detalles de diseño; además, auditar en local no reemplaza auditar la URL desplegada.
6. Separar el repositorio de datos (MongoDB / memoria) con la misma interfaz permitió probar la lógica de negocio sin base instalada y dejar la verificación contra Atlas como un paso explícito.
7. "Funciona en mi máquina" no es evidencia: `verify-fullstack.mjs` convierte la revisión en un comando repetible.

---
