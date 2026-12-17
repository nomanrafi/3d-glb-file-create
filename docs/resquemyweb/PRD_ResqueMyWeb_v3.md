# ResqueMyWeb: Product Requirements Document (v3.0)

| Field | Value |
|---|---|
| **Name** | ResqueMyWeb |
| **Type** | Software and web agency website + client portal + admin panel (REST API backend) |
| **Version** | 3.0 (improves v2.0 from the Claude chat; main idea unchanged) |
| **Date** | 2026-12-18 |
| **Tech stack** | Node.js 20+, TypeScript, Express, PostgreSQL 16 (Docker locally, Neon in production), Prisma 5 (multi-file `prismaSchemaFolder`), Zod, BetterAuth, JWT (jsonwebtoken) + bcryptjs, Resend, Brevo, Sentry, Cloudflare (R2, DNS, CDN, WAF), Multer, Docker, Nginx |
| **Payments** | Stripe + SSLCommerz (models and `PaymentGateway` interface now; live keys after domain purchase) |

## Table of Contents

1. Project Overview
2. Visual Documentation
3. Business Logic Flow
4. Core Functionality (incl. Data Model, Prisma schema, Relationships, Indexes)
5. Business Rules
6. API Endpoints
7. Project Structure
8. Technical Specifications (scalability, security, RAG, uploads)
9. Environment Variables
10. Dependencies
11. Business Logic Rules
12. Response Format
13. Deployment Checklist
14. Roadmap and Future Considerations
- Appendix A: Changes from v2.0
- Appendix B: Open questions

---

# 1. Project Overview

## 1.1 Summary

ResqueMyWeb is the website of a software agency. Visitors see the agency's **Services** (software, websites, digital marketing, SEO, maintenance), **Portfolio**, and **Team**. They can **buy ready-made Demo Projects** (Add to Cart, checkout), **order custom software**, **renew old software or websites**, and **get bugs and errors fixed**. A **RAG chatbot** answers questions about services, prices, and demo projects and turns visitors into leads. Customers track everything in a **client portal**; staff and admins run the business from an **admin panel**.

## 1.2 Problem

- Clients can't judge an agency without proof (portfolio, team, real demos).
- Ready-made projects are sold manually over chat; no cart, payment, or instant delivery.
- Custom work, renewals, and bug fixes are tracked in chats and spreadsheets; renewals are forgotten and income is lost.
- Visitors ask the same questions again and again.

## 1.3 Goals

1. Build trust: Services, Portfolio, Team, Testimonials, live demos.
2. Sell Demo Projects online with instant, secure delivery after verified payment.
3. Turn custom requests into quotes, orders, and tracked projects with milestone payments.
4. Never miss a renewal: automatic reminders and online renewal payment.
5. Handle bug and error fixes through tickets with clear status and SLA.
6. Answer visitor questions 24/7 with a RAG chatbot grounded only in ResqueMyWeb content.
7. Stay fast as traffic grows: stateless API behind reverse proxy and load balancer, indexed queries, pagination.

## 1.4 Non-goals (v1)

Native mobile apps, marketplace for third-party sellers, affiliate system, staff payroll, in-browser code editor, live chat with humans (chatbot hands over via lead/ticket instead), multi-language UI (English first; Bangla later).

## 1.5 Users and roles

| Role | Created by | Core abilities |
|---|---|---|
| **Visitor** | - | Browse services, portfolio, team, demos; use chatbot; send contact or quote request |
| **Customer** | Self-register (email + OTP, Google optional) | Cart and checkout, download purchases, custom requests, accept quotes, pay milestones and renewals, tickets, reviews |
| **Staff** | Admin | Work on assigned projects and tickets, post updates, upload deliverables |
| **Admin** | Super Admin | Manage content (services, portfolio, team, demos), quotes, orders, renewals, users, RAG index, reports |
| **Super Admin** | Seeded from env | Everything Admin can, plus manage Admins and system settings |

## 1.6 Success metrics

Visitor-to-lead rate, chatbot lead captures, cart-to-paid conversion, quote acceptance rate, renewal on-time rate (target over 90%), first ticket response time (target under 24 h), ticket reopen rate, API p95 latency under 300 ms for public lists, Lighthouse SEO score over 90.

