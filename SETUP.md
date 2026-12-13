# Mini Store & Order Management System

CF313 course project built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a PostgreSQL database named `mini_store` and copy `.env.example` to `.env`. Set `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 bytes, and three distinct seed passwords. Generate a session secret with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

3. Apply the Prisma migration and generate the client:

   ```bash
   npm run db:migrate -- --name init
   npm run db:generate
   ```

4. Insert or update the sample data:

   ```bash
   npm run db:seed
   ```

   The normal seed creates 20 products, one Store Admin, 70 Customers, and 360 deterministic demo orders spread across the previous six months. It keeps the existing admin and renames the original `customer1`/`customer2` accounts to Nadia Hassan and Omar Khaled, adds fixed `demo-customer-001` through `demo-customer-068` accounts with realistic names, and gives the first 10 demo customers heavy repeat-buyer behaviour. The remaining customers place a few orders each. Demo orders use fixed `demo-order-*` identifiers and are idempotent. They contain 1–4 items each, with mostly `SHIPPED` status (the existing enum's delivered/completed state), some `CANCELLED`, `CONFIRMED`, and `PENDING` orders. Seed account passwords are stored as bcrypt hashes. Re-running the normal seed preserves existing products and accounts instead of overwriting them, and it never deletes existing data. Optional demo-customer logins use `SEED_DEMO_CUSTOMER_PASSWORD`, defaulting to `DemoCustomer123!`.

   The normal seed keeps 20 healthy seeded products and assigns low stock to Rice, Pasta, Milk, and Bread so these four products demonstrate low-stock alerts. Re-running the seed restores those stock values deterministically.

   For large-volume performance testing, set `SEED_SCALE=100000` before running the seed:

   ```powershell
   $env:SEED_SCALE="100000"
   npm run db:seed
   ```

   `SEED_SCALE` means the number of additional large-volume demo order-item rows to generate. The large-volume mode is off by default and adds fixed `demo-order-large-*` orders to the 360 demo orders the normal seed creates (10 demo customers with 12 orders each and the other 60 with 4 each). No existing products, accounts, or demo orders are deleted.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

Customers can register with their full name, email, password, phone number, and shipping address. Both roles use the sign-in form; account roles are determined by their `Customer` or `Admin` subtype. Sessions are signed, seven-day HTTP-only cookies, and role-protected pages redirect users to their own portal.

The public product catalog is available at `/catalog`. Search by product name, filter by category, and view current stock on catalog and product detail pages.

Customers can add products to the browser-stored cart and place orders from `/cart`. Checkout checks and deducts stock and creates the order and its items in one database transaction. A customer can cancel a pending order from its confirmation page; cancellation restores the ordered quantities in the same transaction as the status change. Customers can review their order history, while admins can manage product details and inventory and update order statuses. Discontinued products are hidden from customers without deleting order history.

Admins can review the KPI dashboard at `/admin/analytics`. It provides a selectable date range (defaulting to the last 30 days in `Africa/Cairo` time), excludes cancelled orders, and shows total revenue, order count, average order value, separate top-10 customer rankings by order count and spend, and top-10 products by quantity sold. KPI results use read-only SQL aggregates; the dashboard displays the date period and calculation basis for each result.

Admins can review per-product demand forecasts at `/admin/forecasts`. The 7-day and 30-day forecasts use the preceding 28 complete calendar days in `Africa/Cairo` time, exclude cancelled orders, and round forecast units up. Forecasts are read-only SQL aggregates and show their calculation period and basis beside current stock.

Admins can review low-stock alerts at `/admin/low-stock`. Active products at or below their 7-day forecast are ordered by largest demand shortfall. The suggested restock quantity is `max(0, 2 × forecast demand − current stock)`; discontinued products are excluded.

Product detail pages show co-purchase recommendations, while the cart shows co-purchase recommendations for its current items and globally most-purchased products when empty. The top five in-stock, active products are ranked by co-purchase order count (or all-history non-CANCELLED units sold for an empty cart); for signed-in customers, their distinct non-CANCELLED orders containing a candidate's category break ties. Products already in the cart are excluded. Each recommendation shows its historical data period and calculation basis.

Admins can ask supported business questions at `/admin/assistant`. The assistant uses fixed, parameterized, read-only SQL queries for customer rankings, best-selling products, revenue/order count, and average order value; it excludes CANCELLED orders and accepts “this month” or an explicit `YYYY-MM-DD to YYYY-MM-DD` range. Questions without a period use all available non-CANCELLED order history. Each answer includes its date period, figures, and calculation basis; unsupported questions receive a clear message. No external AI service is called.

## Database model

`User` is the shared identity record, with `Customer` and `Admin` represented by one-to-one subtype tables. Product categories support the SRS catalog and recommendation requirements. The approved `isDiscontinued` flag soft-retires products while preserving order-item references. Analytics outputs are read-only TypeScript result types and are not persisted.

## Validation

```bash
npx prisma validate
npm run lint
npm run build
```
