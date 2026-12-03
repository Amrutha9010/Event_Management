# Eventora Event Management

Eventora is a full-stack event discovery, booking, and event administration application. Attendees can find events, reserve seats, submit UPI payment proof, and manage their bookings. An event conductor with the `ADMIN` role can manage events, bookings, check-ins, customers, and payment verification.

![Eventora event discovery page](docs/images/eventhub-home.png)

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 18, React Router, Axios, React Toastify, Recharts, Vite 5 |
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA, JWT |
| Database | MySQL (H2 is used by backend tests) |
| Build | npm and Maven |

## Features

### Attendees (`USER`)

- Public user registration and email/password login.
- Browse and search events by category, text, city, date, and price; view event details, availability, ratings, and reviews.
- Save favorite events, use coupons, and book one or more events with seat quantities.
- View booking status and ticket information in the user dashboard; eligible attendees can submit ratings and reviews.
- Pay by UPI: view payment instructions and QR code, then upload a transaction reference and JPG, PNG, or WEBP proof image for review.

### Event conductors (`ADMIN`)

- A separate admin login and a one-time initial admin account setup.
- Create, edit, and delete events; configure event details, capacity, images, and event-specific UPI payment information.
- Review bookings, verify or reject submitted UPI proofs, update booking status, and check attendees in.
- View customers and event and booking analytics.

There are exactly two account roles: `USER` and `ADMIN`. Public user registration cannot assign the admin role. The backend enforces role restrictions as well as the frontend route guards.

![Eventora management dashboard](docs/images/eventhub-dashboard.png)

## Application routes

| Path | Purpose |
| --- | --- |
| `/` | Authentication landing page |
| `/user/register`, `/user/login` | User account creation and login |
| `/admin/register`, `/admin/login` | One-time initial admin setup and admin login |
| `/discover`, `/events`, `/events/:id` | Event discovery and event details |
| `/dashboard`, `/cart`, `/payment/:bookingId` | User bookings, cart, and payment (login required) |
| `/admin/home` | Admin dashboard |
| `/admin/events/add`, `/admin/events/manage`, `/admin/events/:id/edit` | Admin event management |
| `/admin/bookings`, `/admin/payments`, `/admin/customers` | Admin booking, payment, and customer tools |
| `/privacy`, `/terms`, `/company` | Informational pages |

## API overview

All endpoints are rooted at `/api`. Protected endpoints require the JWT returned by login/registration, sent as `Authorization: Bearer <token>`.

| Area | Endpoints |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/admin/login`, `GET /auth/admin/setup-status`, `POST /auth/admin/register` (available only for the first admin) |
| Events | `GET /events` (supports `category`, `search`, `city`, `from`, `to`, `minPrice`, `maxPrice`), `GET /events/{id}`, `POST /events`, `PUT /events/{id}`, `DELETE /events/{id}` |
| Reviews | `GET /events/{eventId}/reviews`, `POST /events/{eventId}/reviews` |
| Favorites | `GET /favorites`, `POST /favorites/{eventId}`, `DELETE /favorites/{eventId}` |
| Bookings | `POST /bookings`, `POST /bookings/batch`, `GET /bookings/my`, `GET /bookings/user/{userId}` (owner or admin) |
| Payments | `GET /payments/{bookingId}/instructions`, `POST /payments/{bookingId}/submit` (multipart form with `transactionId` and `screenshot`) |
| Admin | `GET /admin/users`, `DELETE /admin/users/{userId}`, `GET /admin/bookings`, `GET /admin/analytics`, `PUT /admin/bookings/{bookingId}/status`, `PUT /admin/bookings/{bookingId}/check-in`, `GET /admin/payments/pending`, `PUT /admin/payments/{bookingId}/review`, `GET /admin/payments/{bookingId}/proof` |

Event reads are public. Event writes and `/admin` endpoints require an admin; booking, favorite, review, and payment operations require authentication, with ownership enforced for attendee data and payment proof.

## Project layout

```text
backend/                 Spring Boot application, API, security, services, and tests
database/                MySQL schema, sample SQL, and SQL migration files
frontend/                React and Vite application
scripts/start-dev.ps1    Windows helper to start the dev backend and frontend
docs/images/             README screenshots
PHASE1_IMPLEMENTATION.md Earlier implementation notes
PHASE2_IMPLEMENTATION.md Earlier implementation notes
```

## Run locally

### Requirements

- Java 17 and Maven
- Node.js and npm
- MySQL

### 1. Create the database

Create the empty database before starting the backend:

```sql
CREATE DATABASE ems_db;
```

The `dev` profile loads `database/ems_schema.sql` and Hibernate updates the schema. SQL files under `database/migrations` are provided for reference/manual migration; the application does not automatically run them through a migration framework. `database/sample_data.sql` is an optional manual import and is not needed for the normal development seed.

### 2. Start the backend

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

The API listens at `http://localhost:8081` by default. The development profile seeds a demo user, 16 sample events, and the `WELCOME10` and `STUDENT20` coupons. It does not create an admin account.

