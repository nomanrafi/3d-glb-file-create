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
# 4. Core Functionality

Priority: **P1** = MVP launch, **P2** = soon after, **P3** = later.

## 4.1 Authentication and access (P1)

- AUTH-1 Register with name, email, password; email OTP (6 digits, 10 min, max 5 tries) via Resend.
- AUTH-2 Login with email + password; Google OAuth optional (P2).
- AUTH-3 Access JWT 15 min; BetterAuth session 7 days (rolling); refresh endpoint issues a new access JWT from a valid session.
- AUTH-4 Forgot/reset password via email link (30 min, single use); reset revokes all sessions.
- AUTH-5 Roles: CUSTOMER, STAFF, ADMIN, SUPER_ADMIN. Status: ACTIVE, BLOCKED. Blocked users lose all sessions immediately.
- AUTH-6 Rate limit: login 5/min/IP+email, OTP 3/10 min, register 10/hour/IP.

## 4.2 Public website and content (P1)

- Services: title, slug, category (SOFTWARE, WEB, DIGITAL_MARKETING, SEO, MAINTENANCE), short + long description, icon, startingPrice, features, FAQ, SEO meta, order, published.
- Portfolio: real client work; title, slug, client name (optional), category, tech stack, images, live URL, case study (problem, solution, result), featured, published.
- Team: name, designation, photo, bio, skills, social links, display order, active.
- Testimonials: client name, company, photo, quote, rating, linked portfolio (optional), published.
- Contact / Lead form: name, email, phone, service interest, budget range, message, source (CONTACT, CHATBOT, QUOTE, NEWSLETTER).
- Newsletter subscribe -> Brevo list (double opt-in).
- SEO: slug URLs, `metaTitle`, `metaDescription`, OG image on Service, Portfolio, DemoProject; `/sitemap.xml` and `/robots.txt` data endpoints.

## 4.3 Demo Projects, Cart, Checkout (P1)

- DemoProject: title, slug, category, description, features, tech stack, price + currency prices (BDT, USD), live demo URL, admin demo credentials (optional, shown publicly), images, version, changelog, deliverable file (private, R2), license type (SINGLE_SITE, EXTENDED), status (DRAFT, PUBLISHED, ARCHIVED).
- Add-ons per demo: e.g. "Installation and deployment", "Branding customization", "1 year maintenance" (each with price).
- Cart: one per user (guest cart in browser, merged at login). One line per demo project (quantity always 1) plus selected add-ons.
- Checkout: choose gateway (Stripe USD / SSLCommerz BDT), optional coupon (P2), accept Terms + Refund Policy.
- After verified payment: License (key, type, domain limit) + Delivery (signed download, 5 downloads, link valid 7 days, regenerable from dashboard for 1 year of updates).
- Reviews: only buyers of that demo, once, rating 1-5 + text; admin moderation.

## 4.4 Custom software orders (P1)

- CustomRequest: service, title, description, features list, budget range, deadline, reference links, attachments.
- Quote: versioned; items, total, currency, milestones (title, amount, due date), validUntil (default 14 days), notes. Customer accepts or rejects.
- Accept -> Order (type CUSTOM) + Project + Milestones.
- Project: assigned staff, status, progress %, start/due dates, updates feed (ProjectUpdate with text + files), deliverables.
- Milestone payment links; staff can start a milestone only after its payment (or admin override with reason, logged).
- Messages: thread per Project and per Ticket (text + attachments); email notification on new message.

## 4.5 Renewal (P1)

- ClientSite: name, domain, live URL, hosting provider, builtByUs, linked project, expiry dates per item (domain, hosting, SSL, maintenance), notes (credentials **never** stored in plain text; P2 encrypted vault or kept outside the system).
- RenewalPlan: type (DOMAIN, HOSTING, SSL, MAINTENANCE, FULL_CARE), duration months, price per currency, active.
- Renewal: site, plan, period start/end, dueDate, amount snapshot, status, reminder log.
- "Renew My Site" public form for old/external software (P1), creates CustomRequest with type RENEWAL.

