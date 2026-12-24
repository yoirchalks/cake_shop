import { z } from 'zod';

const MAX_DISPLAY_NAME = 60;
const MAX_COMMENT = 2000;

export const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(MAX_COMMENT)
    .nullable()
    .default(null)
    .transform((value) => value || null),
  displayName: z.string().trim().min(1).max(MAX_DISPLAY_NAME),
});

export const reviewHiddenSchema = z.object({ hidden: z.boolean() });

export type ReviewInput = z.infer<typeof reviewInputSchema>;