### 3. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:8081` by default.

### 4. Create the first admin

Open `http://localhost:5173/admin/login` and choose the create-account link while initial setup is available. The corresponding page is `/admin/register`. The backend uses a persistent database setup marker and a database lock so only one initial admin can be registered. After an admin exists, setup closes permanently, including if that admin is later deleted. There is no invitation code or setup secret.

### Windows one-command start

From the project root, after creating the database and installing frontend dependencies:

```powershell
.\scripts\start-dev.ps1
```

The script starts the backend with the `dev` profile, waits for its events API, then starts Vite. You can override ports with `-BackendPort` and `-FrontendPort`.

## Configuration

The `dev` profile reads these environment-variable overrides. Defaults are intended for local development. Set database credentials and a strong JWT secret in your shell before launching Maven if your local MySQL credentials differ:

```powershell
$env:DATABASE_URL = "jdbc:mysql://localhost:3306/ems_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DATABASE_USERNAME = "root"
$env:DATABASE_PASSWORD = "<your-local-mysql-password>"
$env:JWT_SECRET = "<a-long-random-secret-of-at-least-32-characters>"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5173"
```

Other supported backend variables:

| Variable | Purpose |
| --- | --- |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | Hibernate schema behavior (defaults to `update` in dev) |
| `EVENTORA_UPI_ID`, `EVENTORA_UPI_PAYEE_NAME` | Default merchant UPI details; events can also store their own payment details |
| `PAYMENT_PROOF_STORAGE_DIR` | Directory for uploaded payment proof (default `./uploads/payment-proofs`) |
| `EMAIL_NOTIFICATIONS_ENABLED` | Enable booking/payment email notifications (default `false`) |
| `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Sender and SMTP configuration when email is enabled |

For a non-default frontend API, set `VITE_API_BASE_URL` (full API URL, such as `http://localhost:8081/api`) and/or `VITE_API_PROXY_TARGET` (backend origin, such as `http://localhost:8081`) in `frontend/.env`. The defaults work with the local setup above.

Do not use the `dev` profile for a public deployment: it seeds demo data. For a deployment, set Spring's standard environment overrides such as `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `APP_JWT_SECRET`, and `APP_CORS_ALLOWED_ORIGINS`, plus payment and email settings. Use a strong private JWT key and the exact frontend origin(s) in CORS configuration. This repository does not define a separate production profile.

## Development seed account

The dev profile creates this attendee account:

| Role | Email | Password |
| --- | --- | --- |
| `USER` | `user@ems.com` | `User@123` |

The seeder refreshes its named sample events and coupons at startup. The seeded event dates are fixed in `DataSeeder.java`, so adjust them if you need upcoming events for a later demo.

## Build and test

Build the frontend:

```bash
cd frontend
npm run build
```

Run backend tests:

```bash
cd backend
mvn test
```

## License

This project is intended for academic and portfolio use.
