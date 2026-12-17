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
  D -- unpaid 60 min --> Y[Cron: Order CANCELLED]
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
  directUrl  = env("DIRECT_URL")        // migrations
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

# 5. Business Rules

## 5.1 Accounts and access
- BR-1 Email must be verified (OTP) before checkout, custom request, or ticket. Browsing and chatbot need no account.
- BR-2 One account per email (case-insensitive, trimmed). Google login links to an existing account with the same verified email.
- BR-3 Only SUPER_ADMIN can create, promote, or block ADMIN users. Nobody can change their own role or block themselves.
- BR-4 STAFF see only projects and tickets assigned to them; CUSTOMER sees only own records (ownership checked in the service layer, not only in routes).

## 5.2 Demo Projects and orders
- BR-5 Prices are snapshotted on OrderItem at checkout; later price changes never change old orders.
- BR-6 A demo can be bought again by the same user (new license), but cart allows it once per checkout.
- BR-7 Order becomes PAID only after a verified webhook/IPN with matching amount, currency, and order id. The redirect "success" page never marks anything paid.
- BR-8 Unpaid PENDING orders expire after 60 minutes (job), coupon usage released.
- BR-9 ARCHIVED demos are hidden from the store but existing buyers keep downloads and updates.
- BR-10 Download link: signed R2 URL, 15 min per click, max 5 downloads per Delivery, Delivery valid 7 days; customer can regenerate during the 1-year update period.

## 5.3 Refunds
- BR-11 Digital demo: refund only if not downloaded yet, or the product does not work as described and the agency cannot fix it within 7 days. `Assumption` (Q2)
- BR-12 Custom work: paid milestones that were delivered and approved are non-refundable; an unstarted paid milestone is refundable.
- BR-13 Refund revokes the License and Delivery links. Refund is executed through the original gateway; partial refunds allowed (admin only, reason required, audit logged).

## 5.4 Custom work
- BR-14 Only one Quote per request can be SENT at a time; a new version supersedes the old one.
- BR-15 Quote expires at `validUntil`; expired quotes cannot be accepted.
- BR-16 Sum of milestone amounts must equal the quote total.
- BR-17 Project is COMPLETED only after the last milestone is paid and the customer approves delivery (or 7 days pass without response after delivery).
- BR-18 Warranty: 30 days after project completion or demo purchase (bugs only, not new features). `Assumption` (Q4)

## 5.5 Renewals
- BR-19 Renewal reminders at 30, 15, 7, 1 days before due and on the due date (email + in-app); each reminder sent once (ReminderLog unique).
- BR-20 Grace period 7 days after due date; then status EXPIRED and admin is alerted (service suspension is a manual admin decision).
- BR-21 Paying a renewal extends the period from the old period end (not from payment date), so early payment never loses days.
- BR-22 External (not builtByUs) sites need a paid or free audit before a RenewalPlan can be attached.

## 5.6 Tickets
- BR-23 Ticket warranty flag is computed from linked order/project completion date + 30 days or an active MAINTENANCE/FULL_CARE renewal.
- BR-24 Customer reply on a RESOLVED ticket within 7 days reopens it; after 7 days it is CLOSED and a new ticket is needed.
- BR-25 SLA timer pauses while status is WAITING_CUSTOMER.

## 5.7 Chatbot
- BR-26 Chatbot never gives a price that is not in published content; when unsure it says so and offers "Talk to a human".
- BR-27 Chat transcripts are deleted after 90 days unless attached to a Lead.

# 6. API Endpoints

Base URL `/api/v1`. Auth: `Authorization: Bearer <access JWT>` (BetterAuth session cookie for the refresh call). Roles: P = public, C = customer, S = staff, A = admin, SA = super admin. All list endpoints accept `page`/`limit` (offset) **or** `cursor`/`limit` (cursor), plus `sort` (whitelisted fields, `-` prefix = desc) and module filters. `limit` max 100.

## 6.1 Auth (`/auth`)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /auth/register | P | Create account, send OTP |
| POST | /auth/verify-otp | P | Verify email |
| POST | /auth/resend-otp | P | Resend OTP (rate limited) |
| POST | /auth/login | P | Session + access JWT |
| POST | /auth/refresh | Session | New access JWT |
| POST | /auth/logout | C+ | Revoke session |
| POST | /auth/forgot-password | P | Email reset link |
| POST | /auth/reset-password | P | Set new password, revoke sessions |
| GET | /auth/me | C+ | Current user |
| PATCH | /auth/me | C+ | Update profile / avatar |
| POST | /auth/change-password | C+ | Change password |

