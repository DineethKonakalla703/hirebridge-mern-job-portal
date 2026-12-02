# HireBridge — Online Job Portal (MERN Stack)

A full-stack, role-based Online Job Portal built with **MongoDB, Express.js, React.js (Vite + Tailwind CSS), and Node.js**. HireBridge connects job seekers (Candidates) with hiring teams (Recruiters) while giving platform Administrators full moderation and user-management controls.

---

## Key Features

### Candidate Features
- Account registration and JWT authentication
- Profile creation and editing (headline, bio, contact info, portfolio/GitHub/LinkedIn links)
- Skills tag manager and Education history management
- Secure **PDF resume upload** (`.pdf` MIME + extension + `%PDF-` magic-byte check, max 5 MB) with private preview/download
- Browse jobs, search by title/skill/company, and filter by location, job type, experience level, and minimum salary with sorting & pagination
- View detailed job descriptions and company profiles
- Save/bookmark jobs and manage Saved Jobs list
- One-click job applications with optional cover note and automatic **duplicate application prevention**
- Track application status (`Applied`, `Under Review`, `Shortlisted`, `Rejected`, `Selected`) with status history timeline
- Withdraw pending applications (`Applied` or `Under Review`)

### Recruiter Features
- Recruiter registration, login, and Company Profile setup/editing
- Create, edit, delete, and activate/deactivate job postings
- Recruiter dashboard with hiring statistics and recent applicants
- Filter and review applicants across posted jobs
- Inspect full candidate profiles and access applicant PDF resumes (strictly scoped to applicants who applied to the recruiter's own jobs)
- Update application statuses (`Under Review`, `Shortlisted`, `Rejected`, `Selected`)

### Administrator Features
- Platform-wide analytics dashboard (users, companies, active/inactive jobs, applications)
- Search and filter registered users and recruiters
- Activate or deactivate user/recruiter accounts
- Moderate job postings (pause/activate or permanently delete inappropriate/fraudulent listings)

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES6+), Tailwind CSS, React Router v7, Axios, Context API, React Hot Toast, Lucide Icons |
| **Backend** | Node.js, Express.js, Mongoose ODM, express-validator, Helmet, CORS |
| **Database** | MongoDB (local or MongoDB Atlas) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Role-Based Access Control (RBAC) |
| **File Storage** | Multer (`memoryStorage`) + Private local disk storage or Cloudinary (`authenticated` raw PDFs) |
| **Testing & Linting** | Jest, Supertest, `mongodb-memory-server`, ESLint |

---

## System Architecture

```text
+---------------------------+        HTTPS / JSON + JWT        +---------------------------+
|     React + Vite SPA      | <------------------------------> |   Express.js REST API     |
|  (Tailwind, Router, Auth) |                                  |  (MVC + RBAC Middleware)  |
+---------------------------+                                  +-------------+-------------+
                                                                             |
                                                 +---------------------------+---------------------------+
                                                 |                                                       |
                                                 v                                                       v
                                   +---------------------------+                           +---------------------------+
                                   |    MongoDB + Mongoose     |                           |   Private Resume Storage  |
                                   | (6 Schemas & Indexes)     |                           | (Local Disk / Cloudinary) |
                                   +---------------------------+                           +---------------------------+
```

---

## Database Schema (6 Mongoose Models)

1. **`User`**: `name`, `email` (unique), `password` (bcrypt hashed, `select: false`), `role` (`candidate` | `recruiter` | `admin`), `isActive`, timestamps.
2. **`CandidateProfile`**: `user` (unique ref `User`), `headline`, `phone`, `location`, `bio`, `experienceYears`, `skills[]`, `education[]`, `resume` metadata, social links.
3. **`Company`**: `recruiter` (unique ref `User`), `name`, `industry`, `location`, `website`, `size`, `description`, `logoUrl`, `foundedYear`.
4. **`Job`**: `recruiter` (ref `User`), `company` (ref `Company`), `title`, `description`, `requirements[]`, `responsibilities[]`, `skillsRequired[]`, `location`, `jobType`, `experienceLevel`, `salaryMin`, `salaryMax`, `currency`, `openings`, `applicationDeadline`, `isActive`. Text + filter indexes.
5. **`Application`**: `job` (ref `Job`), `candidate` (ref `User`), `recruiter` (ref `User`), `status`, `coverLetter`, `resumeSnapshot`, `statusHistory[]`. **Unique compound index `{ job: 1, candidate: 1 }`** prevents duplicate applications.
6. **`SavedJob`**: `candidate` (ref `User`), `job` (ref `Job`). Unique compound index `{ candidate: 1, job: 1 }`.

---

## API Endpoint Documentation (38 Endpoints)

### Health
- `GET /api/health` — Server health check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register candidate or recruiter (public)
- `POST /api/auth/login` — Authenticate user & issue JWT (public)
- `GET /api/auth/me` — Get current user + profile/company (private)
- `PUT /api/auth/change-password` — Update password (private)

### Candidate (`/api/candidates`)
- `GET /api/candidates/dashboard` — Candidate dashboard stats & recent applications (`candidate`)
- `GET /api/candidates/profile` — Get candidate profile (`candidate`)
- `PUT /api/candidates/profile` — Update profile, skills & education (`candidate`)
- `POST /api/candidates/resume` — Upload/replace PDF resume (`candidate`)
- `DELETE /api/candidates/resume` — Delete uploaded resume (`candidate`)
- `GET /api/candidates/resume/:candidateId` — Stream/download private PDF resume (`owner candidate`, `applied recruiter`, or `admin`)

