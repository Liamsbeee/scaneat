import { z } from 'zod'

export const serviceRequestSchema = z.object({
  qr_token: z.string().uuid(),
  type:     z.enum(['call_waiter', 'request_bill', 'request_water']),
  note:     z.string().max(200).optional(),
})

export type ServiceRequestValues = z.infer<typeof serviceRequestSchema>
