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
  { productId: "seed-product-001", name: "Rice", category: "Pantry", price: "4.99", stockQuantity: 0 },
  { productId: "seed-product-002", name: "Pasta", category: "Pantry", price: "2.49", stockQuantity: 1 },
  { productId: "seed-product-003", name: "Flour", category: "Pantry", price: "3.29", stockQuantity: 35 },
  { productId: "seed-product-004", name: "Sugar", category: "Pantry", price: "2.19", stockQuantity: 40 },
  { productId: "seed-product-005", name: "Cooking Oil", category: "Pantry", price: "6.79", stockQuantity: 25 },
  { productId: "seed-product-006", name: "Black Tea", category: "Beverages", price: "5.49", stockQuantity: 30 },
  { productId: "seed-product-007", name: "Ground Coffee", category: "Beverages", price: "8.99", stockQuantity: 20 },
  { productId: "seed-product-008", name: "Milk", category: "Dairy", price: "2.99", stockQuantity: 1 },
  { productId: "seed-product-009", name: "Yogurt", category: "Dairy", price: "1.49", stockQuantity: 32 },
  { productId: "seed-product-010", name: "Cheddar Cheese", category: "Dairy", price: "5.99", stockQuantity: 18 },
  { productId: "seed-product-011", name: "Bread", category: "Bakery", price: "2.79", stockQuantity: 1 },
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
    name: "Nadia Hassan",
    phone: "000-000-0001",
    shippingAddress: "Sample Address One",
    password: requireEnvironmentVariable("SEED_CUSTOMER_ONE_PASSWORD"),
    role: "customer",
  },
  {
    email: "customer2@ministore.local",
    name: "Omar Khaled",
    phone: "000-000-0002",
    shippingAddress: "Sample Address Two",
    password: requireEnvironmentVariable("SEED_CUSTOMER_TWO_PASSWORD"),
    role: "customer",
  },
] as const;

const demoCustomerPassword =
  process.env.SEED_DEMO_CUSTOMER_PASSWORD?.trim() ||
  "DemoCustomer123!";

const demoCustomerNames = [
  "Lina Samir",
  "Youssef Adel",
  "Mariam Nabil",
  "Ahmed Salem",
  "Sara Fouad",
  "Karim Hossam",
  "Nour El-Sayed",
  "Hana Mostafa",
  "Omar Farouk",
  "Dina Magdy",
  "Malak Ibrahim",
  "Seif Mahmoud",
  "Farida Tarek",
  "Adam Yehia",
  "Jana Atef",
  "Tamer Gamal",
  "Habiba Sami",
  "Mazen Essam",
  "Reem Wagdy",
  "Khaled Sherif",
  "Laila Emad",
  "Bassem Ali",
  "Nadine Omar",
  "Rami Hassan",
  "Maya Ashraf",
  "Aly Reda",
  "Salma Fathy",
  "Yassin Nader",
  "Rawan Kamal",
  "Moataz Said",
  "Gehad Mourad",
  "Wael Khalil",
  "Nada Helmy",
  "Sherif Anwar",
  "Hagar Zaki",
  "Ibrahim Ayman",
  "Marwa Lotfy",
  "Hazem Salah",
  "Tasnim Raouf",
  "Mahmoud Sabry",
  "Huda Adel",
  "Ayman Fouad",
  "Lobna Shawky",
  "Mostafa Sameh",
  "Dalia Kareem",
  "Amr Naguib",
  "Nourhan Said",
  "Hisham Ramadan",
  "Merna Walid",
  "Kareem Osama",
  "Yara Hesham",
  "Tarek Aziz",
  "Ingy Mansour",
  "Mohamed Ezz",
  "Rana Samy",
  "Hassan Amin",
  "Aya Mustafa",
  "Ehab Bahaa",
  "Doha Adel",
  "Sami Rizk",
  "Mennatallah Hani",
  "Bassant Emad",
  "Ziad Hassan",
  "Mai Ibrahim",
  "Fady Nabil",
  "Heba Salah",
  "Omar Shawkat",
  "Noha Tarek",
];

const demoCustomers = Array.from({ length: 68 }, (_, index) => {
  const number = index + 1;
  return {
    email: `demo-customer-${number.toString().padStart(3, "0")}@ministore.local`,
    name: demoCustomerNames[index],
    phone: `555-010-${number.toString().padStart(3, "0")}`,
    shippingAddress: `${number} Demo Avenue`,
    password: demoCustomerPassword,
    role: "customer" as const,
  };
});

const allUsers = [...users, ...demoCustomers];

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
    allUsers.map(async (user) => ({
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
          update: {},
          create: { userId: account.userId, adminCode: user.adminCode },
        });
      } else {
        await transaction.customer.upsert({
          where: { userId: account.userId },
          update: {
            phone: user.phone,
            shippingAddress: user.shippingAddress,
          },
          create: {
            userId: account.userId,
            phone: user.phone,
            shippingAddress: user.shippingAddress,
          },
        });
      }
    }
  });

  await seedDemoOrders();
}

type SeedStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "CANCELLED";

interface SeedProduct {
  productId: string;
  name: string;
  category: string;
  price: { toString(): string };
}

function seededStatus(random: () => number): SeedStatus {
  const value = random();
  if (value < 0.75) {
    return "SHIPPED";
  }
  if (value < 0.85) {
    return "CANCELLED";
  }
  if (value < 0.93) {
    return "CONFIRMED";
  }
  return "PENDING";
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
}

function priceInCents(price: { toString(): string }): number {
  const [whole, fraction = ""] = price.toString().split(".");
  const paddedFraction = `${fraction}00`.slice(0, 2);
  const cents = Number(`${whole}${paddedFraction}`);
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new Error(`Invalid seeded product price: ${price.toString()}`);
  }
  return cents;
}

function centsAsDecimal(cents: number): string {
  const whole = Math.floor(cents / 100);
  const fraction = (cents % 100).toString().padStart(2, "0");
  return `${whole}.${fraction}`;
}

function getSeedScale(): number | null {
  const rawValue = process.env.SEED_SCALE?.trim();
  if (!rawValue) {
    return null;
  }

  const scale = Number(rawValue);
  if (
    !Number.isSafeInteger(scale) ||
    scale < 1
  ) {
    throw new Error("SEED_SCALE must be a positive integer order-item target.");
  }
  return scale;
}

async function seedDemoOrders(): Promise<void> {
  const customers = await prisma.customer.findMany({
    where: {
      user: {
        email: {
          in: [
            "customer1@ministore.local",
            "customer2@ministore.local",
            ...demoCustomers.map((customer) => customer.email),
          ],
        },
      },
    },
    select: {
      userId: true,
      user: { select: { email: true } },
    },
  });
  const allSeededProducts = await prisma.product.findMany({
    where: {
      productId: { startsWith: "seed-product-" },
    },
    select: {
      productId: true,
      name: true,
      category: true,
      price: true,
      isDiscontinued: true,
    },
  });

  const availableProducts = allSeededProducts.filter(
    (product) => !product.isDiscontinued,
  );
  if (customers.length !== 70) {
    throw new Error("The demo customers were not found after seeding.");
  }
  if (availableProducts.length === 0) {
    throw new Error("No active seeded products are available for demo orders.");
  }

  const random = seededRandom(31337);
  const now = new Date();
  const earliest = new Date(now);
  earliest.setUTCMonth(earliest.getUTCMonth() - 6);
  const seedStart = earliest.getTime();
  const seedWindowMs = Math.max(1, now.getTime() - seedStart);

  const createNormalDemoOrders = async () => {
    const orderRows: Array<{
      orderId: string;
      orderDate: Date;
      status: SeedStatus;
      totalAmount: string;
      customerId: string;
    }> = [];
    const itemRows: Array<{
      orderId: string;
      productId: string;
      quantity: number;
      unitPrice: string;
    }> = [];

    const orderedCustomers = [...customers].sort((left, right) =>
      left.user.email.localeCompare(right.user.email),
    );
    const heavyEmails = new Set(
      demoCustomers.slice(0, 10).map((customer) => customer.email),
    );
    const categories = [...new Set(availableProducts.map((product) => product.category))];
    const customerTargets = orderedCustomers.map((customer, customerIndex) => ({
      ...customer,
      orderTarget: heavyEmails.has(customer.user.email) ? 12 : 4,
      preferredCategory:
        categories[customerIndex % categories.length],
    }));

    let orderIndex = 0;
    for (const customer of customerTargets) {
      for (
        let customerOrderIndex = 0;
        customerOrderIndex < customer.orderTarget;
        customerOrderIndex += 1
      ) {
        orderIndex += 1;
        const orderId = `demo-order-${orderIndex.toString().padStart(4, "0")}`;
        const itemCount = 1 + Math.floor(random() * 4);
        const status = seededStatus(random);
        let orderTimestamp: number;
        if (random() < 0.7) {
          const recentWindowStart =
            now.getTime() - 60 * 24 * 60 * 60 * 1000;
          orderTimestamp =
            recentWindowStart +
            Math.floor(
              random() * Math.max(1, now.getTime() - recentWindowStart),
            );
        } else {
          orderTimestamp =
            seedStart + Math.floor(random() * seedWindowMs);
        }
        const orderDate = new Date(orderTimestamp);
        const chosenProductIds = new Set<string>();
        let totalCents = 0;

        while (chosenProductIds.size < itemCount) {
          let product =
            availableProducts[
              Math.floor(random() * availableProducts.length)
            ];
          if (
            random() < 0.65 &&
            availableProducts.some(
              (candidate) =>
                candidate.category === customer.preferredCategory,
            )
          ) {
            const preferredProducts = availableProducts.filter(
              (candidate) =>
                candidate.category === customer.preferredCategory,
            );
            product =
              preferredProducts[
                Math.floor(random() * preferredProducts.length)
              ];
          }
          if (chosenProductIds.has(product.productId)) {
            continue;
          }
          chosenProductIds.add(product.productId);

          const quantity = 1 + Math.floor(random() * 4);
          const cents = priceInCents(product.price);
          totalCents += cents * quantity;
          itemRows.push({
            orderId,
            productId: product.productId,
            quantity,
            unitPrice: centsAsDecimal(cents),
          });
        }

        orderRows.push({
          orderId,
          orderDate,
          status,
          totalAmount: centsAsDecimal(totalCents),
          customerId: customer.userId,
        });
      }
    }

    await prisma.$transaction(async (transaction) => {
      for (const order of orderRows) {
        await transaction.order.upsert({
          where: { orderId: order.orderId },
          update: {
            orderDate: order.orderDate,
            status: order.status,
            totalAmount: order.totalAmount,
            customerId: order.customerId,
          },
          create: order,
        });
      }

      for (const order of orderRows) {
        const expectedItems = itemRows.filter(
          (item) => item.orderId === order.orderId,
        );
        await transaction.orderItem.deleteMany({
          where: { orderId: order.orderId },
        });
        await transaction.orderItem.createMany({
          data: expectedItems,
        });
      }
    });
  };

  await createNormalDemoOrders();

  const targetItemCount = getSeedScale();
  if (targetItemCount) {
    await createLargeDemoOrders({
      targetItemCount,
      customers,
      availableProducts,
      earliest,
      now,
    });
  }

  const [userCount, customerCount, adminCount, productCount, orderCount, orderItemCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.customer.count(),
      prisma.admin.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.orderItem.count(),
    ]);

  console.log(
    [
      "Seed complete.",
      `Users: ${userCount}`,
      `Customers: ${customerCount}`,
      `Admins: ${adminCount}`,
      `Products: ${productCount}`,
      `Orders: ${orderCount}`,
      `Order items: ${orderItemCount}`,
    ].join(" | "),
  );
}

