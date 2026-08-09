# Role-Based Academic Assignment & Submission Portal

A modern, high-fidelity, full-stack Academic Assignment & Submission Management System. Designed for school and college environments, this application features secure role-based controls for **Admins**, **Teachers**, and **Students**.

---

##  Tech Stack & Architecture

- **Backend**: ASP.NET Core 8 Web API, Entity Framework Core 8 (Code-First)
- **Frontend**: Next.js 16 (App Router, TypeScript, Premium Vanilla CSS with Glassmorphism)
- **Database**: PostgreSQL (containerized via Docker)
- **Security**: JWT Authentication (Role-based policies) & PBKDF2 Password Hashing
- **Tests**: xUnit Test Project with EF Core In-Memory database

---

##  Demo Credentials (Quick-Fill Available)

Pre-seeded accounts are immediately available for verification:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@portal.com` | `Admin@123` |
| **Teacher** | `teacher@portal.com` | `Teacher@123` |
| **Student** | `student@portal.com` | `Student@123` |

---

##  Get Started

### 1. Database Setup
Ensure Docker is running, then spin up the PostgreSQL container:
```bash
docker-compose up -d
```
*Note: Runs on localhost port `5435`.*

### 2. Backend Web API
Run migrations and start the ASP.NET Core backend:
```bash
# From project root
export DOTNET_ROOT=~/.dotnet
export PATH=$DOTNET_ROOT:$DOTNET_ROOT/tools:$PATH

# Apply migrations and launch Server (listening on http://localhost:5074)
dotnet run --project backend/AcademicAssignmentPortal.API/AcademicAssignmentPortal.API.csproj --launch-profile "http"
```
*Swagger UI documentation is available at `http://localhost:5074/swagger`.*

### 3. Run Unit Tests
```bash
dotnet test backend/AcademicAssignmentPortal.Tests/AcademicAssignmentPortal.Tests.csproj
```

### 4. Frontend Client
Install node modules and start Next.js dev server:
```bash
# From project root
cd frontend
npm install
npm run dev
```
*Open `http://localhost:3000` in your browser.*

---

## Documented System Assumptions

As requested, here are the core design assumptions implemented in this system:
1. **Single Submission per Student**: A student can submit exactly one response per assignment. If they need to change their answer, they can **edit/update** their existing response before the deadline, provided it has not been graded yet.
2. **Late Submission Handling**: Submissions created *after* the assignment deadline are accepted, but their status is automatically marked as `Late`.
3. **Draft and Published Assignments**: Teachers can create assignments as `Draft` (hidden from students) or `Published`. A `Published` assignment requires a future-dated deadline.
4. **Grading Integrity**: Only the specific teacher assigned to the Subject & Course is allowed to create assignments, view submissions, and grade them. Grades cannot exceed the assignment's max score.
5. **No Self-Deletion**: Admins are protected against deleting their own active session user account in `UsersController`.
