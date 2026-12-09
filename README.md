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

   The seed script creates 20 products, one Store Admin, and two Customers. Seed account emails are `admin@ministore.local`, `customer1@ministore.local`, and `customer2@ministore.local`; their password values come from the corresponding `.env` variables and are stored as bcrypt hashes. Re-running the script updates these sample records without deleting data.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

Customers can register with their full name, email, password, phone number, and shipping address. Both roles use the sign-in form; account roles are determined by their `Customer` or `Admin` subtype. Sessions are signed, seven-day HTTP-only cookies, and role-protected pages redirect users to their own portal.

## Database model

`User` is the shared identity record, with `Customer` and `Admin` represented by one-to-one subtype tables. Product categories support the SRS catalog and recommendation requirements. Analytics outputs are read-only TypeScript result types and are not persisted.

## Validation

```bash
npx prisma validate
npm run lint
npm run build
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
