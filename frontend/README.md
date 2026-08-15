# ReachInbox — Full-Stack Email Job Scheduler

A production-oriented full-stack email scheduling system built as part of the **ReachInbox Software Development Intern Assignment**.

The application allows authenticated users to upload email leads, compose email campaigns, schedule emails for future delivery, and monitor scheduled and sent emails through a dashboard.

The backend uses **TypeScript, Express.js, BullMQ, Redis, PostgreSQL, Prisma, and Ethereal SMTP**, while the frontend uses **React, TypeScript, and Tailwind CSS**.

---

## 📋 Table of Contents

* [Overview](#-overview)
* [Features](#-features)
* [Tech Stack](#-tech-stack)
* [System Architecture](#-system-architecture)
* [How Scheduling Works](#-how-scheduling-works)
* [Persistence and Restart Safety](#-persistence-and-restart-safety)
* [Rate Limiting and Concurrency](#-rate-limiting-and-concurrency)
* [Project Structure](#-project-structure)
* [Prerequisites](#-prerequisites)
* [Environment Variables](#-environment-variables)
* [Installation](#-installation)
* [Database Setup](#-database-setup)
* [Redis Setup](#-redis-setup)
* [Ethereal Email Setup](#-ethereal-email-setup)
* [Google OAuth Setup](#-google-oauth-setup)
* [Running the Application](#-running-the-application)
* [API Overview](#-api-overview)
* [Frontend Dashboard](#-frontend-dashboard)
* [Email Composition](#-email-composition)
* [CSV Lead Processing](#-csv-lead-processing)
* [Email Scheduling Flow](#-email-scheduling-flow)
* [Handling 1000+ Emails](#-handling-1000-emails)
* [Idempotency](#-idempotency)
* [Error Handling and Retries](#-error-handling-and-retries)
* [Testing](#-testing)
* [Security](#-security)
* [Assignment Requirement Mapping](#-assignment-requirement-mapping)
* [Demo Video](#-demo-video)
* [Assumptions and Trade-offs](#-assumptions-and-trade-offs)
* [Future Improvements](#-future-improvements)
* [Submission Checklist](#-submission-checklist)
* [Author](#-author)

---

# 🚀 Overview

ReachInbox is a cold-email outreach platform designed to help businesses find, enrich, and engage high-intent leads.

This project implements a smaller version of the email scheduling infrastructure behind such a system.

The application provides:

* Google OAuth authentication
* Email composition
* CSV/text lead upload
* Email address extraction
* Scheduled email delivery
* Persistent BullMQ delayed jobs
* Redis-backed queue processing
* PostgreSQL persistence
* Prisma ORM
* Ethereal SMTP delivery
* Configurable worker concurrency
* Configurable email send delay
* Configurable hourly rate limiting
* Idempotent email processing
* Scheduled email dashboard
* Sent/failed email dashboard
* Restart-safe background processing

The system **does not use cron jobs**.

All scheduled email processing is handled using **BullMQ delayed jobs backed by Redis**.

---

# ✨ Features

## 🔐 Authentication

* Google OAuth login
* JWT-based authentication
* Protected dashboard
* User name display
* User email display
* User avatar display
* Logout functionality

## 📧 Email Composer

Users can:

* Enter email subject
* Enter email body
* Upload CSV/text lead files
* Extract email addresses automatically
* View the number of detected recipients
* Configure start time
* Configure delay between emails
* Configure hourly email limit
* Schedule emails

## ⏰ Email Scheduler

* BullMQ delayed jobs
* Redis-backed scheduling
* No cron jobs
* Future email scheduling
* Persistent queue
* Restart-safe processing
* Multiple recipients
* Configurable worker concurrency

## 🛡️ Rate Limiting

The scheduler supports:

* Configurable minimum delay between sends
* Configurable emails-per-hour limit
* Redis-backed queue processing
* Delayed processing when the hourly limit is reached
* Safe processing with multiple workers

## 📊 Dashboard

### Scheduled Emails

Displays:

* Recipient email
* Subject
* Scheduled time
* Status

### Sent Emails

Displays:

* Recipient email
* Subject
* Sent time
* Status
* Success/failure state

## 🎨 User Experience

* Figma-inspired interface
* Responsive layout
* Reusable components
* Loading states
* Empty states
* Error handling
* User feedback

---

# 🛠️ Tech Stack

## Backend

| Technology     | Purpose                   |
| -------------- | ------------------------- |
| Node.js        | Runtime                   |
| TypeScript     | Programming language      |
| Express.js     | REST API                  |
| BullMQ         | Background job scheduling |
| Redis          | Queue and shared state    |
| PostgreSQL     | Relational database       |
| Prisma         | ORM                       |
| Nodemailer     | SMTP client               |
| Ethereal Email | Fake SMTP provider        |
| JWT            | Authentication            |

## Frontend

| Technology   | Purpose                            |
| ------------ | ---------------------------------- |
| React        | Frontend framework                 |
| TypeScript   | Type safety                        |
| Tailwind CSS | Styling                            |
| Vite         | Frontend development/build tooling |

## Infrastructure

| Technology | Purpose                  |
| ---------- | ------------------------ |
| Docker     | Local infrastructure     |
| PostgreSQL | Persistent database      |
| Redis      | Persistent queue backend |
| Git/GitHub | Version control          |

---

# 🏗️ System Architecture

```text
                         ┌─────────────────────┐
                         │       Browser       │
                         │   React + Vite UI   │
                         └──────────┬──────────┘
                                    │
                                    │ HTTP / REST
                                    ▼
                         ┌─────────────────────┐
                         │   Express Backend   │
                         │      TypeScript     │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┼────────────────┐
                    │               │                │
                    ▼               ▼                ▼
             ┌────────────┐  ┌────────────┐  ┌──────────────┐
             │ PostgreSQL │  │   Redis    │  │ Google OAuth │
             │ + Prisma   │  │ + BullMQ   │  │              │
             └────────────┘  └─────┬──────┘  └──────────────┘
                                   │
                                   ▼
                           ┌────────────────┐
                           │  Delayed Jobs  │
                           │    BullMQ      │
                           └───────┬────────┘
                                   │
                                   ▼
                           ┌────────────────┐
                           │ BullMQ Worker  │
                           │  Concurrency   │
                           └───────┬────────┘
                                   │
                         ┌─────────┴─────────┐
                         │                   │
                         ▼                   ▼
                  Rate Limiting        Send Delay
                         │                   │
                         └─────────┬─────────┘
                                   ▼
                           ┌────────────────┐
                           │ Ethereal SMTP  │
                           └───────┬────────┘
                                   │
                                   ▼
                              Test Email
```

---

# 🔄 How Scheduling Works

The system uses **BullMQ delayed jobs** instead of cron.

When a user schedules an email:

```text
User
 │
 ▼
Compose Email
 │
 ▼
Upload Leads
 │
 ▼
Schedule API
 │
 ├──────────────► PostgreSQL
 │                  Store email record
 │
 ▼
BullMQ Queue
 │
 ▼
Delayed Job
 │
 │ waits until scheduled time
 ▼
BullMQ Worker
 │
 ├── Check email state
 ├── Apply rate limit
 ├── Apply send delay
 ├── Send through Ethereal SMTP
 └── Update PostgreSQL
             │
             ▼
        sent / failed
```

This architecture keeps email processing asynchronous and prevents the API request from waiting for email delivery.

---

# 🔄 Persistence and Restart Safety

Persistence is a core requirement of this assignment.

The application uses:

### PostgreSQL

PostgreSQL stores persistent application state, including:

* Users
* Email records
* Recipients
* Subject
* Body
* Scheduled timestamps
* Email status
* Sent timestamps
* Job identifiers
* Error information

### Redis

Redis stores the BullMQ queue and delayed jobs.

Therefore, restarting the Node.js API or worker does not require recreating all scheduled jobs.

Example:

```text
10:00 AM
   │
   ▼
Schedule email for 2:00 PM
   │
   ├── PostgreSQL stores email
   │
   └── BullMQ stores delayed job in Redis
                │
                ▼
          Backend restarted
                │
                ▼
          Worker reconnects
                │
                ▼
          BullMQ restores job
                │
                ▼
              2:00 PM
                │
                ▼
            Send email
```

No cron job or manual rescheduling is required.

---

# ⚡ Rate Limiting and Concurrency

## Worker Concurrency

Worker concurrency is configurable through:

```env
WORKER_CONCURRENCY=5
```

This allows multiple jobs to be processed concurrently.

Concurrency determines how many jobs can be actively processed by a worker.

---

## Minimum Send Delay

The default minimum delay between email sends is configured using:

```env
DEFAULT_SEND_DELAY_MS=2000
```

Therefore:

```text
2000 milliseconds = 2 seconds
```

The delay is configurable through the environment rather than being hardcoded.

---

## Hourly Email Limit

The maximum number of emails allowed per hour is configured using:

```env
MAX_EMAILS_PER_HOUR=200
```

The limit is configurable and can be changed without modifying the application code.

---

# 🧮 Rate Limit Behavior

For example:

```text
MAX_EMAILS_PER_HOUR = 200
```

If 1000 emails become eligible for sending around the same time, the system does not attempt to send all 1000 immediately.

Instead, processing is constrained by the configured hourly limit.

Conceptually:

```text
Hour 1
├── Email 1
├── Email 2
├── ...
└── Email 200

Hour 2
├── Email 201
├── Email 202
├── ...
└── Email 400

Hour 3
├── Email 401
├── ...
```

Jobs that cannot be processed within the current rate-limit window are delayed rather than permanently dropped.

---

# 📁 Project Structure

```text
reachinbox-assignment/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts
│   │   │   └── redis.ts
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   └── email.controller.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   └── email.routes.ts
│   │   │
│   │   ├── services/
│   │   │   ├── email.service.ts
│   │   │   ├── scheduler.service.ts
│   │   │   └── rateLimiter.service.ts
│   │   │
│   │   ├── queue/
│   │   │   ├── email.queue.ts
│   │   │   └── email.worker.ts
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   └── error.middleware.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── idempotency.ts
│   │   │   └── emailParser.ts
│   │   │
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── prisma/
│   │   └── schema.prisma
│   │
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx
│   │   │   ├── EmailTable.tsx
│   │   │   ├── ComposeModal.tsx
│   │   │   ├── FileUpload.tsx
│   │   │   └── Loading.tsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   └── Dashboard.tsx
│   │   │
│   │   ├── services/
│   │   │   └── api.ts
│   │   │
│   │   ├── types/
│   │   │   └── email.ts
│   │   │
│   │   └── App.tsx
│   │
│   ├── package.json
│   └── .env
│
├── docker-compose.yml
├── README.md
└── .gitignore
```

> The exact file structure can vary depending on the implementation. The important architectural separation is between API handling, business logic, queue processing, persistence, and frontend components.

---

# 📋 Prerequisites

Install:

* Node.js 18+
* npm
* Git
* Docker Desktop
* PostgreSQL
* Redis

Verify Node.js:

```bash
node --version
```

Verify npm:

```bash
npm --version
```

Verify Docker:

```bash
docker --version
```

---

# ⚙️ Environment Variables

Create a `.env` file inside the backend directory.

Use the following structure:

```env
PORT=5000

DATABASE_URL="postgresql://postgres:postgres@localhost:5432/reachinbox?schema=public"

REDIS_HOST=localhost
REDIS_PORT=6379

WORKER_CONCURRENCY=5
DEFAULT_SEND_DELAY_MS=2000
MAX_EMAILS_PER_HOUR=200

SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<YOUR_ETHEREAL_EMAIL>
SMTP_PASSWORD=<YOUR_ETHEREAL_PASSWORD>

GOOGLE_CLIENT_ID=<YOUR_GOOGLE_CLIENT_ID>
GOOGLE_CLIENT_SECRET=<YOUR_GOOGLE_CLIENT_SECRET>
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

JWT_SECRET=<YOUR_JWT_SECRET>

FRONTEND_URL=http://localhost:5176
```

### Local Configuration

| Variable        | Value                                            |
| --------------- | ------------------------------------------------ |
| Backend port    | `5000`                                           |
| Frontend port   | `5176`                                           |
| PostgreSQL      | `localhost:5432`                                 |
| Redis           | `localhost:6379`                                 |
| Google callback | `http://localhost:5000/api/auth/google/callback` |

### Security

Never commit the actual `.env` file.

Add:

```text
.env
.env.local
```

to `.gitignore`.

Only commit an `.env.example` containing placeholder values.

---

# 🐘 Database Setup

The project uses PostgreSQL with Prisma.

Create the PostgreSQL database:

```bash
createdb reachinbox
```

Or use Docker.

Example:

```bash
docker run --name reachinbox-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=reachinbox \
  -p 5432:5432 \
  -d postgres
```

Configure:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/reachinbox?schema=public"
```

Install dependencies:

```bash
cd backend
npm install
```

Generate Prisma Client:

```bash
npx prisma generate
```

Run migrations:

```bash
npx prisma migrate dev
```

To inspect the database:

```bash
npx prisma studio
```

---

# 🔴 Redis Setup

Redis can be run locally or through Docker.

Using Docker:

```bash
docker run --name reachinbox-redis \
  -p 6379:6379 \
  -d redis
```

Verify:

```bash
docker ps
```

The application uses:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

Redis is used by BullMQ for persistent queue state and delayed jobs.

---

# 📨 Ethereal Email Setup

The assignment requires a fake SMTP provider.

Ethereal Email is used to simulate email delivery.

Configure:

```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<YOUR_ETHEREAL_EMAIL>
SMTP_PASSWORD=<YOUR_ETHEREAL_PASSWORD>
```

The application connects to Ethereal through SMTP.

Ethereal allows email previews to be inspected without delivering real emails to external recipients.

---

# 🔑 Google OAuth Setup

Google OAuth is required for user authentication.

Create OAuth credentials in Google Cloud Console.

For local development, configure:

### Authorized JavaScript origins

```text
http://localhost:5176
```

### Authorized redirect URI

```text
http://localhost:5000/api/auth/google/callback
```

The backend uses:

```env
GOOGLE_CLIENT_ID=<YOUR_GOOGLE_CLIENT_ID>
GOOGLE_CLIENT_SECRET=<YOUR_GOOGLE_CLIENT_SECRET>
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
```

The frontend URL is:

```env
FRONTEND_URL=http://localhost:5176
```

### Authentication Flow

```text
Login Page
    │
    ▼
Continue with Google
    │
    ▼
Google OAuth
    │
    ▼
Google Callback
    │
    ▼
Find/Create User
    │
    ▼
Generate JWT
    │
    ▼
Redirect to Dashboard
```

---

# ▶️ Running the Application

## 1. Start PostgreSQL

If using Docker:

```bash
docker start reachinbox-postgres
```

---

## 2. Start Redis

```bash
docker start reachinbox-redis
```

---

## 3. Start Backend

```bash
cd backend
npm install
npm run dev
```

Backend:

```text
http://localhost:5000
```

---

## 4. Start BullMQ Worker

If the worker has a separate script:

```bash
npm run worker
```

The worker connects to Redis and processes scheduled email jobs.

If the worker is started by the backend process, this additional command is not required.

---

## 5. Start Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5176
```

---

# 🔌 API Overview

The backend exposes REST APIs for authentication and email scheduling.

## Authentication

### Google Login

```http
GET /api/auth/google
```

Redirects the user to Google OAuth.

---

### Current User

```http
GET /api/auth/me
```

Returns the currently authenticated user.

Example:

```json
{
  "id": "user-id",
  "name": "John Doe",
  "email": "john@example.com",
  "avatar": "https://..."
}
```

---

### Logout

```http
POST /api/auth/logout
```

Logs out the authenticated user.

---

# 📧 Email APIs

## Schedule Emails

```http
POST /api/emails/schedule
```

Example:

```json
{
  "subject": "Welcome to ReachInbox",
  "body": "Hello, this is a test email.",
  "recipients": [
    "user1@example.com",
    "user2@example.com"
  ],
  "startTime": "2026-08-16T10:00:00.000Z",
  "delayBetweenEmails": 2000,
  "hourlyLimit": 200
}
```

The backend:

1. Validates the request
2. Stores email records in PostgreSQL
3. Creates BullMQ delayed jobs
4. Returns scheduling information

---

## Scheduled Emails

```http
GET /api/emails/scheduled
```

Returns emails that are scheduled or waiting to be processed.

Example:

```json
[
  {
    "id": "email-id",
    "recipient": "user@example.com",
    "subject": "Welcome",
    "scheduledAt": "2026-08-16T10:00:00.000Z",
    "status": "scheduled"
  }
]
```

---

## Sent Emails

```http
GET /api/emails/sent
```

Returns processed emails.

Example:

```json
[
  {
    "id": "email-id",
    "recipient": "user@example.com",
    "subject": "Welcome",
    "sentAt": "2026-08-16T10:02:00.000Z",
    "status": "sent"
  }
]
```

---

# 🎨 Frontend Dashboard

After successful Google authentication, the user is redirected to the dashboard.

The dashboard contains:

* User information
* Avatar
* Logout
* Scheduled Emails
* Sent Emails
* Compose New Email

Conceptually:

```text
┌───────────────────────────────────────────────────────────────┐
│ ReachInbox                           User       Logout        │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│ Scheduled Emails        Sent Emails                           │
│                                                               │
│                              + Compose New Email              │
│                                                               │
│ ┌────────────┬───────────┬──────────────────┬──────────────┐ │
│ │ Email      │ Subject   │ Scheduled Time   │ Status       │ │
│ ├────────────┼───────────┼──────────────────┼──────────────┤ │
│ │ ...        │ ...       │ ...              │ Scheduled    │ │
│ └────────────┴───────────┴──────────────────┴──────────────┘ │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

---

# ✍️ Email Composition

The compose interface allows users to enter:

### Subject

```text
Your personalized email
```

### Body

```text
Hello,

We would like to introduce our product...
```

### Lead File

Users can upload a CSV or text file containing email addresses.

### Scheduling Configuration

Users can configure:

```text
Start Time
Delay Between Emails
Hourly Limit
```

Example:

```text
Start Time:          10:00 AM
Delay:               2 seconds
Hourly Limit:        200
```

Clicking **Schedule** sends the information to the backend.

---

# 📂 CSV Lead Processing

The frontend processes the uploaded file and extracts email addresses.

Flow:

```text
Upload CSV
    │
    ▼
Read File
    │
    ▼
Extract Email Addresses
    │
    ▼
Validate Addresses
    │
    ▼
Remove Duplicates
    │
    ▼
Display Recipient Count
    │
    ▼
Schedule Campaign
```

Example:

```text
Input:

john@example.com
invalid-email
jane@example.com
john@example.com
```

After processing:

```text
john@example.com
jane@example.com

2 valid email addresses detected
```

---

# 📬 Email Scheduling Flow

Example configuration:

```text
500 recipients
Start Time = 10:00 AM
Delay = 2 seconds
Hourly Limit = 200
```

The backend stores the email records and schedules the corresponding BullMQ jobs.

Conceptually:

```text
Campaign
   │
   ▼
500 Email Records
   │
   ▼
BullMQ Delayed Jobs
   │
   ▼
Worker
   │
   ├── Concurrency
   ├── Rate Limit
   ├── Send Delay
   └── Idempotency
   │
   ▼
Ethereal SMTP
   │
   ▼
PostgreSQL
   │
   ├── sent
   └── failed
```

---

# 🔥 Handling 1000+ Emails

The architecture is designed to handle large batches without blocking the HTTP request.

For example:

```text
1000 Emails
     │
     ▼
BullMQ
     │
     ├── Worker 1
     ├── Worker 2
     ├── Worker 3
     ├── Worker 4
     └── Worker 5
```

With:

```env
WORKER_CONCURRENCY=5
```

multiple jobs can be processed concurrently.

However, concurrency does not bypass the hourly rate limit.

For:

```env
MAX_EMAILS_PER_HOUR=200
```

the system limits the number of emails that can be sent during the configured hourly window.

This separates three important concepts:

```text
Concurrency
    ↓
How many jobs can execute concurrently

Send Delay
    ↓
Minimum delay between email sends

Rate Limit
    ↓
Maximum emails allowed per hour
```

---

# 🔒 Idempotency

Duplicate email sending must be avoided.

Each scheduled email has a unique identifier and a persistent status.

Typical lifecycle:

```text
scheduled
    │
    ▼
processing
    │
    ├── success ──► sent
    │
    └── failure ──► failed / retry
```

Before sending an email, the worker verifies that it has not already been successfully sent.

If the email is already marked as `sent`, the worker skips the send operation.

This protects against duplicate delivery during:

* Worker restarts
* Job retries
* Server restarts
* Concurrent processing

---

# ♻️ Error Handling and Retries

If SMTP delivery fails, the worker handles the error and can retry the BullMQ job according to the configured retry behavior.

Conceptually:

```text
Job
 │
 ▼
Send Email
 │
 ├── Success
 │      │
 │      ▼
 │    sent
 │
 └── Failure
        │
        ▼
      Retry
        │
        ├── Success → sent
        │
        └── Repeated failure → failed
```

Failed emails remain persisted so they can be displayed in the dashboard.

---

# 🚫 No Cron Jobs

The project intentionally does not use:

* `cron`
* `node-cron`
* `crontab`
* `agenda`
* `setInterval` as a scheduler

Scheduling is implemented using:

```text
BullMQ
   +
Redis
   +
Delayed Jobs
```

This satisfies the assignment's requirement for persistent scheduling without cron.

---

# 📈 Scalability

The architecture can be extended to multiple backend and worker instances.

```text
                 Load Balancer
                      │
          ┌───────────┼───────────┐
          ▼           ▼           ▼
      Backend 1   Backend 2   Backend 3
          │           │           │
          └───────────┼───────────┘
                      │
                ┌─────┴─────┐
                ▼           ▼
             Redis      PostgreSQL
                │
                ▼
             BullMQ
                │
        ┌───────┼───────┐
        ▼       ▼       ▼
     Worker 1 Worker 2 Worker 3
```

Redis provides shared queue state, while PostgreSQL provides persistent application state.

---

# 🧪 Testing

## Test 1 — Google Login

1. Open `http://localhost:5176`
2. Click Google Login
3. Authenticate with Google
4. Verify redirect to dashboard
5. Verify name, email, and avatar

---

## Test 2 — Schedule One Email

1. Login
2. Open Compose New Email
3. Enter subject
4. Enter body
5. Upload one email address
6. Select a future start time
7. Click Schedule
8. Verify the email appears under Scheduled Emails

---

## Test 3 — Multiple Emails

1. Upload a CSV containing multiple email addresses
2. Verify detected email count
3. Configure delay and hourly limit
4. Schedule the emails
5. Verify scheduled records
6. Wait for processing
7. Verify sent records

---

## Test 4 — Restart Persistence

1. Schedule an email for a future time
2. Stop the backend
3. Keep Redis and PostgreSQL running
4. Start the backend again
5. Verify the BullMQ worker reconnects
6. Verify the scheduled job is still present
7. Verify the email is eventually processed

Expected result:

```text
Server restart
     ↓
Redis retains BullMQ job
     ↓
Worker reconnects
     ↓
Job continues
     ↓
Email sent
```

---

## Test 5 — Rate Limiting

Temporarily configure:

```env
MAX_EMAILS_PER_HOUR=5
```

Schedule more than five emails.

Verify that:

* The first available emails are processed
* Remaining emails are not dropped
* Remaining jobs are delayed/rescheduled
* Processing continues in the next available window

---

## Test 6 — Send Delay

Configure:

```env
DEFAULT_SEND_DELAY_MS=2000
```

Schedule multiple emails and verify that the configured delay is respected.

---

## Test 7 — Idempotency

Attempt to process an email that has already been marked as sent.

Expected result:

```text
Already sent
     ↓
Skip
     ↓
No duplicate email
```

---

# 🔐 Security

Never commit secrets to GitHub.

The following must remain private:

* PostgreSQL passwords
* Ethereal SMTP credentials
* Google OAuth client secret
* JWT secret

The actual `.env` file should be included in `.gitignore`.

Example:

```gitignore
node_modules/
.env
.env.local
dist/
.next/
coverage/
```

Create an `.env.example` with placeholders:

```env
PORT=5000

DATABASE_URL="postgresql://postgres:postgres@localhost:5432/reachinbox?schema=public"

REDIS_HOST=localhost
REDIS_PORT=6379

WORKER_CONCURRENCY=5
DEFAULT_SEND_DELAY_MS=2000
MAX_EMAILS_PER_HOUR=200

SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<YOUR_ETHEREAL_EMAIL>
SMTP_PASSWORD=<YOUR_ETHEREAL_PASSWORD>

GOOGLE_CLIENT_ID=<YOUR_GOOGLE_CLIENT_ID>
GOOGLE_CLIENT_SECRET=<YOUR_GOOGLE_CLIENT_SECRET>
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

JWT_SECRET=<YOUR_JWT_SECRET>

FRONTEND_URL=http://localhost:5176
```

---

# 📊 Assignment Requirement Mapping

## Backend

| Requirement               | Status |
| ------------------------- | ------ |
| TypeScript                | ✅      |
| Express.js                | ✅      |
| BullMQ                    | ✅      |
| Redis                     | ✅      |
| PostgreSQL                | ✅      |
| Prisma                    | ✅      |
| Ethereal SMTP             | ✅      |
| Delayed jobs              | ✅      |
| No cron                   | ✅      |
| Persistent scheduling     | ✅      |
| Restart safety            | ✅      |
| Worker concurrency        | ✅      |
| Configurable send delay   | ✅      |
| Configurable hourly limit | ✅      |
| Multiple workers          | ✅      |
| Idempotency               | ✅      |
| Error handling            | ✅      |
| Retry handling            | ✅      |

---

## Frontend

| Requirement         | Status |
| ------------------- | ------ |
| React               | ✅      |
| TypeScript          | ✅      |
| Tailwind CSS        | ✅      |
| Google OAuth        | ✅      |
| Dashboard           | ✅      |
| User information    | ✅      |
| Logout              | ✅      |
| Compose Email       | ✅      |
| CSV upload          | ✅      |
| Email extraction    | ✅      |
| Start time          | ✅      |
| Send delay          | ✅      |
| Hourly limit        | ✅      |
| Scheduled emails    | ✅      |
| Sent emails         | ✅      |
| Loading states      | ✅      |
| Empty states        | ✅      |
| Error handling      | ✅      |
| Reusable components | ✅      |

---

# 🎥 Demo Video

The assignment requires a short demo video of **maximum 5 minutes**.

Recommended flow:

### 1. Login

Show:

```text
Google Login
     ↓
Dashboard
```

### 2. Compose

Show:

* Subject
* Body
* CSV upload
* Detected email count
* Start time
* Delay
* Hourly limit

### 3. Schedule

Click:

```text
Schedule
```

Show the records under:

```text
Scheduled Emails
```

### 4. Processing

Show the worker processing the scheduled jobs.

Then show:

```text
Sent Emails
```

### 5. Restart Scenario

Schedule an email for a future time.

Then:

```text
Stop Backend
     ↓
Start Backend
     ↓
Worker reconnects
     ↓
Existing BullMQ job remains
     ↓
Email is processed
```

### 6. Optional Rate Limit Demonstration

Temporarily configure:

```env
MAX_EMAILS_PER_HOUR=5
```

Schedule more than five emails and demonstrate that the remaining jobs are delayed instead of being dropped.

---

# 📸 Screenshots

Add application screenshots before final submission.

Recommended structure:

```text
screenshots/
├── login.png
├── dashboard.png
├── compose-email.png
├── scheduled-emails.png
├── sent-emails.png
└── restart-persistence.png
```

Then add them to this README:

```markdown
## Login

![Login](./screenshots/login.png)

## Dashboard

![Dashboard](./screenshots/dashboard.png)

## Compose Email

![Compose Email](./screenshots/compose-email.png)

## Scheduled Emails

![Scheduled Emails](./screenshots/scheduled-emails.png)

## Sent Emails

![Sent Emails](./screenshots/sent-emails.png)
```

---

# ⚖️ Assumptions and Trade-offs

## Ethereal SMTP

Ethereal is used because the assignment requires fake SMTP delivery.

It is suitable for demonstrating:

* SMTP connectivity
* Email sending
* Email content
* Delivery flow
* Failure handling

It is not intended to be a production email provider.

---

## PostgreSQL

PostgreSQL is used as the persistent source of truth for application data.

Redis is responsible for BullMQ queue state and delayed jobs.

---

## Redis

Redis provides the infrastructure required by BullMQ.

It also provides shared state that can be used when multiple workers process jobs concurrently.

---

## Concurrency vs Rate Limiting

Concurrency controls how many jobs can execute concurrently.

The hourly rate limit controls the maximum number of emails that can be sent.

Therefore increasing concurrency does not bypass the configured hourly email limit.

---

## Email Ordering

Jobs are scheduled based on their intended execution time.

When rate limits are reached, jobs are delayed into later available windows while preserving ordering as much as practical.

Strict global ordering can reduce throughput, so the system balances ordering and scalability.

---

# 🔮 Future Improvements

Potential improvements for a production version include:

* Per-sender rate limiting
* Per-tenant rate limiting
* Campaign pause/resume
* Campaign cancellation
* Email templates
* Personalized variables
* Bounce handling
* Open tracking
* Click tracking
* Webhook processing
* Dead-letter queues
* Redis Cluster
* PostgreSQL read replicas
* Worker autoscaling
* Structured logging
* Metrics and monitoring
* Distributed tracing
* Admin dashboard
* Advanced analytics
* Provider failover
* Email validation
* Multi-tenant isolation

---

# 🧠 Key Design Decisions

## Why BullMQ?

BullMQ provides:

* Delayed jobs
* Persistent queue state
* Worker concurrency
* Retry mechanisms
* Job state management
* Redis-backed processing

This makes it suitable for scheduled background email delivery.

## Why Redis?

Redis provides the backing store required by BullMQ and allows queue state to survive application restarts.

## Why PostgreSQL?

PostgreSQL provides reliable relational persistence for users, emails, scheduling information, statuses, and other application data.

## Why Prisma?

Prisma provides a strongly typed database access layer for PostgreSQL and simplifies schema management and migrations.

## Why Ethereal?

Ethereal provides a safe fake SMTP environment for testing email delivery without sending real emails.

## Why Separate API and Worker Processing?

The API should respond quickly after creating the schedule.

Actual email delivery happens asynchronously in the BullMQ worker.

This prevents SMTP operations from blocking API requests.

---

# 🚫 Important Constraint: No Cron

This project does not use cron-based scheduling.

The following approaches are intentionally avoided:

```text
❌ cron
❌ node-cron
❌ crontab
❌ Agenda
❌ setInterval-based scheduler
```

Instead, scheduling is implemented using:

```text
API
 ↓
PostgreSQL
 ↓
BullMQ
 ↓
Redis
 ↓
Delayed Job
 ↓
Worker
 ↓
Ethereal SMTP
```

---

# 🚀 Production Architecture Summary

```text
                         ┌───────────────────┐
                         │      Browser      │
                         │ React + Vite      │
                         └─────────┬─────────┘
                                   │
                                   ▼
                         ┌───────────────────┐
                         │   Express API     │
                         │    TypeScript     │
                         └───────┬─────┬─────┘
                                 │     │
                       ┌─────────┘     └─────────┐
                       ▼                         ▼
                ┌──────────────┐          ┌──────────────┐
                │ PostgreSQL   │          │    Redis     │
                │ + Prisma     │          │   + BullMQ   │
                └──────────────┘          └──────┬───────┘
                                                 │
                                                 ▼
                                         ┌───────────────┐
                                         │ BullMQ Worker │
                                         │               │
                                         │ Concurrency   │
                                         │ Rate Limit    │
                                         │ Delay         │
                                         │ Idempotency   │
                                         └───────┬───────┘
                                                 │
                                                 ▼
                                         ┌───────────────┐
                                         │ Ethereal SMTP │
                                         └───────────────┘
```

---

# ✅ Submission Checklist

Before submitting the assignment:

* [ ] Private GitHub repository created
* [ ] Required reviewers granted repository access
* [ ] Backend runs successfully
* [ ] Frontend runs successfully
* [ ] PostgreSQL configured
* [ ] Redis configured
* [ ] BullMQ worker running
* [ ] Ethereal SMTP configured
* [ ] Google OAuth configured
* [ ] `.env` excluded from Git
* [ ] `.env.example` added
* [ ] Email scheduling works
* [ ] Scheduled emails appear in dashboard
* [ ] Sent emails appear in dashboard
* [ ] Failed emails are handled
* [ ] Worker concurrency is configurable
* [ ] Send delay is configurable
* [ ] Hourly rate limit is configurable
* [ ] Jobs survive backend restart
* [ ] Duplicate email sending is prevented
* [ ] No cron jobs are used
* [ ] CSV upload works
* [ ] Email addresses are detected
* [ ] Loading states implemented
* [ ] Empty states implemented
* [ ] Error handling implemented
* [ ] Figma design followed
* [ ] Screenshots added
* [ ] Demo video recorded
* [ ] README completed
* [ ] Final code pushed to GitHub

---

# 👨‍💻 Author

**Lambani Sachin Naik **

Software Development Intern Assignment — ReachInbox

GitHub: `<YOUR_GITHUB_PROFILE>`

LinkedIn: `<YOUR_LINKEDIN_PROFILE>`

---

# 📄 License

This project was developed as part of the ReachInbox Software Development Intern hiring assignment.
