import { z } from 'zod'

export const inviteSchema = z.object({
  email: z.string().email(),
  role:  z.enum(['kitchen', 'waiter']),
})

export type InviteValues = z.infer<typeof inviteSchema>