## 4.6 Support tickets (bug/error fix) (P1)

- Ticket: number (RMW-T-000123), customer, site or order (optional), subject, description, priority (LOW, MEDIUM, HIGH, URGENT), category (BUG, ERROR, CHANGE_REQUEST, QUESTION), attachments (screenshots), warranty flag (computed), assigned staff, status, SLA due.
- SLA first response: URGENT 4 h, HIGH 8 h, MEDIUM 24 h, LOW 48 h (business hours, Asia/Dhaka). `Assumption`
- Convert to quote (paid fix) when not covered by warranty or maintenance.

## 4.7 RAG chatbot (P2, schema in P1)

- Sources: published Services, DemoProjects, Portfolio, FAQ, RenewalPlans, policy pages, and admin-uploaded knowledge docs (PDF/MD).
- Indexing: on publish/update, a job splits text into chunks (~800 tokens, 100 overlap), embeds, stores in `KnowledgeChunk.embedding vector(768)` (pgvector, HNSW index). Unpublish deletes chunks.
- Chat: `POST /chat` with sessionId; top-k 5 with similarity threshold; answer includes source links; conversation stored 90 days.
- Guardrails: answer only from ResqueMyWeb content, never invent prices, no customer/private data in the index, prompt-injection safe system prompt, 20 messages/hour/IP, max tokens per answer, monthly cost cap in settings.
- Handover: "Talk to a human" creates a Lead with the chat transcript.

## 4.8 Dashboards (P1)

- Customer: orders, downloads/licenses, requests and quotes, projects, sites and renewals, tickets, invoices, profile.
- Admin: KPIs (revenue by month and currency, orders, open tickets, renewals due in 30 days, leads), all management tables with search, filter, sort, pagination.
- Notifications: in-app + email for payment, quote, milestone, renewal reminder, ticket reply.

## 4.9 Invoices (P1)

Invoice per paid Payment: number (RMW-INV-2026-000123), items snapshot, subtotal, discount, tax (0% default, configurable), total, currency; PDF generated and stored in R2.

## 4.10 Quality requirements

Public list p95 under 300 ms; uptime 99.5%; all inputs validated with Zod; OWASP top 10 covered; Sentry on API, worker, and frontend; audit log for admin actions; backups daily, restore tested monthly; WCAG AA on public pages.

## 4.11 Data model summary

| Group | Models |
|---|---|
| Auth (BetterAuth) | User, Session, Account, Verification |
| Content | Service, Portfolio, PortfolioImage, TeamMember, Testimonial, Faq, FileAsset |
| Shop | DemoProject, DemoProjectImage, AddOn, Cart, CartItem, Order, OrderItem, License, Delivery, Coupon (P2), Review |
| Custom work | CustomRequest, Quote, QuoteItem, Project, Milestone, ProjectUpdate, Message |
| Renewal | ClientSite, RenewalPlan, Renewal, ReminderLog |
| Support | Ticket, TicketReply |
| Money | Payment, WebhookEvent, Invoice, Refund |
| Growth | Lead, NewsletterSubscriber |
| RAG | KnowledgeSource, KnowledgeChunk, ChatSession, ChatMessage |
| System | Notification, AuditLog, Setting |

## 4.12 Prisma schema (reference, key models)

Files in `prisma/schema/`: `schema.prisma` (generator, datasource), `enums.prisma`, `user.prisma`, `content.prisma`, `demoProject.prisma`, `cart.prisma`, `order.prisma`, `payment.prisma`, `customRequest.prisma`, `project.prisma`, `renewal.prisma`, `ticket.prisma`, `lead.prisma`, `rag.prisma`, `system.prisma`.