## 6.2 Public content
| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | /services, /services/:slug | P | Services |
| GET | /portfolio, /portfolio/:slug | P | Portfolio |
| GET | /team | P | Team members |
| GET | /testimonials | P | Testimonials |
| GET | /faqs | P | FAQ |
| GET | /renewal-plans | P | Renewal plans |
| GET | /seo/sitemap | P | Slugs + updatedAt for sitemap |
| POST | /leads | P | Contact / quote request (captcha) |
| POST | /newsletter/subscribe | P | Brevo double opt-in |
| POST/PATCH/DELETE | /admin/services, /admin/portfolio, /admin/team, /admin/testimonials, /admin/faqs (+ /:id) | A | Content CRUD |

## 6.3 Demo Projects, Cart, Orders
| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | /demo-projects, /demo-projects/:slug | P | Store list (filter category, tech, price range; search) and detail |
| GET | /demo-projects/:slug/reviews | P | Approved reviews |
| POST | /demo-projects/:slug/reviews | C (buyer) | Add review |
| GET | /cart | C | Get cart |
| POST | /cart/items | C | Add demo (+ add-ons) |
| DELETE | /cart/items/:id | C | Remove line |
| POST | /cart/merge | C | Merge guest cart after login |
| POST | /checkout | C | Create PENDING order + gateway session (`gateway`: STRIPE or SSLCOMMERZ) |
| GET | /orders, /orders/:id | C | My orders |
| GET | /licenses | C | My licenses |
| POST | /licenses/:id/download | C | New signed download URL (counts limit) |
| POST/PATCH/DELETE | /admin/demo-projects (+ /:id, /:id/file, /:id/addons) | A | Manage store |
| GET/PATCH | /admin/orders, /admin/orders/:id | A | Manage orders |
| POST | /admin/orders/:id/refund | A | Refund (full/partial) |

## 6.4 Payments and webhooks
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /payments/stripe/webhook | Stripe (signature) | Raw body; checkout.session.completed, charge.refunded |
| POST | /payments/sslcommerz/ipn | SSLCommerz (validated via validation API) | Payment result |
| GET | /payments/sslcommerz/success, /fail, /cancel | P | Redirect to frontend only (no state change) |
| POST | /milestones/:id/pay, /renewals/:id/pay | C | Create gateway session |
| GET | /invoices, /invoices/:id/pdf | C | Invoices |
| GET | /admin/payments, /admin/invoices | A | Finance lists |

## 6.5 Custom work
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /custom-requests | C | New request (attachments) |
| GET | /custom-requests, /custom-requests/:id | C | My requests + quotes |
| POST | /quotes/:id/accept, /quotes/:id/reject | C | Decide quote |
| GET | /projects, /projects/:id | C/S | Projects (own / assigned) |
| POST | /projects/:id/updates | S | Post update + files |
| POST | /projects/:id/approve | C | Approve final delivery |
| GET/POST | /projects/:id/messages | C/S | Thread |
| GET/PATCH | /admin/custom-requests (+ /:id) | A | Review requests |
| POST | /admin/custom-requests/:id/quotes | A | Send quote version |
| PATCH | /admin/projects/:id | A | Assign staff, status, dates |
| POST | /admin/milestones/:id/override | A | Start without payment (reason) |

## 6.6 Renewal
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /renew-my-site | P/C | Old/external site renewal or rescue request |
| GET | /sites, /sites/:id | C | My sites + expiry dates |
| GET | /renewals | C | My renewals |
| POST/PATCH | /admin/sites (+ /:id) | A | Manage client sites |
| POST/PATCH | /admin/renewal-plans (+ /:id) | A | Plans |
| POST | /admin/renewals | A | Create renewal for a site |
| GET | /admin/renewals?dueWithin=30 | A | Due list |

