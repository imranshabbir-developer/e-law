# e-Wakeel

Multi-tenant lawyer case management SaaS for Pakistan. Phase 1 is a digital court diary: register cases, record proceedings, set next dates, reminders, and a client portal.

## Stack

- **Backend:** Python 3.12, Django 5, DRF, PostgreSQL, Celery + Redis, JWT httpOnly cookies
- **Frontend:** Next.js (App Router), TypeScript, Tailwind, TanStack Query/Table, RHF + Zod, next-intl, Motion
- **Theme:** HEC green (`#006838`) slim SaaS UI

## Quick start (local)

### Prerequisites

- Python 3.12+, Node 20+, PostgreSQL, Redis
- Database credentials (default local):

```env
POSTGRES_DB=e_wakeel_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=ipsdb
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
```

### 1. Environment

```bash
cp .env.example .env
```

### 2. Backend (new laptop / fresh clone)

**Migrations vs seeders (both are needed):**

| Piece | What it does | Command |
|-------|----------------|---------|
| **Migrations** | Create empty tables/columns (schema only — no users/cases) | `python manage.py migrate` |
| **Seeders** | Load Punjab master data + demo firm/users/cases | `seed_master_data` / `seed_demo_data` |

You do **not** need to copy a Postgres dump between laptops for development. Clone the repo, create a local DB, then bootstrap:

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
python scripts/ensure_db.py          # creates Postgres DB if missing
python manage.py bootstrap_local     # migrate + master seed + demo seed + reminders
python manage.py runserver 8000
```

Equivalent step-by-step (same result):

```bash
python manage.py migrate
python manage.py seed_master_data      # provinces, districts, courts, stages…
python manage.py seed_demo_data        # firm, all roles, sample cases (incl. 18 Dec hearings)
python manage.py setup_reminder_schedule
```

Re-run `bootstrap_local` anytime — seeders upsert and are safe to repeat.

| Username | Password | Role | Sees |
|----------|----------|------|------|
| `superadmin` | `Admin@12345` | Super Admin | All firms + master data |
| `firm_admin` | `Demo@12345` | Firm Admin | All firm cases, staff, clients, reports |
| `junior1` | `Demo@12345` | Junior Advocate | Cases assigned to Sara Khan |
| `junior2` | `Demo@12345` | Junior Advocate | Cases assigned to Hamza Raza |
| `munshi1` | `Demo@12345` | Munshi / Clerk | Assigned / munshi cases + diary |
| `client1` | `Demo@12345` | Client (individual) | Bilal Hussain cases only |
| `client_co` | `Demo@12345` | Client (company) | Punjab Traders cases only |

Demo firm: **Malik & Associates** (Lahore) with sample civil, criminal, family and writ matters.

Options:

```bash
python manage.py bootstrap_local --skip-demo     # schema + master only
python manage.py bootstrap_local --skip-migrate  # reseed only
```

### 3. Celery (optional for reminders)

```bash
cd backend
celery -A config worker -l info -B
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Docker Compose

```bash
docker compose up --build
```

## Roles

| Role | Access |
|------|--------|
| Super Admin | All firms, master data |
| Firm Admin | Firm cases, staff, clients, reports, audit |
| Junior / Munshi | Assigned cases, diary, hearing updates |
| Client | Read-only portal for allowed cases |

Public **Sign up** creates a Firm + Firm Admin (free trial). Clients never self-signup.

## API docs

- Swagger: [http://localhost:8000/api/docs/](http://localhost:8000/api/docs/)
- Schema: [http://localhost:8000/api/schema/](http://localhost:8000/api/schema/)

## Tests

```bash
cd backend
pytest tests -q
```

Covers tenant isolation, role scoping, next-date rule, and internal-note privacy from client APIs.

## Daily database backup

See [docs/BACKUP.md](docs/BACKUP.md).

## Deployment modes

- `DEPLOYMENT_MODE=shared` — multi-tenant SaaS (default)
- `DEPLOYMENT_MODE=dedicated` — same codebase for a single-firm install on client hosting

## Out of scope (later phases)

Document uploads, WhatsApp/SMS/email channels, fees/ledger, court sync, native app, AI.
