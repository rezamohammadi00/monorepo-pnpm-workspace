// packages/shared/src/schemas/product.ts
import { z } from "zod";

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  sort: z.enum(["price", "name", "createdAt"]).default("createdAt"),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