## 1.7 Assumptions and constraints

- Frontend is a separate Next.js app (SSR for SEO). `Assumption`
- Money is stored as integers in minor units (paisa / cents) with a `currency` (BDT or USD). Stripe charges USD, SSLCommerz charges BDT. `Assumption`
- Payment keys are added after domain purchase; until then gateways run in sandbox mode.
- Spelling "ResqueMyWeb" is used everywhere (see Q1).

---

# 2. Visual Documentation

## 2.1 System architecture

```mermaid
flowchart LR
  U["Browser: Next.js"] -->|HTTPS| CF["Cloudflare DNS, CDN, WAF"]
  CF --> NG["Nginx reverse proxy + load balancer"]
  NG --> A1["API instance 1: Express"]
  NG --> A2["API instance 2: Express"]
  A1 & A2 --> DB[("PostgreSQL: Neon + pgvector")]
  W["Worker container: cron jobs + RAG indexing"] --> DB
  A1 & A2 --> R2["Cloudflare R2: images, deliverables"]
  A1 & A2 --> RS["Resend: transactional email"]
  W --> RS
  A1 & A2 --> BR["Brevo: newsletter lists"]
  A1 & A2 --> PG["Stripe / SSLCommerz"]
  PG -->|"verified webhook / IPN"| NG
  A1 & A2 --> LLM["Embedding + LLM provider"]
  A1 & A2 & W --> SE["Sentry"]
```

The API is **stateless**: sessions in Postgres, files in R2. Any instance can serve any request. Cron runs in **one** worker container (or under a Postgres advisory lock), never on every API instance.

## 2.2 Site map

```
Public:   /  /services  /services/:slug  /portfolio  /portfolio/:slug  /team
          /demo-projects  /demo-projects/:slug  /cart  /checkout  /request-quote
          /renew-my-site  /contact  /about  /blog (P2)  /terms  /privacy  /refund-policy
Auth:     /login  /register  /verify-otp  /forgot-password  /reset-password
Customer: /dashboard  /dashboard/orders  /dashboard/downloads  /dashboard/requests
          /dashboard/projects/:id  /dashboard/sites  /dashboard/renewals
          /dashboard/tickets  /dashboard/invoices  /dashboard/profile
Admin:    /admin  /admin/services  /admin/portfolio  /admin/team  /admin/demo-projects
          /admin/orders  /admin/requests  /admin/projects  /admin/sites  /admin/renewals
          /admin/tickets  /admin/leads  /admin/reviews  /admin/users  /admin/rag  /admin/settings
```

## 2.3 Authentication flow (BetterAuth + JWT)

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as Express API
  participant BA as BetterAuth
  participant DB as Postgres
  B->>API: POST /auth/login (email, password)
  API->>BA: signIn (bcryptjs verify)
  BA->>DB: create Session
  API-->>B: Set-Cookie session (httpOnly) + access JWT cookie (15 min)
  B->>API: GET /orders (access JWT)
  API->>API: verify JWT signature + exp
  API->>DB: session still valid? user ACTIVE? (cached 60 s)
  API-->>B: 200 data
  B->>API: request with expired JWT
  API-->>B: 401 TOKEN_EXPIRED
  B->>API: POST /auth/refresh (session cookie)
  API->>BA: getSession
  API-->>B: new access JWT
  B->>API: retry once