## 6.7 Tickets
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /tickets | C | Open ticket (screenshots) |
| GET | /tickets, /tickets/:id | C/S | Own / assigned |
| POST | /tickets/:id/replies | C/S | Reply |
| PATCH | /tickets/:id/status | S/A | Change status |
| POST | /admin/tickets/:id/assign | A | Assign staff |
| POST | /admin/tickets/:id/convert-to-quote | A | Paid fix |

## 6.8 Chatbot
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /chat | P | Ask (sessionId, message); returns answer + sources |
| POST | /chat/:sessionId/handover | P | Create Lead with transcript |
| POST | /admin/knowledge | A | Upload knowledge doc |
| POST | /admin/knowledge/reindex | A | Rebuild index (job) |
| GET | /admin/chat-sessions | A | Review conversations |

## 6.9 Admin, users, system
| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | /admin/dashboard | A | KPIs |
| GET/PATCH | /admin/users (+ /:id, /:id/status) | A | Customers and staff |
| POST/PATCH | /admin/admins | SA | Manage admins |
| GET | /admin/leads | A | Leads (status NEW, CONTACTED, WON, LOST) |
| GET | /admin/audit-logs | A | Audit log |
| GET/PATCH | /admin/settings | SA | Tax, currency rates, chatbot cap, SLA |
| POST | /uploads | C+ | Generic upload (images/docs) -> FileAsset |
| GET | /notifications, PATCH /notifications/:id/read | C+ | In-app notifications |
| GET | /health, /ready | P | Liveness / readiness (DB check) |

# 7. Project Structure

```text
resquemyweb-api/
├── prisma/
│   ├── schema/                 # prismaSchemaFolder (multi-file)
│   │   ├── schema.prisma       # generator + datasource (+ pgvector extension)
│   │   ├── enums.prisma  user.prisma  content.prisma  demoProject.prisma  cart.prisma
│   │   ├── order.prisma  payment.prisma  customRequest.prisma  project.prisma  renewal.prisma
│   │   ├── ticket.prisma  lead.prisma  rag.prisma  system.prisma   # same list as 4.12
│   ├── migrations/
│   └── seed.ts                 # super admin from env, plans, demo content
├── src/
│   ├── app.ts                  # express app, middleware order
│   ├── server.ts               # http server, graceful shutdown
│   ├── worker.ts               # cron + queue jobs (separate process/container)
│   ├── config/                 # env (Zod-validated), prisma, logger, sentry
│   ├── middlewares/            # auth, role, validate, rateLimit, error, notFound, requestId, upload
│   ├── lib/                    # betterAuth.ts, jwt.ts, r2.ts, resend.ts, brevo.ts, pagination.ts, sort.ts, money.ts, lock.ts
│   ├── payments/               # gateway.interface.ts, stripe.gateway.ts, sslcommerz.gateway.ts, webhook.service.ts
│   ├── rag/                    # chunker.ts, embedder.interface.ts, retriever.ts, chat.service.ts
│   ├── jobs/                   # renewalReminders, expireOrders, slaCheck, reindex, cleanupChats
│   ├── modules/
│   │   ├── auth/  users/  services/  portfolio/  team/  testimonials/  faqs/  leads/
│   │   ├── demo-projects/  cart/  orders/  licenses/  reviews/
│   │   ├── custom-requests/  quotes/  projects/  milestones/  messages/
│   │   ├── sites/  renewal-plans/  renewals/  tickets/
│   │   ├── payments/  invoices/  refunds/  chat/  knowledge/  notifications/  admin/  uploads/
│   │   └── <module>/  {routes, controller, service, validation (Zod), types}.ts
│   ├── utils/                  # ApiError, catchAsync, sendResponse, slugify, numberSeq
│   └── emails/                 # React Email / HTML templates
├── tests/                      # unit + integration (supertest, test DB)
├── docker/                     # Dockerfile, nginx.conf
├── docker-compose.yml          # postgres(pgvector), api, worker, nginx (local)
├── .env.example
└── package.json
```

Layer rule: route -> validate (Zod) -> auth/role -> controller -> service (business rules, ownership, transactions) -> Prisma. Controllers never call Prisma directly.

# 8. Technical Specifications