```prisma
// schema.prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["prismaSchemaFolder", "postgresqlExtensions"]
}
datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")       // pooled (Neon)
  directUrl  = env("DIRECT_DATABASE_URL") // migrations
  extensions = [vector]
}

// enums.prisma
enum Role { CUSTOMER STAFF ADMIN SUPER_ADMIN }
enum UserStatus { ACTIVE BLOCKED }
enum Currency { BDT USD }
enum ServiceCategory { SOFTWARE WEB DIGITAL_MARKETING SEO MAINTENANCE }
enum PublishStatus { DRAFT PUBLISHED ARCHIVED }
enum OrderType { DEMO_PROJECT CUSTOM RENEWAL SUPPORT_FIX }
enum OrderStatus { PENDING PAID IN_PROGRESS COMPLETED CANCELLED REFUNDED }
enum PaymentGatewayType { STRIPE SSLCOMMERZ MANUAL }
enum PaymentStatus { PENDING PAID FAILED CANCELLED REFUNDED PARTIALLY_REFUNDED }
enum RequestType { CUSTOM_SOFTWARE RENEWAL BUG_FIX OTHER }
enum RequestStatus { SUBMITTED UNDER_REVIEW QUOTED ACCEPTED REJECTED EXPIRED }
enum QuoteStatus { SENT ACCEPTED REJECTED EXPIRED SUPERSEDED }
enum ProjectStatus { PLANNING IN_PROGRESS REVIEW DELIVERED COMPLETED ON_HOLD CANCELLED }
enum MilestoneStatus { PENDING INVOICED PAID APPROVED }
enum RenewalType { DOMAIN HOSTING SSL MAINTENANCE FULL_CARE }
enum RenewalStatus { UPCOMING DUE PAID EXPIRED CANCELLED }
enum TicketStatus { OPEN IN_PROGRESS WAITING_CUSTOMER RESOLVED CLOSED }
enum TicketPriority { LOW MEDIUM HIGH URGENT }
enum TicketCategory { BUG ERROR CHANGE_REQUEST QUESTION }
enum LicenseType { SINGLE_SITE EXTENDED }
enum LeadSource { CONTACT CHATBOT QUOTE NEWSLETTER RENEW_FORM }
enum LeadStatus { NEW CONTACTED QUALIFIED WON LOST }

// user.prisma (BetterAuth core tables + app fields)
model User {
  id            String     @id @default(cuid())
  name          String
  email         String     @unique
  emailVerified Boolean    @default(false)
  image         String?
  phone         String?
  role          Role       @default(CUSTOMER)
  status        UserStatus @default(ACTIVE)
  sessions      Session[]
  accounts      Account[]
  cart          Cart?
  orders        Order[]
  requests      CustomRequest[]
  sites         ClientSite[]
  tickets       Ticket[]       @relation("TicketCustomer")
  assignedTickets Ticket[]     @relation("TicketAssignee")
  projects      Project[]      @relation("ProjectCustomer")
  staffProjects Project[]      @relation("ProjectStaff")
  reviews       Review[]
  deletedAt     DateTime?
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
  @@index([role, status])
}
// Session, Account, Verification: generated by `npx @better-auth/cli generate`.

// demoProject.prisma
model DemoProject {
  id            String        @id @default(cuid())
  title         String
  slug          String        @unique
  category      String
  summary       String
  description   String
  features      String[]
  techStack     String[]
  priceBdt      Int           // paisa
  priceUsd      Int           // cents
  demoUrl       String?
  version       String        @default("1.0.0")
  changelog     String?
  deliverableId String?       // FileAsset (private, R2)
  licenseType   LicenseType   @default(SINGLE_SITE)
  status        PublishStatus @default(DRAFT)
  metaTitle     String?
  metaDescription String?
  ratingAvg     Float         @default(0)
  ratingCount   Int           @default(0)
  images        DemoProjectImage[]
  addOns        AddOn[]
  cartItems     CartItem[]
  orderItems    OrderItem[]
  reviews       Review[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  @@index([status, createdAt(sort: Desc), id])
  @@index([status, priceBdt])
}

model AddOn {
  id            String      @id @default(cuid())
  demoProjectId String
  demoProject   DemoProject @relation(fields: [demoProjectId], references: [id], onDelete: Cascade)
  title         String
  priceBdt      Int
  priceUsd      Int
  createsProject Boolean    @default(true) // setup work -> Project
  active        Boolean     @default(true)
}

// cart.prisma
model Cart {
  id        String     @id @default(cuid())
  userId    String     @unique
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items     CartItem[]
  updatedAt DateTime   @updatedAt
}
model CartItem {
  id            String      @id @default(cuid())
  cartId        String
  cart          Cart        @relation(fields: [cartId], references: [id], onDelete: Cascade)
  demoProjectId String
  demoProject   DemoProject @relation(fields: [demoProjectId], references: [id])
  addOnIds      String[]
  createdAt     DateTime    @default(now())
  @@unique([cartId, demoProjectId])
}

// order.prisma
model Order {
  id          String      @id @default(cuid())
  number      String      @unique   // RMW-ORD-2026-000123
  userId      String
  user        User        @relation(fields: [userId], references: [id])
  type        OrderType
  status      OrderStatus @default(PENDING)
  currency    Currency
  subtotal    Int
  discount    Int         @default(0)
  total       Int
  couponCode  String?
  items       OrderItem[]
  payments    Payment[]
  licenses    License[]
  project     Project?
  quoteId     String?     @unique
  quote       Quote?      @relation(fields: [quoteId], references: [id])
  cancelledAt DateTime?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  @@index([userId, createdAt(sort: Desc)])
  @@index([status, createdAt])
}
model OrderItem {
  id            String       @id @default(cuid())
  orderId       String
  order         Order        @relation(fields: [orderId], references: [id], onDelete: Cascade)
  demoProjectId String?
  demoProject   DemoProject? @relation(fields: [demoProjectId], references: [id])
  addOnId       String?
  title         String       // snapshot
  unitPrice     Int          // snapshot, minor units
  quantity      Int          @default(1)
}
model License {
  id            String     @id @default(cuid())
  key           String     @unique
  orderId       String
  order         Order      @relation(fields: [orderId], references: [id])
  demoProjectId String
  type          LicenseType
  domain        String?
  revokedAt     DateTime?
  deliveries    Delivery[]
  createdAt     DateTime   @default(now())
}
model Delivery {
  id            String   @id @default(cuid())
  licenseId     String
  license       License  @relation(fields: [licenseId], references: [id])
  fileAssetId   String
  version       String
  downloadCount Int      @default(0)
  maxDownloads  Int      @default(5)
  expiresAt     DateTime
  createdAt     DateTime @default(now())
}

// payment.prisma
model Payment {
  id            String             @id @default(cuid())
  orderId       String?
  order         Order?             @relation(fields: [orderId], references: [id])
  renewalId     String?
  renewal       Renewal?           @relation(fields: [renewalId], references: [id])
  milestoneId   String?            @unique
  milestone     Milestone?         @relation(fields: [milestoneId], references: [id])
  gateway       PaymentGatewayType
  status        PaymentStatus      @default(PENDING)
  amount        Int
  currency      Currency
  transactionId String?            @unique  // our tran_id sent to gateway
  gatewayRef    String?            // Stripe session id / SSLCommerz val_id
  gatewayResponse Json?
  paidAt        DateTime?
  invoice       Invoice?
  refunds       Refund[]
  createdAt     DateTime           @default(now())
  updatedAt     DateTime           @updatedAt
  @@index([status, createdAt])
  // Migration adds: CHECK (num_nonnulls("orderId","renewalId","milestoneId") = 1)
}
model WebhookEvent {
  id         String   @id            // gateway event id (unique) -> idempotency
  gateway    PaymentGatewayType
  type       String
  payload    Json
  processedAt DateTime @default(now())
}

// customRequest.prisma + project.prisma
model CustomRequest {
  id          String        @id @default(cuid())
  userId      String
  user        User          @relation(fields: [userId], references: [id])
  type        RequestType   @default(CUSTOM_SOFTWARE)
  serviceId   String?
  title       String
  description String
  budgetMin   Int?
  budgetMax   Int?
  currency    Currency      @default(BDT)
  deadline    DateTime?
  references  String[]
  status      RequestStatus @default(SUBMITTED)
  quotes      Quote[]
  createdAt   DateTime      @default(now())
  @@index([status, createdAt])
}
model Quote {
  id          String      @id @default(cuid())
  requestId   String
  request     CustomRequest @relation(fields: [requestId], references: [id])
  version     Int
  status      QuoteStatus @default(SENT)
  currency    Currency
  total       Int
  items       QuoteItem[]
  milestonePlan Json      // [{title, amount, dueInDays}]
  validUntil  DateTime
  notes       String?
  order       Order?
  createdAt   DateTime    @default(now())
  @@unique([requestId, version])
}
model QuoteItem {
  id      String @id @default(cuid())
  quoteId String
  quote   Quote  @relation(fields: [quoteId], references: [id], onDelete: Cascade)
  title   String
  amount  Int
}
model Project {
  id          String        @id @default(cuid())
  orderId     String        @unique
  order       Order         @relation(fields: [orderId], references: [id])
  customerId  String
  customer    User          @relation("ProjectCustomer", fields: [customerId], references: [id])
  staff       User[]        @relation("ProjectStaff")
  title       String
  status      ProjectStatus @default(PLANNING)
  progress    Int           @default(0)
  startDate   DateTime?
  dueDate     DateTime?
  deliveredAt DateTime?
  warrantyUntil DateTime?
  milestones  Milestone[]
  updates     ProjectUpdate[]
  site        ClientSite?
  createdAt   DateTime      @default(now())
  @@index([status, dueDate])
}
model Milestone {
  id        String          @id @default(cuid())
  projectId String
  project   Project         @relation(fields: [projectId], references: [id], onDelete: Cascade)
  order     Int
  title     String
  amount    Int
  dueDate   DateTime?
  status    MilestoneStatus @default(PENDING)
  payment   Payment?
  @@unique([projectId, order])
}
model ProjectUpdate {
  id        String   @id @default(cuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  authorId  String
  text      String
  fileIds   String[]
  internal  Boolean  @default(false) // staff-only note
  createdAt DateTime @default(now())
}

// renewal.prisma
model ClientSite {
  id          String    @id @default(cuid())
  userId      String
  user        User      @relation(fields: [userId], references: [id])
  projectId   String?   @unique
  project     Project?  @relation(fields: [projectId], references: [id])
  name        String
  domain      String    @unique
  liveUrl     String?
  hostingProvider String?
  builtByUs   Boolean   @default(true)
  domainExpiry  DateTime?
  hostingExpiry DateTime?
  sslExpiry     DateTime?
  maintenanceExpiry DateTime?
  renewals    Renewal[]
  tickets     Ticket[]
  createdAt   DateTime  @default(now())
}
model RenewalPlan {
  id        String      @id @default(cuid())
  type      RenewalType
  name      String
  months    Int
  priceBdt  Int
  priceUsd  Int
  active    Boolean     @default(true)
  renewals  Renewal[]
}
model Renewal {
  id          String        @id @default(cuid())
  siteId      String
  site        ClientSite    @relation(fields: [siteId], references: [id])
  planId      String
  plan        RenewalPlan   @relation(fields: [planId], references: [id])
  periodStart DateTime
  periodEnd   DateTime
  dueDate     DateTime
  currency    Currency
  amount      Int           // snapshot
  status      RenewalStatus @default(UPCOMING)
  payments    Payment[]
  reminders   ReminderLog[]
  createdAt   DateTime      @default(now())
  @@unique([siteId, planId, periodStart])
  @@index([status, dueDate])
}
model ReminderLog {
  id        String   @id @default(cuid())
  renewalId String
  renewal   Renewal  @relation(fields: [renewalId], references: [id], onDelete: Cascade)
  daysBefore Int     // 30, 15, 7, 1, 0, -7
  sentAt    DateTime @default(now())
  @@unique([renewalId, daysBefore])  // never send the same reminder twice
}

// ticket.prisma
model Ticket {
  id          String         @id @default(cuid())
  number      String         @unique
  customerId  String
  customer    User           @relation("TicketCustomer", fields: [customerId], references: [id])
  assigneeId  String?
  assignee    User?          @relation("TicketAssignee", fields: [assigneeId], references: [id])
  siteId      String?
  site        ClientSite?    @relation(fields: [siteId], references: [id])
  orderId     String?
  subject     String
  description String
  category    TicketCategory
  priority    TicketPriority @default(MEDIUM)
  status      TicketStatus   @default(OPEN)
  coveredByWarranty Boolean  @default(false)
  slaDueAt    DateTime?
  firstResponseAt DateTime?
  resolvedAt  DateTime?
  replies     TicketReply[]
  createdAt   DateTime       @default(now())
  @@index([status, priority, createdAt])
  @@index([assigneeId, status])
}
model TicketReply {
  id        String   @id @default(cuid())
  ticketId  String
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId  String
  body      String
  fileIds   String[]
  internal  Boolean  @default(false)
  createdAt DateTime @default(now())
}

// rag.prisma
model KnowledgeSource {
  id         String   @id @default(cuid())
  type       String   // SERVICE, DEMO_PROJECT, PORTFOLIO, FAQ, POLICY, DOC
  refId      String?  // id of the source row
  title      String
  url        String?
  checksum   String   // skip re-embedding unchanged content
  chunks     KnowledgeChunk[]
  updatedAt  DateTime @updatedAt
  @@unique([type, refId])
}
model KnowledgeChunk {
  id        String   @id @default(cuid())
  sourceId  String
  source    KnowledgeSource @relation(fields: [sourceId], references: [id], onDelete: Cascade)
  content   String
  tokenCount Int
  embedding Unsupported("vector(768)")?
  // Migration adds: CREATE INDEX ON "KnowledgeChunk" USING hnsw (embedding vector_cosine_ops);
}
```

