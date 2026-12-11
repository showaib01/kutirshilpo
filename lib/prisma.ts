import "server-only";
import { PrismaClient } from "@prisma/client";
const shared = globalThis as typeof globalThis & { prisma?: PrismaClient };
export const prisma = (shared.prisma ??= new PrismaClient());
