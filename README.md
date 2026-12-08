# Yield Sync Frontend

Vue 3 + Vuetify frontend for Yield Sync. It talks only to the Yield Sync API server (`/api`); see the server's
`API.md` for the endpoints.

The UI shows what the database has and leaves out what it does not: a field with no data is hidden rather than shown as
a dash or a zero. Prices come from the newest candle the candle-generator stored.

## Develop

```sh
npm install
npm run dev          # Vite on :5173, calls the API at http://localhost:5000
npm run type-check
npm run build
```

## Run in production

`npm start` runs `server.js`, which serves `dist/` and forwards `/api` to the API server.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4173` | Port to listen on |
| `BACKEND_URL` | `http://localhost:5000` | API server origin, e.g. `http://${{server.RAILWAY_PRIVATE_DOMAIN}}:8080` on Railway |

The API server can also serve `dist/` itself (`APP__FRONTEND_DIR`), which removes the need for this proxy.
