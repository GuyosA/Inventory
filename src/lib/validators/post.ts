import { z } from "zod";

export const createPostSchema = z.object({
  content: z.string().min(1, "Post content is required"),
  platformConnectionIds: z.array(z.string()).min(1, "Select at least one platform"),
  scheduledAt: z.string().datetime().optional().nullable(),
  mediaIds: z.array(z.string()).optional().default([]),
  platformSpecificData: z
    .record(
      z.string(),
      z.record(z.string(), z.unknown())
    )
    .optional()
    .default({}),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