Other models (Service, Portfolio, TeamMember, Testimonial, Faq, FileAsset, Review, Invoice, Refund, Lead, NewsletterSubscriber, ChatSession, ChatMessage, Notification, AuditLog, Setting) follow the fields in 4.2-4.9 with `id`, `createdAt`, `updatedAt`, and `slug @unique` where public.

## 4.13 Relationships

- User 1-1 Cart; User 1-n Order, CustomRequest, ClientSite, Ticket, Review.
- Order 1-n OrderItem, Payment, License; Order 1-1 Project (custom or setup add-on); Order 1-1 Quote (custom).
- CustomRequest 1-n Quote (versions); accepted Quote 1-1 Order.
- Project 1-n Milestone, ProjectUpdate; Project n-n Staff; Project 1-1 ClientSite (when delivered).
- Milestone 1-1 Payment. Renewal 1-n Payment (retries). Payment 1-1 Invoice, 1-n Refund.
- ClientSite 1-n Renewal, Ticket. RenewalPlan 1-n Renewal.
- License 1-n Delivery. KnowledgeSource 1-n KnowledgeChunk.

## 4.14 Constraints and indexes

- `Payment`: CHECK exactly one of orderId, renewalId, milestoneId; `transactionId` unique.
- `CartItem (cartId, demoProjectId)` unique; `Review (userId, demoProjectId)` unique.
- `Renewal (siteId, planId, periodStart)` unique; `ReminderLog (renewalId, daysBefore)` unique.
- Money columns: CHECK `>= 0`; `Order.total = subtotal - discount` enforced in service + CHECK.
- Partial unique: one active Quote per request: `UNIQUE (requestId) WHERE status = 'SENT'`.
- Cursor lists use composite indexes `(status, createdAt DESC, id)`.
- pgvector HNSW index on `KnowledgeChunk.embedding`; trigram index (P2) on DemoProject/Service title for search.

---
