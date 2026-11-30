import { z } from "zod";
import { normalizeImageSource } from "./image-source";

export const imageUrlInput = z.string().trim().max(2048)
  .refine((value) => Boolean(normalizeImageSource(value)), "Use a valid web image URL or a local image path.");

export const sampleSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(5000).default(""),
  categoryId: z.string().trim().min(1).max(100),
  serviceId: z.string().trim().min(1).max(100),
  material: z.string().trim().max(200).nullish(),
  size: z.string().trim().max(200).nullish(),
  tags: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  imageUrls: z.array(imageUrlInput).max(20).default([]),
});
