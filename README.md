# 🚀 ReachInbox — Full-Stack Email Job Scheduler

A full-stack email scheduling application built as part of the **ReachInbox Software Development Intern Assignment**.

The application allows users to authenticate using Google, compose email campaigns, upload a list of email leads, schedule emails for future delivery, and monitor scheduled and sent emails through a dashboard.

The backend uses **TypeScript, Express.js, BullMQ, Redis, PostgreSQL, and Ethereal SMTP**, while the frontend is built using **React, TypeScript, Vite, and Tailwind CSS**.

---

## 📌 Table of Contents

* [Overview](#-overview)
* [Features](#-features)
* [Tech Stack](#-tech-stack)
* [Architecture](#-architecture)
* [Scheduling Workflow](#-scheduling-workflow)
* [Persistence and Restart Safety](#-persistence-and-restart-safety)
* [Rate Limiting and Concurrency](#-rate-limiting-and-concurrency)
* [Project Structure](#-project-structure)
* [Prerequisites](#-prerequisites)
* [Environment Variables](#-environment-variables)
* [Google OAuth Configuration](#-google-oauth-configuration)
* [Database Configuration](#-database-configuration)
* [Redis Configuration](#-redis-configuration)
* [Ethereal SMTP Configuration](#-ethereal-smtp-configuration)
* [Installation](#-installation)
* [Running the Application](#-running-the-application)
* [Frontend Dashboard](#-frontend-dashboard)
* [Email Composition](#-email-composition)
* [CSV Lead Upload](#-csv-lead-upload)
* [Handling Large Email Batches](#-handling-large-email-batches)
* [Idempotency](#-idempotency)
* [Error Handling](#-error-handling)
* [Security](#-security)
* [Testing](#-testing)
* [Screenshots](#-screenshots)
* [Assignment Requirement Mapping](#-assignment-requirement-mapping)
* [Demo Video](#-demo-video)
* [Assumptions and Trade-offs](#-assumptions-and-trade-offs)
* [Future Improvements](#-future-improvements)
* [Submission Checklist](#-submission-checklist)
* [Author](#-author)

---

# 📖 Overview

ReachInbox is a cold-email outreach platform designed to help businesses discover, enrich, and engage high-intent leads.

This project implements a simplified version of an email scheduling system where users can:

1. Sign in using Google
2. Compose an email
3. Upload a CSV/text file containing email leads
4. Configure scheduling parameters
5. Schedule emails
6. View scheduled emails
7. View sent emails
8. Process emails asynchronously using BullMQ workers
9. Apply configurable send delays and hourly limits

The scheduler is designed around **BullMQ and Redis**, without using cron jobs.

---

# ✨ Features

## 🔐 Authentication

* Google OAuth login
* JWT-based authentication
* Protected application/dashboard
* User name display
* User email display
* User avatar display
* Logout functionality

## ✉️ Email Scheduling

* Schedule emails for a specific start time
* Schedule emails to multiple recipients
* Persistent background jobs using BullMQ
* Redis-backed delayed jobs
* Configurable worker concurrency
* Configurable delay between emails
* Configurable hourly email limit
* Background email processing

## 📂 Lead Upload

* Upload CSV/text files
* Extract email addresses
* Validate email addresses
* Display detected email count
* Use extracted recipients for scheduling

## 📊 Dashboard

### Scheduled Emails

Displays:

* Recipient email
* Email subject
* Scheduled time
* Status

### Sent Emails

Displays:

* Recipient email
* Email subject
* Sent time
* Status

## 🎨 UI/UX

* React-based frontend
* TypeScript
* Vite
* Tailwind CSS
* Responsive UI
* Loading states
* Empty states
* Error handling
* Reusable UI components
* Figma-inspired dashboard

---

# 🛠️ Tech Stack

## Backend

| Technology        | Purpose                            |
| ----------------- | ---------------------------------- |
| Node.js           | JavaScript runtime                 |
| TypeScript        | Backend development                |
| Express.js        | REST API                           |
| BullMQ            | Job queue and delayed scheduling   |
| Redis             | Queue persistence and shared state |
| PostgreSQL        | Relational database                |
| Prisma            | Database ORM                       |
| Nodemailer / SMTP | Email delivery                     |
| Ethereal Email    | Fake SMTP provider                 |
| JWT               | Authentication                     |

## Frontend

| Technology   | Purpose                       |
| ------------ | ----------------------------- |
| React        | UI framework                  |
| TypeScript   | Type-safe frontend            |
| Vite         | Development and build tooling |
| Tailwind CSS | Styling                       |

## Infrastructure

| Technology | Purpose                 |
| ---------- | ----------------------- |
| Docker     | Local infrastructure    |
| PostgreSQL | Persistent data storage |
| Redis      | BullMQ backend          |
| Git/GitHub | Version control         |

---

# 🏗️ Architecture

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
             │            │  │  BullMQ    │  │              │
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
                           │                │
                           │ Concurrency    │
                           │ Rate Limiting  │
                           │ Send Delay     │
                           └───────┬────────┘
                                   │
                                   ▼
                           ┌────────────────┐
                           │ Ethereal SMTP  │
                           └────────────────┘
```

---

# ⏰ Scheduling Workflow

The application uses **BullMQ delayed jobs** for scheduling.

No cron job is used.

The scheduling flow is:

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
Configure Start Time / Delay / Hourly Limit
 │
 ▼
Backend API
 │
 ├──────────────► PostgreSQL
 │                  Store email information
 │
 ▼
BullMQ
 │
 ▼
Redis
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
 └── Send email
        │
        ▼
   Ethereal SMTP
        │
        ▼
   Update database
        │
        ├── sent
        └── failed
```

---

# 🔄 Persistence and Restart Safety

Persistence is an important requirement of the assignment.

The application uses:

### PostgreSQL

PostgreSQL stores persistent application information such as:

* Users
* Email records
* Recipients
* Subjects
* Email bodies
* Scheduled timestamps
* Email status
* Sent timestamps
* Job information

### Redis

Redis stores the BullMQ queue state and delayed jobs.

Because the queue is backed by Redis, restarting the backend does not require all scheduled jobs to be recreated manually.

Example:

```text
Schedule Email
      │
      ├── PostgreSQL
      │     └── Save email state
      │
      └── BullMQ / Redis
            └── Save delayed job
                    │
                    ▼
              Backend Restart
                    │
                    ▼
              Worker Reconnects
                    │
                    ▼
              Job Still Exists
                    │
                    ▼
                Send Email
```

This allows future jobs to continue after a backend restart.

---

# ⚡ Rate Limiting and Concurrency

The scheduler supports configurable:

* Worker concurrency
* Minimum delay between emails
* Maximum emails per hour

The current configuration is:

```env
WORKER_CONCURRENCY=5
DEFAULT_SEND_DELAY_MS=2000
MAX_EMAILS_PER_HOUR=200
```

### Worker Concurrency

```env
WORKER_CONCURRENCY=5
```

This allows the worker to process multiple jobs concurrently.

### Send Delay

```env
DEFAULT_SEND_DELAY_MS=2000
```

The configured default delay is:

```text
2000 ms = 2 seconds
```

This helps simulate provider throttling and prevents emails from being sent without any spacing.

### Hourly Limit

```env
MAX_EMAILS_PER_HOUR=200
```

The hourly limit prevents the system from sending an unlimited number of emails within a single hour.

---

# 📈 Handling Large Email Batches

The system is designed to handle large numbers of scheduled emails asynchronously.

For example, if 1000 emails are scheduled:

```text
                1000 Emails
                     │
                     ▼
                 BullMQ
                     │
          ┌──────────┼──────────┐
          ▼          ▼          ▼
       Worker 1   Worker 2   Worker 3
          │          │          │
          └──────────┼──────────┘
                     ▼
              Rate Limiting
                     │
                     ▼
                SMTP Server
```

The worker concurrency controls how many jobs can be processed concurrently.

The hourly limit controls how many emails are allowed to be sent within the configured time window.

Therefore:

```text
Concurrency ≠ Rate Limit

Concurrency:
How many jobs can run at the same time.

Send Delay:
Minimum time between sends.

Rate Limit:
Maximum number of emails allowed per hour.
```

When the hourly limit is reached, remaining jobs should remain queued/delayed instead of being permanently dropped.

---

# 🔒 Idempotency

The scheduler must prevent the same email from being sent more than once.

Each email has a persistent identity and status.

A typical lifecycle is:

```text
scheduled
    │
    ▼
processing
    │
    ├──────────────► sent
    │
    └──────────────► failed
```

Before sending, the worker checks the current email state.

If an email has already been successfully sent:

```text
Already sent
     │
     ▼
Skip processing
```

This helps prevent duplicate email delivery during:

* Worker retries
* Backend restarts
* Queue retries
* Concurrent processing

---

# ♻️ Error Handling

Email delivery can fail because of:

* SMTP errors
* Network problems
* Invalid recipients
* Temporary provider failures
* Unexpected worker errors

The worker handles failures and updates the corresponding email state.

Conceptually:

```text
              Email Job
                  │
                  ▼
             Send Email
              /      \
             /        \
        Success       Failure
           │             │
           ▼             ▼
         sent         Retry/Error
                           │
                           ▼
                       failed
```

The dashboard can then distinguish successful and failed emails.

---

# 📁 Project Structure

The repository is organized as a full-stack project:

```text
REACHINBOX-ASSIGNMENT/
│
├── backend/
│   └── Backend source code
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── dist/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── ...
│
├── README.md
├── .gitignore
└── docker-compose.yml
```

The backend and frontend are maintained separately while sharing the same repository.

---

# 📋 Prerequisites

Install the following:

* Node.js 18+
* npm
* Git
* Docker Desktop
* PostgreSQL
* Redis

Check Node.js:

```bash
node --version
```

Check npm:

```bash
npm --version
```

Check Docker:

```bash
docker --version
```

---

# ⚙️ Environment Variables

Create the backend `.env` file using the following structure:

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

### Local Services

| Service               | Address                                          |
| --------------------- | ------------------------------------------------ |
| Frontend              | `http://localhost:5176`                          |
| Backend               | `http://localhost:5000`                          |
| PostgreSQL            | `localhost:5432`                                 |
| Redis                 | `localhost:6379`                                 |
| Google OAuth Callback | `http://localhost:5000/api/auth/google/callback` |

---

# 🔑 Google OAuth Configuration

Google OAuth is used for real user authentication.

For local development, configure the Google OAuth client as follows.

## Authorized JavaScript origins

```text
http://localhost:5176
```

## Authorized redirect URIs

```text
http://localhost:5000/api/auth/google/callback
```

The authentication flow is:

```text
Frontend
   │
   ▼
Google Login
   │
   ▼
Google OAuth
   │
   ▼
Backend Callback
   │
   ▼
Authenticate User
   │
   ▼
JWT
   │
   ▼
Dashboard
```

---

# 🐘 Database Configuration

The application uses PostgreSQL.

The configured local database URL is:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/reachinbox?schema=public"
```

The database name is:

```text
reachinbox
```

PostgreSQL runs on:

```text
localhost:5432
```

If using Docker:

```bash
docker run --name reachinbox-postgres ^
  -e POSTGRES_USER=postgres ^
  -e POSTGRES_PASSWORD=postgres ^
  -e POSTGRES_DB=reachinbox ^
  -p 5432:5432 ^
  -d postgres
```

If your project uses Prisma migrations, run:

```bash
npx prisma generate
```

and:

```bash
npx prisma migrate dev
```

---

# 🔴 Redis Configuration

Redis is used by BullMQ for job scheduling and queue processing.

Local configuration:

```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

Run Redis using Docker:

```bash
docker run --name reachinbox-redis -p 6379:6379 -d redis
```

Check running containers:

```bash
docker ps
```

---

# 📨 Ethereal SMTP Configuration

The assignment requires a fake SMTP service.

Ethereal Email is used to test email delivery without sending real production emails.

Configuration:

```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<YOUR_ETHEREAL_EMAIL>
SMTP_PASSWORD=<YOUR_ETHEREAL_PASSWORD>
```

Ethereal provides a preview of the generated email, making it useful for testing the complete SMTP workflow.

---

# 📦 Installation

Clone the repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate to the project:

```bash
cd reachinbox-assignment
```

---

## Backend

```bash
cd backend
npm install
```

Create the backend `.env` file and configure the required variables.

---

## Frontend

Open another terminal:

```bash
cd frontend
npm install
```

The frontend is configured to run on:

```text
http://localhost:5176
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

From the backend directory:

```bash
npm run dev
```

Backend:

```text
http://localhost:5000
```

---

## 4. Start Worker

If the project exposes a separate worker command:

```bash
npm run worker
```

The worker connects to Redis and processes BullMQ jobs.

If the worker is started together with the backend, no separate worker command is required.

---

## 5. Start Frontend

From the frontend directory:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5176
```

Open the frontend in your browser:

```text
http://localhost:5176
```

---

# 🎨 Frontend Dashboard

After successful Google authentication, the user is redirected to the dashboard.

The dashboard provides:

* User profile information
* Avatar
* Email
* Logout
* Scheduled Emails
* Sent Emails
* Compose New Email

The UI follows the provided ReachInbox/Outbox Labs Figma design as closely as practical.

---

# ✍️ Compose New Email

The compose interface allows the user to enter:

### Subject

Example:

```text
Welcome to ReachInbox
```

### Body

Example:

```text
Hello,

This is a test email created using the ReachInbox scheduler.
```

### Recipients

Recipients can be provided through an uploaded CSV/text file.

### Scheduling

The user can configure:

```text
Start Time
Delay Between Emails
Hourly Email Limit
```

Example:

```text
Start Time:           10:00 AM
Delay:                2 seconds
Hourly Limit:         200
```

After clicking **Schedule**, the information is sent to the backend.

---

# 📂 CSV Lead Upload

The lead upload flow is:

```text
Upload File
     │
     ▼
Read File
     │
     ▼
Extract Email Addresses
     │
     ▼
Validate Emails
     │
     ▼
Remove Duplicates
     │
     ▼
Display Number of Emails
     │
     ▼
Schedule
```

For example:

```text
john@example.com
jane@example.com
invalid-email
alex@example.com
```

The application should identify the valid email addresses and display the detected count.

---

# 📊 Scheduled Emails

The Scheduled Emails section displays scheduled email information.

Typical columns include:

| Email                                       | Subject | Scheduled Time | Status    |
| ------------------------------------------- | ------- | -------------- | --------- |
| [user@example.com](mailto:user@example.com) | Welcome | 10:00 AM       | Scheduled |

The interface also provides:

* Loading state
* Empty state
* Error feedback

---

# 📤 Sent Emails

The Sent Emails section displays processed emails.

Typical columns include:

| Email                                       | Subject | Sent Time | Status |
| ------------------------------------------- | ------- | --------- | ------ |
| [user@example.com](mailto:user@example.com) | Welcome | 10:02 AM  | Sent   |

Possible statuses include:

```text
sent
failed
```

The interface provides loading, empty, and error states.

---

# 🧪 Testing Scenarios

## Test 1 — Google Login

1. Open `http://localhost:5176`
2. Click Google Login
3. Authenticate with Google
4. Verify the redirect to the dashboard
5. Verify user name, email, and avatar

---

## Test 2 — Schedule Email

1. Login
2. Open Compose New Email
3. Enter subject
4. Enter body
5. Upload a lead file
6. Select a future start time
7. Configure delay
8. Configure hourly limit
9. Click Schedule
10. Verify the email appears under Scheduled Emails

---

## Test 3 — Multiple Emails

1. Upload a CSV containing multiple recipients
2. Verify the detected email count
3. Configure scheduling settings
4. Schedule the emails
5. Verify Scheduled Emails
6. Wait for processing
7. Verify Sent Emails

---

## Test 4 — Server Restart

This is one of the most important assignment requirements.

1. Schedule an email for a future time
2. Stop the backend
3. Keep Redis and PostgreSQL running
4. Start the backend again
5. Allow the worker to reconnect
6. Verify the scheduled job still exists
7. Verify the email is eventually processed

Expected behavior:

```text
Scheduled Job
     │
     ▼
Redis / BullMQ
     │
     ▼
Backend Restart
     │
     ▼
Worker Reconnects
     │
     ▼
Job Continues
     │
     ▼
Email Sent
```

---

## Test 5 — Rate Limiting

Temporarily configure:

```env
MAX_EMAILS_PER_HOUR=5
```

Schedule more than five emails.

Verify that:

* The hourly limit is respected
* Emails are not permanently dropped
* Remaining jobs continue later
* Processing does not start again from scratch

---

## Test 6 — Send Delay

Configure:

```env
DEFAULT_SEND_DELAY_MS=2000
```

Schedule multiple emails and verify that the configured delay is respected.

---

## Test 7 — Idempotency

Attempt to process an email that has already been successfully sent.

Expected behavior:

```text
Already sent
     │
     ▼
Skip
     │
     ▼
No duplicate email
```

---

# 🔐 Security

Never commit secrets to GitHub.

The following values must remain private:

* Database credentials
* Ethereal SMTP password
* Google OAuth client secret
* JWT secret

Add `.env` to `.gitignore`:

```gitignore
.env
.env.local
node_modules/
dist/
coverage/
```

Commit only an `.env.example` file containing placeholders.

---

# ⚠️ Credential Safety

The actual credentials used during development should **not** be included in this README.

Use:

```env
SMTP_USER=<YOUR_ETHEREAL_EMAIL>
SMTP_PASSWORD=<YOUR_ETHEREAL_PASSWORD>

GOOGLE_CLIENT_ID=<YOUR_GOOGLE_CLIENT_ID>
GOOGLE_CLIENT_SECRET=<YOUR_GOOGLE_CLIENT_SECRET>

JWT_SECRET=<YOUR_JWT_SECRET>
```

Because credentials were previously exposed during development, they should be rotated before the repository is made accessible to reviewers.

---

# 📸 Screenshots

Add screenshots of the completed application to a `screenshots` directory in the repository.

Recommended structure:

```text
REACHINBOX-ASSIGNMENT/
│
├── backend/
├── frontend/
├── screenshots/
│   ├── login.png
│   ├── dashboard.png
│   ├── compose.png
│   ├── scheduled.png
│   └── sent.png
│
├── README.md
├── .gitignore
└── docker-compose.yml
```

Then add them to this section.

## 🔐 Login

![Login](./screenshots/login.png)

## 📊 Dashboard

![Dashboard](./screenshots/dashboard.png)

## ✉️ Compose Email

![Compose Email](./screenshots/compose.png)

## 📅 Scheduled Emails

![Scheduled Emails](./screenshots/scheduled.png)

## 📤 Sent Emails

![Sent Emails](./screenshots/sent.png)

---

# 📊 Assignment Requirement Mapping

## Backend Requirements

| Requirement               | Implementation |
| ------------------------- | -------------- |
| TypeScript                | ✅              |
| Express.js                | ✅              |
| BullMQ                    | ✅              |
| Redis                     | ✅              |
| PostgreSQL                | ✅              |
| Ethereal SMTP             | ✅              |
| Scheduled email APIs      | ✅              |
| Delayed jobs              | ✅              |
| No cron jobs              | ✅              |
| Persistent scheduling     | ✅              |
| Restart safety            | ✅              |
| Configurable concurrency  | ✅              |
| Configurable send delay   | ✅              |
| Configurable hourly limit | ✅              |
| Background worker         | ✅              |
| Idempotent processing     | ✅              |
| Error handling            | ✅              |

## Frontend Requirements

| Requirement         | Implementation |
| ------------------- | -------------- |
| React               | ✅              |
| TypeScript          | ✅              |
| Vite                | ✅              |
| Tailwind CSS        | ✅              |
| Google OAuth        | ✅              |
| Dashboard           | ✅              |
| User information    | ✅              |
| Logout              | ✅              |
| Compose Email       | ✅              |
| CSV/text upload     | ✅              |
| Email detection     | ✅              |
| Start time          | ✅              |
| Delay configuration | ✅              |
| Hourly limit        | ✅              |
| Scheduled Emails    | ✅              |
| Sent Emails         | ✅              |
| Loading states      | ✅              |
| Empty states        | ✅              |
| Error handling      | ✅              |

---

# 🚫 No Cron Jobs

This project intentionally does not use cron-based scheduling.

The following approaches are not used:

```text
❌ cron
❌ node-cron
❌ crontab
❌ Agenda
❌ setInterval-based scheduler
```

Instead:

```text
API
 │
 ▼
BullMQ
 │
 ▼
Redis
 │
 ▼
Delayed Job
 │
 ▼
BullMQ Worker
 │
 ▼
Ethereal SMTP
```

This satisfies the assignment's hard requirement for persistent scheduling without cron.

---

# 🎥 Demo Video

The assignment requires a demo video of **maximum 5 minutes**.

Recommended demonstration:

### 1. Google Login

Show:

```text
Login
 ↓
Google OAuth
 ↓
Dashboard
```

### 2. Compose Email

Show:

* Subject
* Body
* CSV upload
* Detected email count
* Start time
* Delay
* Hourly limit

### 3. Schedule

Click **Schedule** and show the emails under Scheduled Emails.

### 4. Processing

Show the BullMQ worker processing jobs.

Then show the emails under Sent Emails.

### 5. Restart Scenario

Demonstrate:

```text
Schedule Future Email
        ↓
Stop Backend
        ↓
Start Backend
        ↓
Worker Reconnects
        ↓
Existing Job Remains
        ↓
Email Gets Sent
```

### 6. Optional Rate Limit Demo

Temporarily set:

```env
MAX_EMAILS_PER_HOUR=5
```

Schedule more than five emails and demonstrate that the remaining jobs are not dropped.

---

# ⚖️ Assumptions and Trade-offs

## Ethereal SMTP

Ethereal is used because the assignment requires a fake SMTP provider.

It provides a safe environment for testing email delivery without sending production emails.

## PostgreSQL

PostgreSQL acts as the persistent database for application and email state.

## Redis

Redis provides the backend for BullMQ and stores scheduled queue jobs.

## Concurrency

Worker concurrency improves throughput but does not bypass the configured email rate limit.

## Rate Limiting

The hourly limit prevents the application from attempting to send unlimited emails in a short period.

## Email Ordering

Jobs are processed according to their scheduled time while balancing concurrency and rate-limit requirements.

---

# 🔮 Future Improvements

Possible production improvements include:

* Per-sender rate limiting
* Per-tenant rate limiting
* Campaign pause/resume
* Campaign cancellation
* Email templates
* Personalized email variables
* Bounce detection
* Open tracking
* Click tracking
* Webhook support
* Dead-letter queues
* Redis Cluster
* Worker autoscaling
* Structured logging
* Metrics and monitoring
* Distributed tracing
* Admin dashboard
* Advanced analytics
* Multiple SMTP providers
* Provider failover
* Multi-tenant support

---

# 🧠 Key Design Decisions

### Why BullMQ?

BullMQ provides persistent background jobs, delayed execution, concurrency, retries, and Redis-backed queue management.

### Why Redis?

Redis provides the persistent queue infrastructure required by BullMQ and allows workers to share queue state.

### Why PostgreSQL?

PostgreSQL provides reliable relational persistence for users and email scheduling data.

### Why Ethereal?

Ethereal provides a fake SMTP environment that is ideal for testing the complete email delivery flow without sending real emails.

### Why Background Workers?

Email sending is an asynchronous operation. Moving it to BullMQ workers prevents SMTP operations from blocking API requests.

### Why No Cron?

The assignment explicitly prohibits cron-based scheduling. BullMQ delayed jobs provide a persistent alternative that works with Redis and worker processes.

---

# 🚀 Production Architecture

```text
                         ┌────────────────────┐
                         │      Browser       │
                         │    React + Vite    │
                         └─────────┬──────────┘
                                   │
                                   ▼
                         ┌────────────────────┐
                         │   Express API      │
                         │    TypeScript      │
                         └───────┬─────┬──────┘
                                 │     │
                    ┌────────────┘     └────────────┐
                    ▼                               ▼
             ┌─────────────┐                 ┌─────────────┐
             │ PostgreSQL  │                 │    Redis    │
             │             │                 │   BullMQ    │
             └─────────────┘                 └──────┬──────┘
                                                    │
                                                    ▼
                                            ┌───────────────┐
                                            │ BullMQ Worker │
                                            │               │
                                            │ Concurrency   │
                                            │ Rate Limit    │
                                            │ Send Delay    │
                                            │ Idempotency   │
                                            └───────┬───────┘
                                                    │
                                                    ▼
                                            ┌───────────────┐
                                            │ Ethereal SMTP │
                                            └───────────────┘
```

---

