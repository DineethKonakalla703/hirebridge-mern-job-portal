# HireBridge — Interview Preparation Guide (MERN Stack)

This guide helps you confidently explain every architectural decision, security mechanism, database design choice, and workflow in **HireBridge** during technical interviews.

---

## 1. Project Overview (30-Second Elevator Pitch)

> "I built **HireBridge**, a full-stack Online Job Portal using the MERN stack (MongoDB, Express.js, React with Vite & Tailwind CSS, and Node.js). It supports three roles—Candidates, Recruiters, and Administrators—with JWT authentication, role-based access control, advanced job search and filtering, private PDF resume uploads, duplicate-application prevention at both the API and database levels, and full application lifecycle tracking. I also wrote automated API integration tests using Jest, Supertest, and an in-memory MongoDB server."

---

## 2. System Architecture

- **Frontend (SPA)**: React 18 + Vite renders 16 responsive pages. `AuthContext` manages user session state, Axios interceptors attach the `Authorization: Bearer <token>` header automatically, and `ProtectedRoute` guards pages by role.
- **Backend (MVC REST API)**: Express.js separates concerns cleanly:
  - `routes/` define URL endpoints and `express-validator` rules.
  - `middleware/` handle JWT verification (`protect`), role checks (`authorizeRoles`), Multer file parsing, and centralized error handling.
  - `controllers/` contain business logic wrapped in `asyncHandler`.
  - `models/` define Mongoose schemas, validation rules, and database indexes.
- **Database & Storage**: MongoDB stores relational references via `ObjectId` + `.populate()`. Resumes are uploaded via Multer (`memoryStorage`) and saved either to private local disk (`backend/uploads/resumes/`) or Cloudinary (`authenticated` raw resources), never exposed as public static files.

---

## 3. Complete Application Workflow (Input & Output)

1. **Registration / Login**:
   - *Input*: `{ name, email, password, role }`
   - *Processing*: Password hashed with `bcryptjs` (10 salt rounds), `CandidateProfile` created automatically for candidates, JWT signed with `{ id, role }`.
   - *Output*: `201 Created` / `200 OK` with `{ token, user }`.
2. **Job Discovery**:
   - *Input*: Query params (`search`, `location`, `jobType`, `experienceLevel`, `minSalary`, `sort`, `page`, `limit`).
   - *Processing*: Express builds a MongoDB filter object, resolves matching company IDs for company-name search, and executes `.find().populate('company').skip().limit()`.
   - *Output*: `{ jobs, pagination: { total, page, limit, totalPages } }`.
3. **Resume Upload & Application**:
   - *Input*: `multipart/form-data` PDF file -> `POST /api/candidates/resume`, then `POST /api/applications/:jobId` with `{ coverLetter }`.
   - *Processing*: Validates MIME + extension + `%PDF-` magic bytes + 5 MB limit; verifies job is active, resume exists, and no duplicate application exists.
   - *Output*: `Application` created with `resumeSnapshot` and `statusHistory`.
4. **Recruiter Review**:
   - *Input*: `PATCH /api/applications/:id/status` with `{ status, note }`.
   - *Processing*: Verifies recruiter owns the application's job, updates `status`, and appends to `statusHistory`.
   - *Output*: Updated application reflected in Candidate's "My Applications" page.

---

## 4. Why Each Technology Was Selected

- **MongoDB + Mongoose**: Flexible document structure fits nested arrays like `education`, `skills`, and `statusHistory` cleanly while Mongoose enforces schemas, types, and indexes.
- **Express.js + Node.js**: Lightweight, single-language (JavaScript) backend ideal for I/O-heavy JSON REST APIs and rapid MVP delivery.
- **React + Vite + Tailwind CSS**: Component reusability, instant HMR dev server, and utility-first responsive styling without bloated CSS files.
- **Context API + Axios**: Built-in React state management is simpler and easier to reason about than Redux for auth state; Axios interceptors centralize JWT headers and error parsing.
- **Multer + Cloudinary / Private Local Storage**: Multer `memoryStorage` lets us inspect PDF magic bytes in RAM before writing to disk or streaming to Cloudinary.
- **Jest + Supertest + `mongodb-memory-server`**: Tests real HTTP routes, middleware, and MongoDB unique indexes without polluting a production database.

