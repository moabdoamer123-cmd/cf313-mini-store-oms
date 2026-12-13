# Mini Store & Order Management System

**Course:** Software Engineering (`CF313`) — Level 3
**Project Type:** Integrated Software Engineering & Web Application Project
**Stack:** Next.js 16 · React 19 · TypeScript · Prisma 7 · PostgreSQL · Tailwind CSS 4

---

## 1. Project Overview

Many small retail stores still track products, stock levels, and customer orders manually or through disconnected records, which leads to stock mismatches, delayed order handling, and no reliable order history.

The **Mini Store & Order Management System** is a centralized web application that covers the full retail cycle: product catalog browsing, real-time inventory tracking, order placement and cancellation, order status management, and an AI-assisted analytics layer for the Store Admin.

Customers can browse and search products, check stock availability, place or cancel orders, and review their order history. The Store Admin can manage the catalog, adjust stock levels, process incoming orders, and read a KPI dashboard, demand forecasts, low-stock alerts, and an AI assistant — all computed directly from the application's own database.

---

## 2. Team Members

| No. | Student Name | Student ID | Department |
| :--- | :--- | :--- | :--- |
| 1 | Mohamed Abdelhamid Mohamed Amer | 24030144 | AI |
| 2 | Moatasem Mohamed Mostafa | 24030055 | AI |
| 3 | Youssef Wael Atef | 24030217 | AI |

---

## 3. Technology Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Next.js Server Actions on Node.js |
| Database | PostgreSQL with Prisma ORM 7 (`@prisma/adapter-pg`) |
| Authentication | `jose` signed JWT sessions, `bcryptjs` password hashing |
| Analytics / AI | In-database SQL analytics (KPIs, forecasting, alerts, recommendations, assistant) |
| Tooling | ESLint 10, `tsx` for migrations and seeding |

---

## 4. Functional Requirements

### Core Commerce

| ID | Requirement |
| :--- | :--- |
| FR-01 | User Authentication — customers and admin register and log in |
| FR-02 | Role-Based Login — separate CUSTOMER and ADMIN access |
| FR-03 | Browse & Search Products — catalog with category filtering |
| FR-04 | Check Stock Availability — live stock shown per product |
| FR-05 | Place Order — cart checkout into a persisted order |
| FR-06 | Automatic Stock Deduction — stock decremented atomically with the order |
| FR-07 | Cancel Order & Restore Stock — eligible orders only |
| FR-08 | View Order History — customer order list and current status |
| FR-09 | Manage Products (Admin) — add, update, discontinue, remove |
| FR-10 | Update Stock Levels (Admin) |
| FR-11 | Manage Orders (Admin) — PENDING, CONFIRMED, SHIPPED, CANCELLED |

### AI-Assisted Analytics

| ID | Requirement |
| :--- | :--- |
| FR-12 | AI KPI Dashboard — revenue, order volume, average order value, top products |
| FR-13 | Sales & Demand Forecasting |
| FR-14 | Low-Stock Alerts measured against forecast demand |
| FR-15 | Product Recommendations for customers |
| FR-16 | Admin AI Assistant — natural-language questions answered over store data |

---

## 5. Non-Functional Requirements

| ID | Category | Requirement |
| :--- | :--- | :--- |
| NFR-01 | Performance | Catalog search and stock queries under 2.0 s at up to 100 concurrent users |
| NFR-02 | Security | Passwords hashed before storage; product, stock and order-status writes restricted to authenticated admins |
| NFR-03 | Data Integrity | Order creation and stock deduction run in one atomic transaction — no partial orders, no negative stock |
| NFR-04 | Availability | At least 99.0% uptime during business hours with automated database backups |
| NFR-05 | Usability | A new customer can find a product and complete an order in fewer than 4 clicks |
| NFR-06 | Performance (AI) | KPI dashboard within 5.0 s; AI assistant answer within 10.0 s |
| NFR-07 | Accuracy & Transparency | Every AI output states the data period and calculation basis it used |
| NFR-08 | Data Isolation (AI) | Analytics reads through read-only queries and never writes business data |
| NFR-09 | Privacy (AI) | No customer personal data leaves the application database |

**NFR-06 partial evidence: database query timings.** Measured on a seeded dataset of 28,872 orders and 100,736 order items, every analytics query behind the KPI dashboard returned in under 80 ms; the slowest (product recommendations) took 76.5 ms. This covers the database layer only: it does not include dashboard rendering time, and it does not measure the AI assistant's 10.0 s target, which was not benchmarked.

---

## 6. Deliverables

| # | Deliverable | File |
| :--- | :--- | :--- |
| 1 | Project Proposal | `CF313_Software_Engineering_Project_Proposal.pdf` |
| 2 | Software Requirements Specification | `SRS_Mini_Store_Order_Management_System_v3.docx` |
| 3 | Context Diagram (Level 0 DFD) | `diagrams/01-context-diagram.png` |
| 4 | Level 1 Data Flow Diagram | `diagrams/02-level1-dfd.png` |
| 5 | Use Case Diagram | `diagrams/03-use-case-diagram.png` |
| 6 | Class Diagram | `diagrams/04-class-diagram.png` |
| 7 | Sequence Diagram | `diagrams/05-sequence-diagram.png` |
| 8 | Collaboration Diagram | `diagrams/06-collaboration-diagram.png` |
| 9 | Working application source | `src/`, `prisma/` |

---

## 7. Repository Structure

```text
.
├── README.md
├── SETUP.md
├── CF313_Software_Engineering_Project_Proposal.pdf
├── SRS_Mini_Store_Order_Management_System_v3.docx
├── diagrams/
│   ├── 01-context-diagram.png
│   ├── 02-level1-dfd.png
│   ├── 03-use-case-diagram.png
│   ├── 04-class-diagram.png
│   ├── 05-sequence-diagram.png
│   └── 06-collaboration-diagram.png
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── public/
└── src/
    ├── app/            # routes and server actions (auth, customer, admin)
    ├── components/     # client UI components
    └── lib/            # auth, orders, cart, analytics
```

---

## 8. Getting Started

Full local setup is in **[SETUP.md](SETUP.md)**. The short version:

```bash
npm install
cp .env.example .env        # then set DATABASE_URL
npm run db:migrate
npm run db:seed
npm run dev
```

Then open `http://localhost:3000`.

---

## 9. Academic Context

Developed as the Integrated Software Engineering & Web Application Project for `CF313`, covering requirements engineering, structured analysis (DFD, use case), object-oriented design (class, sequence, collaboration diagrams), and a working implementation of the analysed system.