```

Rules: BetterAuth is the only source of truth for users, passwords, and sessions. JWT is only a short-lived access token issued from a valid session (payload: `sub`, `role`, `sid`). Logout, block, and password reset delete sessions, so the next refresh fails. Tokens live only in httpOnly, secure, sameSite cookies, never in localStorage.

## 2.4 Middleware chain (protected route)

`helmet -> cors -> rateLimit -> requestId -> json/raw body -> checkAuth (JWT + session + status) -> requireRole(...) -> validateRequest(zod) -> controller -> globalErrorHandler`. `notFound` sits before `globalErrorHandler`. Webhook routes use raw body and skip `checkAuth`.

## 2.5 File upload flow

`Multer (memoryStorage, size + MIME limits) -> magic-byte check -> sharp resize (images) -> R2 PutObject (key: <folder>/<uuid>.<ext>) -> FileAsset row`. Public images are served via Cloudflare CDN. Private files (deliverables, ticket attachments, invoices) use **signed URLs** (10 min).

---

# 3. Business Logic Flow

## 3.1 Demo Project purchase

```mermaid
flowchart TD
  A[Add to Cart] --> B{Logged in?}
  B -- no --> L[Login / Register] --> C
  B -- yes --> C[Checkout: choose gateway]
  C --> D["Order PENDING + Payment PENDING (price snapshot)"]
  D --> E[Redirect to Stripe / SSLCommerz]
  E --> F{Verified webhook / IPN?}
  F -- success, amount matches --> G["Payment PAID, Order PAID"]
  G --> H["License + Delivery created, email with download link"]
  H --> I{Add-on setup ordered?}
  I -- yes --> J[Project created for setup] --> K[Order COMPLETED after setup]
  I -- no --> K
  F -- failed / cancelled --> X["Payment FAILED, Order stays PENDING (retry)"]
  D -- unpaid 30 min --> Y[Cron: Order CANCELLED]
```

## 3.2 Custom software order

`CustomRequest SUBMITTED -> UNDER_REVIEW -> QUOTED (Quote with items, milestones, validUntil) -> customer ACCEPTS -> Order (type CUSTOM) + Project PLANNING -> milestone 1 payment -> IN_PROGRESS -> milestone review/approval -> ... -> DELIVERED -> COMPLETED (warranty starts)`. Customer can REJECT a quote or ask for revision (new Quote version). Expired quotes cannot be accepted.

## 3.3 Renewal (own and external sites)

1. Delivered project -> `ClientSite` (builtByUs = true) with domain, hosting, SSL, maintenance expiry dates.
2. External/old site: customer submits **Renew My Site** request -> staff audit -> quote -> after payment a `ClientSite` (builtByUs = false) is created.
3. Daily cron creates a `Renewal` (UPCOMING) 30 days before each expiry; reminders at 30/15/7/1 days; DUE on the expiry date; grace period 7 days, then EXPIRED.
4. Payment PAID -> Renewal PAID -> expiry extended by plan duration from the **old expiry date** (not from the payment date).

## 3.4 Bug and error fix (support ticket)

`OPEN -> IN_PROGRESS (staff assigned) -> WAITING_CUSTOMER <-> IN_PROGRESS -> RESOLVED -> CLOSED (auto after 7 days)`. Customer can reopen within 7 days of RESOLVED. If the site is under warranty or has an active Maintenance renewal, the fix is free. Otherwise staff converts the ticket to a quote (paid fix).

## 3.5 RAG chatbot

`Visitor question -> rate limit -> embed question -> pgvector top-k (published content only) -> LLM with system prompt + chunks -> answer with source links`. If confidence is low or the visitor asks for a price/quote, the bot offers "Talk to a human" -> Lead form.

## 3.6 Status lifecycles

| Entity | Statuses |
|---|---|
| Order | PENDING -> PAID -> IN_PROGRESS -> COMPLETED; PENDING -> CANCELLED; PAID -> REFUNDED |
| Payment | PENDING -> PAID / FAILED / CANCELLED; PAID -> REFUNDED / PARTIALLY_REFUNDED |
| CustomRequest | SUBMITTED -> UNDER_REVIEW -> QUOTED -> ACCEPTED / REJECTED / EXPIRED |
| Project | PLANNING -> IN_PROGRESS -> REVIEW -> DELIVERED -> COMPLETED; any -> ON_HOLD / CANCELLED |
| Milestone | PENDING -> INVOICED -> PAID -> APPROVED |
| Renewal | UPCOMING -> DUE -> PAID; DUE -> EXPIRED; any -> CANCELLED |
| Ticket | OPEN -> IN_PROGRESS -> WAITING_CUSTOMER -> RESOLVED -> CLOSED |

Status changes go only through a transition map in code (section 11).

---