---

## 5. Core Technical Workflows Explained Simply

### JWT Authentication Workflow
1. User logs in with email/password.
2. Backend fetches user (`.select('+password')`), verifies password with `bcrypt.compare()`, and checks `user.isActive`.
3. Server signs a JWT (`{ id, role }`) using `JWT_SECRET` and returns it.
4. Frontend stores the token and sends `Authorization: Bearer <token>` on every API call.
5. `protect` middleware verifies the signature, reloads the user from MongoDB, checks `isActive`, and attaches `req.user`.

### Role-Based Authorization (RBAC)
- `authorizeRoles('recruiter')` middleware reads `req.user.role`. If it doesn't match, it returns `403 Forbidden`.
- Beyond role checks, controllers enforce **resource ownership** (e.g., `job.recruiter.toString() === req.user._id.toString()`), so Recruiter A can never edit Recruiter B's jobs or read Recruiter B's applicants.

### Database Relationships
- **1-to-1**: `User` ↔ `CandidateProfile` (unique `user` ref); `User` ↔ `Company` (unique `recruiter` ref).
- **1-to-Many**: `Company` / `User` (recruiter) → `Job`; `Job` → `Application`.
- **Many-to-Many (Join Collection)**: `User` (candidate) ↔ `Job` through `Application` and `SavedJob`.

### REST API Lifecycle
`Request -> CORS & Helmet -> JSON/Multer Parser -> Route Validation (express-validator) -> protect (JWT) -> authorizeRoles (RBAC) -> Controller (asyncHandler) -> Mongoose Query -> JSON Response (or next(err) -> Centralized Error Handler)`.

### Resume Upload & Private Access Workflow
1. Multer accepts only `application/pdf` with `.pdf` extension and `<= 5 MB`.
2. `isPdfBuffer()` verifies the first 5 bytes equal `%PDF-` (blocks renamed `.exe`/`.txt` files).
3. Old resume is deleted from storage when replaced.
4. Resumes are **never** served via `express.static`. Instead, `GET /api/candidates/resume/:candidateId` checks:
   - Candidate requesting their own resume -> allowed.
   - Recruiter requesting a resume -> `Application.exists({ candidate: candidateId, recruiter: req.user._id })` must be true.
   - Admin -> allowed.
   - Everyone else -> `403 Forbidden`.
5. Frontend fetches the PDF via Axios with `responseType: 'blob'` (sending the JWT header) and opens a temporary `URL.createObjectURL` tab.

### Duplicate Application Prevention
- **Layer 1 (API Check)**: `Application.findOne({ job, candidate })` returns `409 Conflict` with a friendly message.
- **Layer 2 (Database Guarantee)**: `applicationSchema.index({ job: 1, candidate: 1 }, { unique: true })` guarantees that even two simultaneous double-click requests cannot create duplicate documents (`E11000` mapped to `409`).

---

## 6. Security Measures Implemented

1. Password hashing with `bcryptjs` (salt rounds: 10); `password` has `select: false`.
2. Public `/register` rejects `admin` role requests.
3. Deactivated accounts (`isActive: false`) are blocked at both login and every JWT-protected request.
4. Strict CORS allowlist (`CLIENT_URL`) and `helmet` HTTP security headers.
5. Input validation via `express-validator` + Mongoose schema validation.
6. Path-traversal protection (`path.basename` + `startsWith(LOCAL_RESUMES_DIR)`) on local resume retrieval.
7. Centralized error middleware prevents leaking internal stack traces in production.

---

## 7. Challenges & How They Were Solved

