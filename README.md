# CDAM – Confidential Data Access Monitor

A full-stack confidential data monitoring dashboard for detecting screenshot activity, bulk exports, unauthorized access, and unusual downloads, with real-time alerts.

## Technologies

- React + Vite
- Flask
- Flask-SQLAlchemy / MySQL-compatible database
- Flask-SocketIO
- Flask-JWT-Extended
- Recharts

## Demo login

- Email: `admin@cdam.com`
- Password: `Admin@123`

## Run locally (Windows)

### Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The API runs at `http://localhost:5000`. It automatically creates a SQLite database and demo records for development.

For MySQL, set `DATABASE_URL` in `.env` to a SQLAlchemy MySQL URL, for example:

```text
mysql+pymysql://user:password@localhost/cdam
```

Install `pymysql` when using MySQL.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

## API

- `POST /api/auth/login` — authenticate and receive a JWT
- `GET /api/dashboard` — protected dashboard data
- `POST /api/events` — report a screenshot or data-access event
- `GET /api/health` — service health check
- Socket.IO event: `new_alert`

## Screenshot monitoring

CDAM identifies screenshot activity and data-access events and shows them in the live activity feed. Screenshot detections are displayed as critical alerts with the employee, department, resource, timestamp, and investigation status.

A production screenshot-detection deployment requires an approved endpoint agent, OS-level permissions, employee notification and consent controls, privacy policies, audit rules, HTTPS, and secure secret storage.

## Security note

This dashboard prototype does not capture screenshots or employee desktop activity by itself. Those events must be sent by an authorized endpoint monitoring agent through the protected `/api/events` API.