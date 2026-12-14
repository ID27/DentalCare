# DentalCare

**A full-stack dental appointment management platform**

DentalCare is a web-based application designed to simplify the relationship between patients and dental professionals. It provides a centralized platform where patients can discover doctors, book appointments, and manage their appointments, while doctors can manage their schedules and handle incoming appointment requests through a dedicated portal.

The project is built with React, Node.js, Express, Prisma, and PostgreSQL. It uses a separate frontend for patients and doctors, with a shared backend responsible for authentication, authorization, database operations, and appointment management.

## Live Applications

| Application | URL |
|---|---|
| Patient Portal | https://dental-care-patient-rho.vercel.app/ |
| Doctor Portal | https://dental-care-doctor.vercel.app/ |
| Backend API | https://dental-care-pied.vercel.app/ |

The patient portal is the public entry point. Doctor access is managed separately through invitation-based registration.

## Project Architecture

DentalCare follows a three-part architecture:

```text
DentalCare/
│
├── patient_frontend/     # Patient-facing React application
│
├── doctor_frontend/      # Doctor-facing React application
│
└── server/               # Express backend and Prisma
    ├── prisma/
    ├── scripts/
    └── src/
        ├── config/
        ├── middleware/
        ├── routes/
        └── app.js
```

Both frontend applications communicate with the same backend API. The backend handles authentication, access control, business logic, and database operations.

## Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- REST API architecture
- JSON Web Tokens (JWT)
- bcrypt
- Cookie-parser
- CORS

### Database and ORM
- PostgreSQL
- Supabase
- Prisma ORM

### Deployment
- Vercel for the patient frontend
- Vercel for the doctor frontend
- Vercel for the backend API
- Supabase for PostgreSQL database hosting

## Main Features

### Patient Portal

Patients can:

- Create an account and log in.
- Access their personal dashboard.
- Browse available doctors.
- View doctor profiles and professional information.
- Book appointments based on doctor availability.
- View their appointment history.
- Access individual appointment details.
- Cancel eligible appointments.

### Doctor Portal

Doctors can:

- Register through a secure invitation link.
- Log in through a dedicated doctor portal.
- Access a protected dashboard.
- View and manage incoming appointments.
- Confirm or reject appointment requests.
- Manage their availability.
- View their associated patients.
- Access patient information and appointment history.

### Appointment Management

The application includes an appointment management system with the following statuses:

| Status | Description |
|---|---|
| PENDING | Appointment request awaiting a doctor's decision |
| CONFIRMED | Appointment accepted by the doctor |
| REJECTED | Appointment rejected by the doctor |
| CANCELLED | Appointment cancelled |
| COMPLETED | Appointment marked as completed |

Appointments have a 30-minute duration. The system checks doctor availability and prevents conflicting bookings.

## Authentication and Authorization

DentalCare uses JWT-based authentication with HTTP-only cookies.

The authentication system includes:

- Patient registration and login.
- Doctor registration and login.
- Password hashing using bcrypt.
- JWT generation and verification.
- HTTP-only authentication cookies.
- Protected API routes.
- Role-based authorization.
- Logout functionality.

Two user roles are supported:

- `PATIENT`
- `DOCTOR`

Protected routes use authentication middleware to verify the user's session. Authorization middleware ensures that users can only access resources permitted by their role.

### Doctor Invitation System

Doctor registration is not publicly open.

Instead, authorized administrators can generate individual invitation links using a backend script.

Each invitation:
- Is associated with a specific email address.
- Uses a randomly generated token.
- Stores a SHA-256 hash of the token in the database.
- Expires after seven days.
- Can only be used once.
- Invalidates previous unused invitations for the same email address when a new invitation is generated.

To generate an invitation:

```bash
cd server
node scripts/create-doctor-invitation.js doctor@example.com
```

The script outputs a registration link pointing to the deployed doctor portal.

## Database Structure

The application uses PostgreSQL, with Prisma as its ORM.

The main database entities include:

| Model | Purpose |
|---|---|
| User | Stores user information, credentials, and roles |
| DoctorProfile | Stores doctor-specific professional information |
| Availability | Defines a doctor's available appointment times |
| Appointment | Stores patient appointment requests and their statuses |
| DoctorInvitation | Stores hashed doctor registration tokens |

### Relationships

- A user can have a doctor profile.
- A doctor profile belongs to a user.
- A doctor can define multiple availability periods.
- A patient can have multiple appointments.
- Each appointment connects a patient with a doctor.
- Doctor invitations are associated with email addresses.

## API Structure