1. **Searching jobs by Company Name when `company` is an `ObjectId` reference**:
   - *Solution*: First query `Company.find({ name: regex }).select('_id')`, then include `{ company: { $in: matchingCompanyIds } }` inside the `Job` `$or` search filter.
2. **Preventing unauthorized resume downloads across React & Express**:
   - *Solution*: Removed public static file serving, created an authenticated streaming endpoint, and used Axios `responseType: 'blob'` in the frontend so the JWT `Authorization` header is sent securely without exposing tokens in browser URLs.
3. **Handling transient/local vs. production cloud storage cleanly**:
   - *Solution*: Built a storage abstraction (`utils/resumeStorage.js`) supporting both private local disk for offline/local evaluation and Cloudinary authenticated raw uploads for production deployment.

---

## 8. Top 50 Project-Related Interview Questions & Answers

### Architecture & MERN Basics
1. **Why did you choose the MERN stack for this job portal?**  
   JavaScript across frontend and backend reduces context switching, JSON flows natively from MongoDB to React, and Express + React provide a clean MVC/SPA separation.
2. **How is your backend structured?**  
   It follows MVC + middleware separation: `models/`, `controllers/`, `routes/`, `middleware/`, `config/`, and `utils/`.
3. **Why did you use Vite instead of Create React App?**  
   Vite uses native ES modules for near-instant dev startup and faster production builds via Rollup, and CRA is deprecated.
4. **How does the frontend communicate with the backend in development vs. production?**  
   In development, Vite proxies `/api` to Express (`localhost:5000`); in production, `VITE_API_URL` points Axios directly to the deployed Render/Railway API URL.
5. **Why did you keep the project monolithic (single Express API) instead of microservices?**  
   A modular monolith is far simpler to deploy, debug, and maintain for an MVP without network latency or distributed transaction overhead.

### Authentication & Security
6. **How does JWT authentication work in your app?**  
   On login, the server signs a token with `{ id, role }` and `JWT_SECRET`. The client sends it in `Authorization: Bearer <token>`, and `protect` middleware verifies it on protected routes.
7. **Why do you hash passwords with bcrypt instead of encrypting them?**  
   Hashing is one-way—even if the database leaks, plaintext passwords cannot be decrypted. Bcrypt also adds per-password salts and adaptive work factors to slow brute-force attacks.
8. **Why is `password` marked `select: false` in the `User` schema?**  
   So queries like `User.find()` never accidentally include password hashes in API responses unless `.select('+password')` is explicitly called during login.
9. **What is the difference between Authentication (401) and Authorization (403)?**  
   401 means the user isn't authenticated (missing/invalid JWT). 403 means the user is authenticated, but their role or ownership doesn't permit the action.
10. **How do you prevent someone from registering themselves as an Admin?**  
    Both `authRoutes.js` validation and `authController.js` explicitly restrict public registration to `['candidate', 'recruiter']` and return `400` otherwise.
11. **What happens if an Admin deactivates an already logged-in user?**  
    Because `protect` middleware queries the database on every request and checks `if (!user.isActive)`, the deactivated user is blocked immediately (`403`) even if their JWT hasn't expired yet.
12. **How do you handle CORS securely?**  
    Express `cors` middleware checks incoming `Origin` headers against the `CLIENT_URL` environment variable allowlist.
13. **What does `helmet` add to your Express app?**  
    It sets secure HTTP response headers (e.g., `X-Content-Type-Options`, `X-Frame-Options`, hiding `X-Powered-By`) to mitigate common web vulnerabilities.
14. **Where is the JWT stored on the frontend and what are the trade-offs?**  
    In `localStorage` for simple cross-domain SPA integration with Vercel/Render. In higher-security banking apps, `HttpOnly; Secure; SameSite` cookies would further protect against XSS token theft.
15. **How do you ensure secrets like `JWT_SECRET` are never leaked?**  
    `.env` files are listed in `.gitignore`, `.env.example` provides placeholders only, and `config/env.js` throws an error if `JWT_SECRET` is missing in production.