async function createLargeDemoOrders({
  targetItemCount,
  customers,
  availableProducts,
  earliest,
  now,
}: {
  targetItemCount: number;
  customers: Array<{ userId: string }>;
  availableProducts: Array<SeedProduct & { isDiscontinued: boolean }>;
  earliest: Date;
  now: Date;
}): Promise<void> {
  const random = seededRandom(100000);
  const seedStart = earliest.getTime();
  const seedWindowMs = Math.max(1, now.getTime() - seedStart);
  const orderCount = Math.ceil(targetItemCount / 3);
  const orderRows: Array<{
    orderId: string;
    orderDate: Date;
    status: SeedStatus;
    totalAmount: string;
    customerId: string;
  }> = [];
  const itemRows: Array<{
    orderId: string;
    productId: string;
    quantity: number;
    unitPrice: string;
  }> = [];
  let remainingItems = targetItemCount;

  for (let index = 0; index < orderCount && remainingItems > 0; index += 1) {
    const orderId = `demo-order-large-${(index + 1).toString().padStart(6, "0")}`;
    const itemCount = Math.min(remainingItems, 3 + (index % 2));
    const customer =
      customers[Math.floor(random() * customers.length)];
    const status = seededStatus(random);
    const orderDate = new Date(
      seedStart + Math.floor(random() * seedWindowMs),
    );
    const chosenProductIds = new Set<string>();
    let totalCents = 0;

    while (
      chosenProductIds.size < itemCount &&
      chosenProductIds.size < availableProducts.length
    ) {
      const product =
        availableProducts[
          Math.floor(random() * availableProducts.length)
        ];
      if (chosenProductIds.has(product.productId)) {
        continue;
      }
      chosenProductIds.add(product.productId);

      const quantity = 1 + Math.floor(random() * 4);
      const cents = priceInCents(product.price);
      totalCents += cents * quantity;
      itemRows.push({
        orderId,
        productId: product.productId,
        quantity,
        unitPrice: centsAsDecimal(cents),
      });
    }

    remainingItems -= chosenProductIds.size;
    orderRows.push({
      orderId,
      orderDate,
      status,
      totalAmount: centsAsDecimal(totalCents),
      customerId: customer.userId,
    });
  }

  for (let index = 0; index < orderRows.length; index += 1000) {
    await prisma.order.createMany({
      data: orderRows.slice(index, index + 1000),
      skipDuplicates: true,
    });
  }
  for (let index = 0; index < itemRows.length; index += 2000) {
    await prisma.orderItem.createMany({
      data: itemRows.slice(index, index + 2000),
      skipDuplicates: true,
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
