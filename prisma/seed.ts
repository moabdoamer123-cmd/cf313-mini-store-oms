import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

function requireEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set before seeding.`);
  }
  return value;
}

const connectionString = requireEnvironmentVariable("DATABASE_URL");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const products = [
  { productId: "seed-product-001", name: "Rice", category: "Pantry", price: "4.99", stockQuantity: 60 },
  { productId: "seed-product-002", name: "Pasta", category: "Pantry", price: "2.49", stockQuantity: 45 },
  { productId: "seed-product-003", name: "Flour", category: "Pantry", price: "3.29", stockQuantity: 35 },
  { productId: "seed-product-004", name: "Sugar", category: "Pantry", price: "2.19", stockQuantity: 40 },
  { productId: "seed-product-005", name: "Cooking Oil", category: "Pantry", price: "6.79", stockQuantity: 25 },
  { productId: "seed-product-006", name: "Black Tea", category: "Beverages", price: "5.49", stockQuantity: 30 },
  { productId: "seed-product-007", name: "Ground Coffee", category: "Beverages", price: "8.99", stockQuantity: 20 },
  { productId: "seed-product-008", name: "Milk", category: "Dairy", price: "2.99", stockQuantity: 24 },
  { productId: "seed-product-009", name: "Yogurt", category: "Dairy", price: "1.49", stockQuantity: 32 },
  { productId: "seed-product-010", name: "Cheddar Cheese", category: "Dairy", price: "5.99", stockQuantity: 18 },
  { productId: "seed-product-011", name: "Bread", category: "Bakery", price: "2.79", stockQuantity: 28 },
  { productId: "seed-product-012", name: "Eggs", category: "Dairy", price: "4.25", stockQuantity: 36 },
  { productId: "seed-product-013", name: "Canned Tuna", category: "Pantry", price: "3.59", stockQuantity: 27 },
  { productId: "seed-product-014", name: "Baked Beans", category: "Pantry", price: "1.89", stockQuantity: 42 },
  { productId: "seed-product-015", name: "Tomatoes", category: "Produce", price: "2.39", stockQuantity: 22 },
  { productId: "seed-product-016", name: "Apples", category: "Produce", price: "3.99", stockQuantity: 26 },
  { productId: "seed-product-017", name: "Bananas", category: "Produce", price: "1.69", stockQuantity: 34 },
  { productId: "seed-product-018", name: "Chicken Breast", category: "Meat", price: "9.49", stockQuantity: 16 },
  { productId: "seed-product-019", name: "Dish Soap", category: "Household", price: "3.49", stockQuantity: 19 },
  { productId: "seed-product-020", name: "Shampoo", category: "Household", price: "6.29", stockQuantity: 14 },
];

const users = [
  {
    email: "admin@ministore.local",
    name: "Store Admin",
    adminCode: "DEMO-ADMIN-001",
    password: requireEnvironmentVariable("SEED_ADMIN_PASSWORD"),
    role: "admin",
  },
  {
    email: "customer1@ministore.local",
    name: "Sample Customer One",
    phone: "000-000-0001",
    shippingAddress: "Sample Address One",
    password: requireEnvironmentVariable("SEED_CUSTOMER_ONE_PASSWORD"),
    role: "customer",
  },
  {
    email: "customer2@ministore.local",
    name: "Sample Customer Two",
    phone: "000-000-0002",
    shippingAddress: "Sample Address Two",
    password: requireEnvironmentVariable("SEED_CUSTOMER_TWO_PASSWORD"),
    role: "customer",
  },
] as const;

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    hash(password, 12, (error, encodedPassword) => {
      if (error) {
        reject(error);
      } else if (!encodedPassword) {
        reject(new Error("Password hashing returned no result."));
      } else {
        resolve(encodedPassword);
      }
    });
  });
}

async function main() {
  const seededUsers = await Promise.all(
    users.map(async (user) => ({
      ...user,
      passwordHash: await hashPassword(user.password),
    })),
  );

  await prisma.$transaction(async (transaction) => {
    for (const product of products) {
      await transaction.product.upsert({
        where: { productId: product.productId },
        update: {
          name: product.name,
          category: product.category,
          price: product.price,
          stockQuantity: product.stockQuantity,
        },
        create: product,
      });
    }

    for (const user of seededUsers) {
      const account = await transaction.user.upsert({
        where: { email: user.email },
        update: { name: user.name, password: user.passwordHash },
        create: { email: user.email, name: user.name, password: user.passwordHash },
      });

      if (user.role === "admin") {
        await transaction.admin.upsert({
          where: { userId: account.userId },
          update: { adminCode: user.adminCode },
          create: { userId: account.userId, adminCode: user.adminCode },
        });
      } else {
        await transaction.customer.upsert({
          where: { userId: account.userId },
          update: { phone: user.phone, shippingAddress: user.shippingAddress },
          create: {
            userId: account.userId,
            phone: user.phone,
            shippingAddress: user.shippingAddress,
          },
        });
      }
    }
  });
}

main()
  .catch((error: unknown) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