### MongoDB & Mongoose Modeling
16. **How did you model relationships across your 6 collections?**  
    Using Mongoose `ObjectId` references (`ref: 'User'`, `ref: 'Company'`, `ref: 'Job'`) and `.populate()` for joining related documents when needed.
17. **Why keep `CandidateProfile` separate from `User`?**  
    Recruiters and Admins don't need skills, education, or resume fields. Separating `CandidateProfile` keeps `User` lean for auth and avoids sparse documents.
18. **How do you prevent duplicate job applications?**  
    We check `Application.findOne({ job, candidate })` in the controller AND enforce a unique compound index `{ job: 1, candidate: 1 }` in MongoDB so race conditions still fail safely with `409 Conflict`.
19. **Why store `resumeSnapshot` inside `Application` instead of only referencing `CandidateProfile`?**  
    If a candidate updates their resume later, existing applications still reflect the exact resume metadata that was submitted at application time.
20. **Why did you store `recruiter` directly on `Application` in addition to `job`?**  
    Denormalizing `recruiter` onto `Application` lets us query `Application.find({ recruiter: req.user._id })` and verify resume access in one fast indexed query without extra joins.
21. **Which indexes did you add and why?**  
    Unique email index on `User`; text + filter indexes (`isActive`, `jobType`, `experienceLevel`, `location`) on `Job`; unique compound indexes on `Application` and `SavedJob`.
22. **How does Mongoose handle validation vs. `express-validator`?**  
    `express-validator` catches malformed HTTP inputs early at the route layer before hitting the database; Mongoose schema validation protects data integrity at the persistence layer.
23. **What happens to applications when a recruiter deletes a job?**  
    `deleteJob` cleans up related `Application` and `SavedJob` documents using `Promise.all` so no orphaned records remain.
24. **How did you compute applicant counts on Manage Jobs?**  
    Using a single MongoDB `$match` + `$group` aggregation pipeline across all the recruiter's job IDs instead of N+1 separate `countDocuments` queries.
25. **Why use `timestamps: true` on schemas?**  
    Mongoose automatically manages `createdAt` and `updatedAt` fields, powering sorting (`Newest First`) and audit displays.

### Backend API, Search, Pagination & Errors
26. **How does search work across both job title/skills and company name?**  
    We match companies with a case-insensitive regex first, collect their `_id`s, and combine `{ company: { $in: ids } }` with `title`, `skillsRequired`, and `description` inside `$or`.
27. **How is pagination implemented?**  
    Using query params `page` and `limit`, `skip((page - 1) * limit).limit(limit)`, and `countDocuments(query)` in parallel via `Promise.all` to return `total` and `totalPages`.
28. **What is `asyncHandler` and why use it?**  
    A wrapper around async route handlers that catches rejected promises and passes them to `next(err)`, eliminating repetitive `try/catch` blocks in every controller.
29. **How does your centralized error middleware work?**  
    A 4-argument Express middleware `(err, req, res, next)` that normalizes `AppError`, Mongoose `CastError`, `ValidationError`, duplicate key `11000`, `MulterError`, and JWT errors into consistent JSON responses.
30. **Why are routes like `/api/jobs/recruiter/my` placed before `/api/jobs/:id`?**  
    Express matches routes top-to-bottom. If `/:id` came first, `"recruiter"` would be treated as an `:id` parameter and trigger a Mongoose `CastError`.
31. **How do you prevent a recruiter from modifying another recruiter's job or applicant?**  
    Controllers verify `job.recruiter.toString() === req.user._id.toString()` (or `application.recruiter`) and return `403 Forbidden` on mismatch.
32. **When is a candidate allowed to withdraw an application?**  
    Only when `application.status` is `'Applied'` or `'Under Review'`, and only if `application.candidate` matches `req.user._id`.
33. **What HTTP status codes do you use across endpoints?**  
    `200` OK, `201` Created, `400` Validation/Bad Request, `401` Unauthenticated, `403` Forbidden, `404` Not Found, `409` Conflict (duplicate email/application), `500` Server Error.

