import { z } from "zod";

export const chatSchema = z.object({
  sessionId: z.string().uuid(),
  message: z.string().trim().min(1).max(1000),
});
export const sessionRefSchema = z.object({ sessionId: z.string().uuid() });