## 8.1 Scalability (reverse proxy, load balancer, pagination, sorting)
- Nginx (or Cloudflare in front of Nginx) as reverse proxy: TLS, gzip/brotli, request size limit 25 MB, `X-Request-Id`, upstream to N API containers (round robin / least_conn). `app.set('trust proxy', 1)` for correct IPs.
- API is stateless: sessions in Postgres (BetterAuth), files in R2, no local disk. Any instance can serve any request.
- Rate limiting store shared across instances (Postgres table or Redis when added, P2); in-memory only in development.
- Jobs run in a separate `worker` process; every cron job takes a Postgres advisory lock (`pg_try_advisory_lock`) so only one instance runs it; jobs are idempotent.
- Pagination: offset (`page`, `limit`, returns `total`) for admin tables; cursor (`cursor` = base64 of `createdAt|id`) for public lists and feeds. Sort whitelist per module, default `-createdAt`.
- Database: Neon pooled connection string (`?pgbouncer=true`) for the API, direct URL for migrations; indexes per 4.14; `select` only needed fields; no N+1 (include/relations checked in review).
- Caching: Cloudflare CDN for images and public GET with `Cache-Control: public, max-age=60, stale-while-revalidate=300`; purge on publish.

## 8.2 Security
- Helmet, strict CORS (frontend origin only), cookies `HttpOnly`, `Secure`, `SameSite=Lax`; CSRF protection on cookie-auth endpoints.
- Passwords: bcryptjs cost 12 (via BetterAuth hash hook). JWT HS256 secret 32+ bytes, 15 min, contains `sub`, `role`, `sid`; checked against session revocation on sensitive actions.
- Zod validation on body, params, query; Prisma parameterized queries; HTML sanitized for rich text.
- Webhooks: Stripe signature with raw body; SSLCommerz IPN re-validated through the validation API; `WebhookEvent` unique id; amount/currency/order checks.
- Uploads: MIME + magic-byte check, size limits (images 5 MB, docs 20 MB, deliverables 500 MB via presigned direct upload to R2), random keys, private bucket for deliverables.
- Cloudflare WAF + bot protection on /auth, /leads, /chat; Turnstile captcha on public forms.
- AuditLog for all admin writes (actor, action, entity, before/after diff, IP).
- Secrets only in env / secret manager; never logged (pino redact).

## 8.3 RAG
- Embedding and chat model behind interfaces (`Embedder`, `ChatModel`) so the provider can change without schema change (vector size fixed at 768; changing size = re-index migration).
- Retrieval: cosine similarity top-k 5, threshold 0.75, metadata filter `published = true`.
- Prompt: system rules (only context, cite sources, no prices outside context, refuse private data), context chunks, last 6 messages.
- Cost control: per-IP rate limit, max 500 output tokens, monthly cap in Settings; when reached, chatbot shows contact form.

## 8.4 File uploads
- Multer memory storage -> validation -> stream to R2 (S3-compatible `@aws-sdk/client-s3`) -> FileAsset row (key, mime, size, owner, visibility).
- Public images served through Cloudflare CDN; private files only through short signed URLs after ownership check.
- Large deliverables: admin gets a presigned PUT URL, uploads directly to R2, then confirms.

## 8.5 Observability and reliability
- pino JSON logs with requestId; Sentry for errors and performance (API, worker, frontend); `/health` and `/ready` for the load balancer.
- Graceful shutdown (stop accepting, finish in-flight, close Prisma).
- Neon point-in-time restore + daily logical backup to R2; monthly restore test.

# 9. Environment Variables

`.env.example` (values are placeholders; real values only in the secret manager):

| Variable | Example / note |
|---|---|
| NODE_ENV | development / production |
| PORT | 5000 |
| APP_URL / FRONTEND_URL | https://api.resquemyweb.com / https://resquemyweb.com |
| DATABASE_URL | Neon pooled URL (`?pgbouncer=true&connection_limit=5`); local Docker URL in dev |
| DIRECT_URL | Neon direct URL (migrations) |
| BETTER_AUTH_SECRET / BETTER_AUTH_URL | 32+ byte secret / API URL |
| JWT_ACCESS_SECRET / JWT_ACCESS_EXPIRES | `<SECRET>` / 15m |
| BCRYPT_SALT_ROUNDS | 12 |
| GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET | optional (P2) |
| SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD | seed only |
| RESEND_API_KEY / MAIL_FROM | transactional email |
| BREVO_API_KEY / BREVO_LIST_ID | newsletter |
| R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY | Cloudflare R2 |
| R2_PUBLIC_BUCKET / R2_PRIVATE_BUCKET / R2_PUBLIC_URL | buckets + CDN domain |
| STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET | test keys until domain is live |
| SSLCZ_STORE_ID / SSLCZ_STORE_PASSWORD / SSLCZ_IS_LIVE | sandbox until domain is live |
| AI_PROVIDER / AI_API_KEY / EMBEDDING_MODEL / CHAT_MODEL | RAG provider (behind interface) |
| TURNSTILE_SECRET | captcha |
| SENTRY_DSN / SENTRY_ENVIRONMENT | monitoring |
| CORS_ORIGINS | comma list |
| LOG_LEVEL | info |

