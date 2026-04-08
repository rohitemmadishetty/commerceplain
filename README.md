# CommercePlain

FastAPI-based Python service.

## Run backend

From the project root:

```bash
python3 src/main/python/app/main.py
```

When loading a user via `/github/{userid}`, the response now includes `orders` with order status and product information. You can also fetch only orders using `/orders/{userid}`.

Order control APIs:
- `PATCH /orders/{userid}/{order_id}` to update `unit_price`, `quantity`, `tax`, and optionally `status`. The API recalculates and returns `total_amount`.
- `POST /orders/reload` to reload initial order data from `data/mock_mappings.json`.

Persistence notes:
- Detailed order fields are persisted in `order_details` (product + pricing + totals).
- Existing compact fields are also persisted in `orders` for backward compatibility.

## Build with uv

From the project root:

```bash
~/.local/bin/uv build
```

Artifacts are generated in `dist/`:

- `commerceplain-0.1.0.tar.gz`
- `commerceplain-0.1.0-py3-none-any.whl`

## Run frontend

From the `frontend/` directory:

```bash
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and calls backend APIs on `http://localhost:8000`.

## Frontend dependency risk note

`npm audit` reports a moderate vulnerability through `vite` -> `esbuild` (GHSA-67mh-4wv8-2f99). We are intentionally keeping current versions for now because the automatic fix requires a breaking major upgrade of Vite.

Current decision:
- Treat this as a dev-server-only risk.
- Do not expose the Vite dev server to untrusted networks.
- Use production builds for deployment (`npm run build`).