The backend exposes REST API endpoints under `/api`.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/patient/register` | Register a patient |
| POST | `/api/auth/patient/login` | Patient login |
| POST | `/api/auth/doctor/login` | Doctor login |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Retrieve the authenticated user |

### Patient Routes

Patient endpoints are organized under `/api/patients`.

They cover:
- Patient profile retrieval and updates.
- Appointment listing and booking.
- Appointment details.
- Appointment cancellation.
- Doctor discovery and doctor profile information.

### Doctor Routes

Doctor endpoints are organized under `/api/doctors`.

They cover:
- Doctor availability management.
- Appointment listing and management.
- Appointment confirmation and rejection.
- Patient listing.
- Patient profile and appointment history.

Protected endpoints require a valid authentication cookie and the appropriate user role.

## Getting Started

### Prerequisites

Before running the project locally, make sure you have:

- Node.js installed.
- npm installed.
- A PostgreSQL database.
- A Supabase project or another compatible PostgreSQL instance.
- Git installed.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd DentalCare
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_URL"
DIRECT_URL="YOUR_DIRECT_DATABASE_CONNECTION_URL"

JWT_SECRET="YOUR_SECRET_KEY"

NODE_ENV="development"

CLIENT_URLS="http://localhost:5173,http://localhost:5174"

DOCTOR_REGISTRATION_URL="http://localhost:5173/register"
```

Use your own database credentials and a strong, private JWT secret.

### 3. Configure Prisma

Generate the Prisma client:

```bash
npx prisma generate
```

Apply the existing database migrations:

```bash
npx prisma migrate deploy
```

### 4. Start the backend

```bash
npm run dev
```

The backend runs locally on:

```text
http://localhost:5001
```

### 5. Configure the patient frontend

Open another terminal:

```bash
cd patient_frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5001/api
```

Start the application:

```bash
npm run dev
```

The patient portal runs on:

```text
http://localhost:5174
```

### 6. Configure the doctor frontend

Open another terminal:

```bash
cd doctor_frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5001/api
```

Start the application:

```bash
npm run dev
```

The doctor portal runs on:

```text
http://localhost:5173
```

Both frontend applications communicate with the same backend.

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection URL, generally using the Supabase pooler |
| `DIRECT_URL` | Direct PostgreSQL connection URL |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `NODE_ENV` | Application environment |
| `CLIENT_URLS` | Comma-separated list of permitted frontend origins |
| `DOCTOR_REGISTRATION_URL` | Base URL used when generating doctor invitations |
| `VITE_API_URL` | Backend API URL used by each frontend |

**Important:** Environment files containing credentials must never be committed to GitHub. The `VITE_` prefix exposes frontend variables to the browser, so only public configuration values should use it.

## Deployment

The production application is deployed using Vercel and Supabase.

The deployment consists of three separate Vercel projects:

1. Patient frontend.
2. Doctor frontend.
3. Express backend.

Both frontend projects use the production backend URL:

```env
VITE_API_URL=https://dental-care-pied.vercel.app/api
```

The backend uses production environment variables configured through Vercel.

The backend CORS configuration must allow both deployed frontend origins and support credentials.

Authentication cookies are configured with:
- `HttpOnly`
- `Secure` in production
- `SameSite=None` in production
- A 24-hour expiration

The frontend API requests use `credentials: "include"` to send authentication cookies.

Both frontend applications also include Vercel rewrite configuration to support client-side React routing.

## Security Considerations

Security is an important part of DentalCare's architecture.

The application implements:

- Password hashing rather than storing plaintext passwords.
- JWT-based authentication.
- HTTP-only cookies to prevent JavaScript access to authentication tokens.
- Role-based access control.
- Protected backend routes.
- Single-use doctor registration invitations.
- Hashed invitation tokens in the database.
- CORS restrictions for authorized frontend origins.
- Environment variables for sensitive configuration.

Production deployments should use HTTPS and strong, private credentials.

## Future Improvements

Potential areas for future development include:

- Appointment completion reports and treatment summaries.
- Email notifications for appointment updates.
- Improved patient-doctor communication.
- More advanced scheduling and calendar functionality.
- Doctor profile customization.
- Administrative dashboard and user management.
- Appointment reminders.

## Project Objective

DentalCare was developed as a full-stack web development project, with a particular focus on backend engineering concepts.

The project demonstrates practical implementation of:

- REST API development.
- Authentication and authorization.
- Middleware and protected routes.
- Relational database design.
- ORM integration.
- Appointment scheduling and conflict prevention.
- Multiple frontend applications sharing a common backend.
- Production deployment and environment configuration.

## Author

Developed as a full-stack web development project.

**DentalCare — Connecting patients with dental professionals.**
**Ibrahima DIARRA**