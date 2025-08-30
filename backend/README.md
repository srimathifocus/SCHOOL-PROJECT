# Student Fees & Management System — Backend

Secure Express/MongoDB backend with JWT auth, role-based access, Swagger UI.

- **Dashboard-ready endpoints**: counts and fee summaries
- **Staff management**: assign standards
- **Standards & sections**
- **Students CRUD** + Transfer Certificate PDF + Excel backup
- **Fees**: structure per standard, custom installment collection with auto-term & receipts PDF
- **Reports**: collections by date, outstanding, student ledger, standard/section summaries
- **Role-based permissions**: Admin, Accounts
- **Security**: Helmet, CORS allowlist, rate limiting, mongo sanitize, XSS clean, Joi validation
- **Logging**: Winston + Morgan
- **Swagger docs**: `/api/docs`

## Quick Start

```bash
cp .env.example .env
# edit MONGODB_URI and CORS_ORIGIN in .env

npm install
npm run seed:admin   # creates admin admin@focus.com / focus123#
npm start
```

Open Swagger UI at: `http://localhost:8080/api/docs`

### Environment
- **MONGODB_URI**: Mongo connection string
- **JWT_SECRET / JWT_EXPIRES_IN**
- **PORT**: default 8080
- **CORS_ORIGIN**: comma-separated allowed origins (wildcards not recommended in prod)
- **NODE_ENV**: development | production
- **ORGANIZATION_NAME**: used in receipts/exports
- **DOWNLOAD_DIR**: path for generated PDFs/Excel (served at `/downloads`)

## Auth & Headers
- Login via `POST /api/auth/login` to receive a JWT.
- Send token on protected routes: `Authorization: Bearer <token>`.
- Roles used: `admin`, `accounts`.

Example:

```bash
# Login
curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@focus.com","password":"focus123#"}'

# Use token
curl -s http://localhost:8080/api/students \
  -H "Authorization: Bearer <TOKEN>"
```

## Access Control Summary
- **/api/auth/**: public
- **/api/staff/**: admin
- **/api/academic/**: admin
- **/api/students/**: admin, accounts
- **/api/fees/**: admin, accounts
- **/api/reports/**: admin, accounts
- **/api/utils/**: admin
- **/api/dashboard/**: admin, accounts

## API Endpoints (for Frontend)
Base URL: `http://localhost:8080/api`

### Auth
- POST `/auth/login`
  - Body: `{ email: string, password: string }`
  - Returns: `{ token, user }`

### Staff (admin)
- POST `/staff`
  - Body: `{ name: string, qualification?: string, standards?: string[] }`
- GET `/staff`
- PUT `/staff/:id`
  - Body: `{ name?, qualification?, standards?: string[] }`
- DELETE `/staff/:id`
- POST `/staff/:id/assign-standards`
  - Body: `{ standardIds: string[] }`

### Academic (admin)
- POST `/academic/standards`
  - Body: `{ name: string }`
- GET `/academic/standards`
- POST `/academic/sections`
  - Body: `{ name: string, standard: string }`
- GET `/academic/sections?standard=<standardId>`

### Students (admin, accounts)
- POST `/students`
  - Body:
    ```json
    {
      "admissionNo": "S-1001",
      "rollNo": "1",
      "name": "John Doe",
      "fatherName": "",
      "address": "",
      "gender": "M",            // M | F
      "standard": "<standardId>",
      "section": "<sectionId>"
    }
    ```
- GET `/students?standard=<id>&section=<id>&active=<bool>`
- PUT `/students/:id`
  - Body: any of `{ rollNo, name, fatherName, address, gender, standard, section, active }`
- DELETE `/students/:id`
- POST `/students/:id/tc`
  - Body: `{ reason?: string }`
  - Effect: deactivates student and generates TC (PDF available under `/downloads`)

### Fees (admin, accounts)
- POST `/fees/structure`
  - Body: `{ standard: string, totalFee: number }`
- POST `/fees/collect`
  - Body: `{ studentId: string, amount: number, remarks?: string }`
  - Returns: payment + receipt path (PDF under `/downloads`)
- GET `/fees/ledger/:id` — student ledger summary
- GET `/fees/report/standard?standardId=<id>`
- GET `/fees/report/section?sectionId=<id>`

### Reports (admin, accounts)
- GET `/reports/collections?from=<ISO>&to=<ISO>`
- GET `/reports/outstanding`
- GET `/reports/outstanding/export` — returns Excel export path (served from `/downloads`)

### Utilities (admin)
- GET `/utils/backup` — returns DB backup archive path
- POST `/utils/restore`
  - Body: `{ file: string }` (path to backup archive)

### Dashboard (admin, accounts)
- GET `/dashboard/summary`
  - Returns counts for students/staff and fee totals `{ collected, totalDue, balance }` plus quick links

## Swagger
- Full schemas and examples at: `http://localhost:8080/api/docs`

## Notes
- **Downloads**: Generated PDFs/Excel are served from `/downloads` (configurable via `DOWNLOAD_DIR`).
- **Validation**: Requests validated with Joi; errors return `{ message, details }` with appropriate status code.
- **Errors**: Unknown routes return 404 `{ message: "Route not found" }`.
