# ResqueMyWeb: Analysis of the draft PDF

Source: `draft/Claude-ResqueMYweb-20261217-1731.pdf` (53 pages, Claude chat export, 2026-12-17).
Result of this analysis: `docs/resquemyweb/PRD_ResqueMyWeb_v3.md` (improved, complete PRD).

## সংক্ষেপে (Bangla summary)

- মূল আইডিয়া একদম ঠিক আছে, বদলানো হয়নি: Agency website (Services, Portfolio, Team, Demo Project বিক্রি + Add to Cart, Custom software order, পুরোনো software renew, bug/error fix, RAG chatbot)। আপনার tech stack-ও অপরিবর্তিত।
- সবচেয়ে বড় সমস্যা: PDF-এ **final ResqueMyWeb PRD-এর আসল লেখা নেই**। আছে শুধু Claude-এর summary আর একটা **অন্য project-এর (LegalEase, lawyer platform) demo PRD**। তাই chat থেকে সব requirement নিয়ে পুরো PRD নতুন করে লেখা হয়েছে (v3)।
- ১৮টা gap/ভুল পাওয়া গেছে (নিচে টেবিল)। সবচেয়ে জরুরি: demo project কিনলে customer আসলে কী পাবে (delivery/license), Payment কীভাবে Order আর Renewal দুটোর সাথে যুক্ত, BetterAuth + JWT-এর কাজ ভাগ, আর load balancer থাকলে cron job যেন একবারই চলে।

## 1. What the PDF contains

| Pages (approx.) | Content | Use |
|---|---|---|
| 1-15 | User's requirement chat with Claude (models, idea, stack, scalability, folder structure) | **Primary source** |
| 15-50 | "LegalEase" PRD (online lawyer-consultation platform) | Structure reference only. Not ResqueMyWeb content |
| 50-53 | Summaries of the ResqueMyWeb PRD v2.0, JWT flow, Business Logic Flow PNGs | Secondary source |

Noise: every user message was wrapped by a browser extension in a "search results" prompt (American Samoa, Samoa cookies, etc.). This is unrelated and ignored.

## 2. Main idea (kept unchanged)

ResqueMyWeb is a software and web agency website that:

1. Shows **Services** (software development, website, digital marketing, SEO, maintenance).
2. Shows **Portfolio** (real client work) and **Team** members.
3. Sells ready-made **Demo Projects** with **Add to Cart** and checkout. Payment models for **Stripe** and **SSLCommerz** now; keys after the domain is bought.
4. Takes **custom software orders** (request, quote, project, milestones).
5. **Renews** old software or websites (domain, hosting, maintenance, redesign).
6. Fixes **bugs and errors** (support tickets).
7. Has a **RAG chatbot** that answers questions about services, pricing, and demo projects.

Fixed stack (user: "kichu change kora lagbe na"): Node.js 20+, TypeScript, Express, PostgreSQL (Docker locally, Neon in production), Prisma 5 multi-file schema, Zod, BetterAuth, JWT (jsonwebtoken) + bcryptjs, Resend, Brevo, Sentry, Cloudflare (R2 + DNS/CDN), Multer, Docker. Scalability asks: reverse proxy, load balancer, cursor and offset pagination, sorting.

## 3. Findings and fixes

Severity: **H** = would cause a real bug, loss, or rework; **M** = gap that slows the build; **L** = polish.

| # | Sev | Finding | Fix in PRD v3 |
|---|---|---|---|
| 1 | H | The final ResqueMyWeb PRD text is not in the PDF; it exists only as a Claude artifact. | Full PRD rebuilt in the repo (Markdown + PDF), so it can't be lost. |
| 2 | H | LegalEase content can leak in (lawyers, Bar Council, Cloudinary, `legalease/` folders, 30-minute slots). | v3 uses only agency entities; Cloudflare R2 instead of Cloudinary. |
| 3 | H | Demo Project purchase has no delivery definition. What does the buyer receive? | `License` + `Delivery` model: source-code ZIP on R2 via signed URL (expiring, download limit), license key, optional paid setup or customization add-on. |
| 4 | H | `Payment` must belong to an Order **or** a Renewal (and milestones); unclear in the chat. | One `Payment` table with nullable `orderId` / `renewalId` / `milestoneId` and a CHECK that exactly one is set. |
| 5 | H | BetterAuth and JWT + bcryptjs overlap (two auth systems). User keeps both. | Clear split: BetterAuth = identity and session source of truth; bcryptjs plugged into BetterAuth's password hash/verify; JWT = short access token derived from a valid session for API calls. One login, one logout. |
| 6 | H | Load balancer + `node-cron` = reminder emails sent N times (one per instance). | Cron guarded by a Postgres advisory lock (or a separate worker container). Jobs idempotent via `ReminderLog` unique key. |
| 7 | H | Webhook safety not specified (Stripe signature, SSLCommerz IPN validation). | Only a verified webhook/IPN sets PAID; amount + currency compared; `WebhookEvent` unique id for idempotency. |
| 8 | M | Name mix: `Template` (first answer) vs `DemoProject` (later). | One name: `DemoProject`. |
| 9 | M | Cart `quantity` makes no sense for a digital product. | Quantity fixed to 1; unique `(cartId, demoProjectId)`; add-ons as separate lines. |
| 10 | M | Renewal only for sites built by the agency; user also wants to renew **old software** of new clients. | `ClientSite.builtByUs` flag; external sites onboarded via a Renewal/Rescue request + audit. |
| 11 | M | Bug fixes may be free (warranty) or paid; not defined. | Ticket has `warranty` flag; non-warranty ticket can be converted to a quote, then Order. |
| 12 | M | Currency undefined (BDT for SSLCommerz, USD for Stripe). | Money as integer minor units + `currency` (BDT, USD); price snapshot on every order line. |
| 13 | M | RAG: no data scope, embedding provider, guardrails, or cost limits. | Index only published public content; pgvector on Neon; provider behind an interface; rate limit, token cap, "talk to a human" lead capture, no customer data in prompts. |
| 14 | M | Brevo and Resend overlap. | Resend = transactional (OTP, invoice, reminders); Brevo = newsletter and marketing lists. Both kept. |
| 15 | M | "Cloudflare ^2.5.0" is not an R2 SDK; Multer local-disk fallback breaks behind a load balancer. | R2 via S3-compatible SDK; Multer memory storage; local disk only in development. |
| 16 | M | Sorting/filtering from query string can allow any column (injection of slow queries). | Whitelist sort fields per module; indexes listed; cursor uses `(createdAt, id)`. |
| 17 | L | Agency site itself needs SEO (the agency sells SEO). | SEO requirements: SSR frontend, slugs, meta fields on Service/Portfolio/DemoProject, sitemap, Blog as P2. |
| 18 | L | Spelling: "ResqueMyWeb" vs "RescueMyWeb". | Kept user's spelling **ResqueMyWeb**; open question Q1 (domain/brand check). |

Also added (small, no idea change): Testimonials, Lead/Contact + quote request, AuditLog, Coupon (P2), legal pages (refund policy for digital goods), success metrics, deployment checklist, phased roadmap.

## 4. Assumptions (confirm with the user)

See PRD v3 Appendix B. Main ones: refund policy for digital products, Stripe in USD and SSLCommerz in BDT, frontend = Next.js (separate app), warranty period 30 days, renewal reminders at 30/15/7/1 days.
