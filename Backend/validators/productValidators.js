import { z } from 'zod';

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');

export const listProductsSchema = z.object({
  q: z.string().trim().max(100).optional(),
  gender: z.enum(['men', 'women', 'kids', 'unisex']).optional(),
  category: z.string().trim().max(100).optional(), // category slug
  brand: z.string().trim().max(200).optional(), // brand slugs, comma separated
  size: z.string().trim().max(100).optional(), // comma separated
  color: z.string().trim().max(100).optional(), // comma separated
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  featured: bool.optional(),
  bestseller: bool.optional(),
  offers: bool.optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'discount', 'rating', 'popular'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export const suggestSchema = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters').max(50),
});