All variables are validated at boot with a Zod schema; the app refuses to start if any required one is missing.

# 10. Dependencies

| Area | Packages |
|---|---|
| Core | express, typescript, tsx (dev), zod, dotenv, cors, helmet, compression, cookie-parser |
| DB | prisma, @prisma/client (5.x, `prismaSchemaFolder` preview feature), pgvector (Postgres extension) |
| Auth | better-auth, jsonwebtoken, bcryptjs |
| Payments | stripe, SSLCommerz via REST (`sslcommerz-lts` or fetch) |
| Files | multer, @aws-sdk/client-s3, @aws-sdk/s3-request-presigner, file-type |
| Email | resend, @getbrevo/brevo, @react-email/components (templates) |
| Jobs | node-cron (in worker process, advisory lock) |
| Security | express-rate-limit (+ shared store), sanitize-html |
| Docs/PDF | pdfkit (invoices), swagger-ui-express + zod-to-openapi |
| Observability | @sentry/node, pino, pino-http |
| Testing | vitest, supertest, @faker-js/faker |
| Tooling | eslint, prettier, husky + lint-staged |
| Infra | Docker, docker-compose, Nginx, Cloudflare (DNS, CDN, WAF, R2) |

# 11. Business Logic Rules (implementation)

1. **Money**: integers in minor units; `money.ts` helpers only; never floats. Currency stored on every money row.
2. **Transactions**: checkout (order + items + coupon use), payment confirmation (payment + order status + license + delivery + invoice), quote acceptance (order + project + milestones) run in one Prisma `$transaction`.
3. **Idempotency**: webhooks keyed by provider event id; `POST /checkout` accepts `Idempotency-Key` header; jobs use unique log rows.
4. **Status changes** only through service functions that check the allowed transition table (section 3.6); invalid transition = 409.
5. **Numbers**: order `RMW-ORD-2026-000123`, invoice `RMW-INV-2026-000123`, ticket `RMW-T-000123` from a Postgres sequence (no gaps under concurrency).
6. **Soft delete** for content and users (`deletedAt`); money and audit rows are never deleted.
7. **Ownership** checked in services: `where: { id, userId }` for customers; staff via assignment.
8. **Notifications** are created after the transaction commits (outbox table processed by the worker), so emails never go out for rolled-back actions.
9. **RAG sync**: publish/update/unpublish of indexed content enqueues a reindex job for that source; checksum skips unchanged content.
10. **Gateway selection**: currency BDT -> SSLCommerz, USD -> Stripe; both implement `PaymentGateway { createSession, verify, refund }`.

# 12. Response Format

