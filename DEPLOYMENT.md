# Deploying TCRS

This project can now be deployed as a single web app: the FastAPI backend serves the built React frontend, so users only need one public URL.

## Option 1: Docker

1. Copy [backend/.env.example](/c:/Users/user/projet/backend/.env.example) to `backend/.env`.
2. Update `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_URL`, and `ALLOWED_ORIGINS`.
3. Start the stack:

```bash
docker compose up --build
```

4. Open `http://localhost:8000`.

The included [docker-compose.yml](/c:/Users/user/projet/docker-compose.yml) starts:
- PostgreSQL
- The FastAPI app
- The production React build inside the same container

If you want to install the hosting dependencies outside Docker, use:

```bash
pip install -r requirements.deploy.txt
```

## Option 2: Any Docker-capable host

Use the root [Dockerfile](/c:/Users/user/projet/Dockerfile) on your host of choice.

Set these environment variables before deploy:

```env
DATABASE_URL=postgresql://...
SECRET_KEY=your-random-secret
FRONTEND_URL=https://your-public-domain
ALLOWED_ORIGINS=https://your-public-domain
EMAIL_ENABLED=false
```

The container starts with:

```bash
uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
```

## Frontend/API URL behavior

- Local frontend development still defaults to `http://localhost:8000`.
- Production builds default to same-origin requests.
- If you host the frontend separately, set [frontend/.env.example](/c:/Users/user/projet/frontend/.env.example)'s `VITE_API_BASE_URL`.

## Before sharing it publicly

- Generate a new production `SECRET_KEY`.
- Point `DATABASE_URL` at a persistent PostgreSQL database.
- Set `FRONTEND_URL` to the final public link so email buttons work.
- Set `ALLOWED_ORIGINS` to the exact frontend domain.
- If attachments matter for the demo, keep `/app/backend/uploads` on persistent storage.
- Turn on `EMAIL_ENABLED=true` only after real SMTP details are configured.