### Company (`/api/companies`)
- `GET /api/companies` — List companies (public)
- `GET /api/companies/my` — Get recruiter's company profile (`recruiter`)
- `PUT /api/companies/my` — Create/update recruiter's company profile (`recruiter`)
- `GET /api/companies/:id` — View company details and active jobs (public)

### Jobs (`/api/jobs`)
- `GET /api/jobs` — Search, filter, sort, and paginate active jobs (public)
- `GET /api/jobs/:id` — Get full job details & applicant count (public)
- `GET /api/jobs/recruiter/my` — List recruiter's posted jobs with applicant counts (`recruiter`)
- `GET /api/jobs/recruiter/stats` — Recruiter dashboard statistics (`recruiter`)
- `POST /api/jobs` — Create job posting (`recruiter`, requires company profile)
- `PUT /api/jobs/:id` — Edit job posting (`owner recruiter`)
- `PATCH /api/jobs/:id/status` — Activate/deactivate job (`owner recruiter`)
- `DELETE /api/jobs/:id` — Delete job & associated applications (`owner recruiter`)

### Applications (`/api/applications`)
- `POST /api/applications/:jobId` — Apply to job (`candidate`, requires uploaded resume)
- `GET /api/applications/my` — List candidate's applications with pagination (`candidate`)
- `DELETE /api/applications/:id` — Withdraw application when `Applied` or `Under Review` (`owner candidate`)
- `GET /api/applications/recruiter` — List all applications across recruiter's jobs (`recruiter`)
- `GET /api/applications/job/:jobId` — List applicants for specific job (`owner recruiter`)
- `PATCH /api/applications/:id/status` — Update application status (`owner recruiter`)

### Saved Jobs (`/api/saved-jobs`)
- `GET /api/saved-jobs` — List bookmarked jobs (`candidate`)
- `POST /api/saved-jobs/:jobId` — Bookmark a job (`candidate`)
- `DELETE /api/saved-jobs/:jobId` — Remove bookmark (`candidate`)

### Administrator (`/api/admin`)
- `GET /api/admin/stats` — Platform statistics & recent activity (`admin`)
- `GET /api/admin/users` — List/filter/paginate registered users (`admin`)
- `PATCH /api/admin/users/:id/status` — Activate or deactivate user account (`admin`)
- `GET /api/admin/jobs` — List/filter all job listings (`admin`)
- `PATCH /api/admin/jobs/:id/status` — Activate or pause any job listing (`admin`)
- `DELETE /api/admin/jobs/:id` — Permanently delete inappropriate/fraudulent listing (`admin`)

---

## Installation & Local Setup

### Prerequisites
- Node.js (v18+ recommended; verified on v24.16.0)
- MongoDB (local Community Server or MongoDB Atlas URI)

### 1. Clone & Configure Environment Variables
```bash
git clone <your-repo-url>
cd online_job_portal
```

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/hirebridge_job_portal
JWT_SECRET=replace_with_a_strong_random_secret_min_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
RESUME_STORAGE=local
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed Sample Data (10 Companies, 32 Jobs, Demo Accounts)
```bash
cd backend
npm run seed
```

### 4. Run Development Servers
Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials (Seeded)

| Role | Email | Password |
| --- | --- | --- |
| **Candidate** | `candidate@hirebridge.dev` | `Password@123` |
| **Recruiter** | `recruiter@hirebridge.dev` | `Password@123` |
| **Administrator** | `admin@hirebridge.dev` | `Password@123` |

*(The `/login` page also provides 1-click quick-fill buttons for all three demo accounts.)*

---

## Running Automated Tests

The backend includes a Jest + Supertest suite backed by `mongodb-memory-server`:
```bash
cd backend
npm test
```

Latest verified test run: **5 test suites passed, 12 tests passed** covering auth, RBAC, job CRUD & search/filtering, duplicate application prevention, status transitions, withdrawal permissions, PDF resume validation & access control, and admin moderation.

---

## Deployment Instructions

### 1. Database — MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and whitelist network access (`0.0.0.0/0` for Render/Railway dynamic IPs, or static outbound IPs if available).
3. Copy your `mongodb+srv://...` connection string for `MONGO_URI`.

### 2. Resume Cloud Storage — Cloudinary
1. Create a [Cloudinary](https://cloudinary.com/) account and copy your `Cloud Name`, `API Key`, and `API Secret`.
2. Set `RESUME_STORAGE=cloudinary` on the backend host so resumes upload as `authenticated` raw PDF files and are served via time-limited signed URLs only to authorized users.

### 3. Backend — Render or Railway
1. Connect your GitHub repository to [Render](https://render.com/) (a `render.yaml` blueprint is included at the repo root) or [Railway](https://railway.app/).
2. Set the root directory to `backend`, build command `npm install`, start command `npm start`.
3. Configure environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=<your-vercel-url>`, `RESUME_STORAGE=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

### 4. Frontend — Vercel
1. Import the repository into [Vercel](https://vercel.com/) with Root Directory set to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`). `frontend/vercel.json` handles React Router SPA rewrites.
3. Add environment variable: `VITE_API_URL=https://<your-render-backend>.onrender.com/api`.
4. Update `CLIENT_URL` on Render/Railway to match your final Vercel URL so CORS allows requests.

---

## Application Screenshots

### Landing Page
![Landing Page](docs/screenshots/landing.png)

### Job Listings & Filters
![Job Listings](docs/screenshots/jobs.png)

### Candidate Dashboard
![Candidate Dashboard](docs/screenshots/candidate_dashboard.png)

### Recruiter Applicant Management
![Recruiter Applicants](docs/screenshots/recruiter_applicants.png)

### Administrator Dashboard
![Admin Dashboard](docs/screenshots/admin_dashboard.png)

### Mobile Responsive View
![Mobile View](docs/screenshots/mobile_jobs.png)