Success:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demo projects retrieved",
  "meta": { "page": 1, "limit": 12, "total": 48, "totalPages": 4 },
  "data": [ ]
}
```
Cursor lists return `"meta": { "limit": 12, "nextCursor": "MjAyNi0xMi0xOHxja...", "hasMore": true }`.

Error:
```json
{
  "success": false,
  "statusCode": 422,
  "message": "Validation failed",
  "errorCode": "VALIDATION_ERROR",
  "errors": [ { "path": "email", "message": "Invalid email" } ],
  "requestId": "b1f4..."
}
```
Error codes: VALIDATION_ERROR (422), UNAUTHORIZED (401), FORBIDDEN (403), NOT_FOUND (404), CONFLICT / INVALID_TRANSITION (409), RATE_LIMITED (429), PAYMENT_FAILED (402), INTERNAL (500, stack only outside production).

# 13. Deployment Checklist

- [ ] Domain bought, DNS on Cloudflare, SSL Full (strict), WAF + bot rules on /auth, /leads, /chat.
- [ ] Neon project (production + preview branches), `vector` extension enabled, pooled + direct URLs set.
- [ ] `prisma migrate deploy` in CI before new containers start; seed super admin once.
- [ ] R2 buckets (public + private), CORS for presigned uploads, CDN domain for public bucket.
- [ ] Resend domain verified (SPF, DKIM, DMARC); Brevo list + double opt-in template.
- [ ] Stripe live keys + webhook endpoint + secret; SSLCommerz live store + IPN URL; test one real low-value payment each and refund it.
- [ ] Docker images built in CI (GitHub Actions), tagged by commit; api x2+, worker x1, Nginx in front; health checks wired.
- [ ] Sentry DSNs (api, worker, frontend), release tags, alerts for error spikes and failed jobs.
- [ ] Backups: Neon PITR on, daily dump to R2, restore test done.
- [ ] Legal pages live: Terms, Privacy, Refund Policy, License terms for demo projects.
- [ ] Lighthouse SEO over 90, sitemap submitted to Google Search Console.
- [ ] Load test public list endpoints (k6) at 10x expected traffic; p95 under 300 ms.

# 14. Roadmap and Future Considerations

| Phase | Scope |
|---|---|
| **Phase 1 (MVP)** | Auth, public content (services, portfolio, team, testimonials, leads), Demo Projects + cart + checkout (Stripe + SSLCommerz sandbox -> live), licenses/downloads, custom requests + quotes + projects + milestones, renewals + reminders, tickets, dashboards, invoices |
| **Phase 2** | RAG chatbot live, Google login, coupons, blog (SEO), reviews moderation tools, encrypted credential vault, Redis for rate limit/cache, Bangla UI |
| **Phase 3** | Subscription auto-renew (Stripe subscriptions), affiliate program, client mobile app, live chat with staff, advanced analytics, multi-currency pricing rules |

Future considerations: move jobs to a queue (BullMQ + Redis) when volume grows; read replicas on Neon for reports; split chatbot into its own service if traffic is high.

---

# Appendix A: Changes from v2.0

1. Full PRD stored in the repo (Markdown + PDF) instead of only a chat artifact.
2. All LegalEase leftovers removed; Cloudinary replaced with Cloudflare R2.
3. Demo Project delivery defined: License + Delivery (signed, limited downloads, 1-year updates).
4. Single Payment table for orders, milestones, and renewals with a CHECK constraint.
5. Clear BetterAuth + JWT + bcryptjs roles (one login system).
6. Cron safe behind a load balancer (worker process + advisory lock + idempotent logs).
7. Verified webhooks/IPN only; idempotent WebhookEvent.
8. One name `DemoProject`; cart quantity fixed to 1; add-ons.
9. Renewal for external/old software (`builtByUs`, Renew My Site form, audit).
10. Warranty vs paid bug fixes; ticket -> quote conversion; SLA.
11. Money as integer minor units with BDT/USD.
12. RAG scope, guardrails, cost cap, pgvector index.
13. Resend vs Brevo split; R2 via S3 SDK; memory uploads.
14. Sort whitelist and indexes; SEO requirements; testimonials, leads, audit log, deployment checklist, roadmap.

# Appendix B: Open questions

| # | Question | Default used in this PRD |
|---|---|---|
| Q1 | Brand spelling: "ResqueMyWeb" or "RescueMyWeb"? (domain availability) | ResqueMyWeb |
| Q2 | Refund policy for digital demo projects? | Refund only before download, or if not fixable in 7 days |
| Q3 | Stripe in USD and SSLCommerz in BDT, or both currencies on both? | Stripe USD, SSLCommerz BDT |
| Q4 | Warranty length for custom projects and demos? | 30 days |
| Q5 | Renewal reminder days? | 30, 15, 7, 1, and due date |
| Q6 | Which AI provider for the RAG chatbot (embeddings + chat)? | Behind interface; 768-dim embeddings |
| Q7 | Is the frontend Next.js (separate repo)? | Yes, separate Next.js app |
| Q8 | VAT/tax on invoices? | 0% default, configurable |