### File Upload & Storage
34. **How do you validate uploaded resumes?**  
    Three checks: Multer verifies `mimetype === 'application/pdf'` and `.pdf` extension, enforces a 5 MB `fileSize` limit, and `isPdfBuffer()` verifies the `%PDF-` magic header bytes.
35. **Why use Multer `memoryStorage` instead of writing straight to disk?**  
    It lets us inspect file bytes before persisting, works identically for both local storage and Cloudinary stream uploads, and works cleanly on ephemeral cloud hosts.
36. **How do you restrict resume downloads from unauthorized users?**  
    Resumes aren't served via `express.static`. `GET /api/candidates/resume/:candidateId` enforces JWT auth and checks ownership (candidate) or an existing application to that recruiter's job.
37. **How does Cloudinary private storage work in your project?**  
    Files upload with `resource_type: 'raw'` and `type: 'authenticated'`, and downloads generate short-lived signed URLs (`expires_at` = 5 minutes).
38. **How do you prevent path traversal when serving local resumes?**  
    By sanitizing filenames with `path.basename()` and verifying the resolved path starts with `LOCAL_RESUMES_DIR`.

### Frontend (React, Router, Axios, UX)
39. **How does `ProtectedRoute` work in React Router?**  
    It reads `isAuthenticated`, `user.role`, and `loading` from `useAuth()`. Unauthenticated users redirect to `/login`; wrong roles redirect to their own dashboard.
40. **Why use a `useDebounce` hook on the job search inputs?**  
    Debouncing (350 ms) avoids firing an API request on every single keystroke while the user types, reducing server load and UI flicker.
41. **How do you keep filter state when refreshing or sharing the `/jobs` URL?**  
    Filters sync bidirectionally with URL query parameters using React Router's `useSearchParams()`.
42. **How do you preview/download a protected PDF resume from React without putting the JWT in the URL?**  
    `candidateService.openResumeBlob` requests the endpoint via Axios with `responseType: 'blob'`, which sends the `Authorization` header, creates an in-memory Blob URL, and opens it in a new tab.
43. **How do you handle API errors and loading states in the UI?**  
    Every async page uses a `loading` state with `<LoadingSpinner />`, empty states with `<EmptyState />`, and extracts backend error messages with `getApiErrorMessage()` shown via `react-hot-toast`.
44. **How did you reuse `CreateJobPage` for both creating and editing jobs?**  
    By checking `useParams().id`: if present, it fetches the existing job, pre-fills form state, and calls `updateJob`; otherwise it calls `createJob`.
45. **How did you make the navigation responsive on mobile?**  
    Desktop shows horizontal links (`hidden md:flex`), while smaller viewports show a hamburger toggle that opens a vertical mobile menu drawer.

### Testing, Deployment & Improvements
46. **How did you test the backend API?**  
    With Jest, Supertest, and `mongodb-memory-server` across 5 test suites (12 integration tests) covering auth, RBAC, job search/CRUD, applications, duplicates, resume security, and admin moderation.
47. **Why use `mongodb-memory-server` in tests?**  
    It spins up a fresh, isolated MongoDB instance in memory per test suite so tests are deterministic, repeatable, and never touch development or production data.
48. **How is the project prepared for Vercel + Render + Atlas deployment?**  
    `frontend/vercel.json` handles SPA routing rewrites, `render.yaml` defines the backend service, `.env.example` documents all variables, and CORS reads `CLIENT_URL`.
49. **What are the current limitations of this MVP?**  
    No email verification/password-reset emails (SMTP), no real-time WebSocket chat notifications, and local disk resume storage shouldn't be used on ephemeral cloud hosts (use Cloudinary mode in production).
50. **What features would you add next if given another week?**  
    Email notifications on status changes (Nodemailer/Resend), refresh token rotation, rate limiting (`express-rate-limit`), and unit tests for React components with Vitest + React Testing Library.
