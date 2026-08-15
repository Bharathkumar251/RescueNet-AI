import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as { __prisma: PrismaClient };

export const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.__prisma = prisma;

export default prisma;
