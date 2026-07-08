# RoomSync

Sistema inteligente de automatización logística e integración financiera para roomies (UCE).

- **Frontend:** React + Vite + Tailwind CSS (`roomie-front/`)
- **Backend:** Node.js + Express (`roomie-back/`)
- **Base de datos:** SQLite local (se crea y se llena con datos de ejemplo automáticamente)

## Levantar todo con Docker

```bash
docker compose up --build
```

- App web: http://localhost:5173
- API: http://localhost:3001/api/health

## Desarrollo local (sin Docker)

```bash
# Terminal 1 — backend
cd roomie-back && npm install && npm start

# Terminal 2 — frontend
cd roomie-front && npm install && npm run dev
```

## Endpoints principales

CRUD completo (`GET / POST / PUT / DELETE`) en:

`/api/users` · `/api/households` · `/api/expenses` · `/api/inventory` · `/api/documents` · `/api/notifications`

y un agregado para el dashboard: `GET /api/summary`.
