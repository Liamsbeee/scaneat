import { z } from 'zod'

export const orderItemSchema = z.object({
  menu_item_id: z.string().uuid(),
  quantity:     z.number().int().min(1).max(99),
  note:         z.string().max(200).optional(),
})

export const placeOrderSchema = z.object({
  qr_token: z.string().uuid(),
  items:    z.array(orderItemSchema).min(1).max(50),
  note:     z.string().max(500).optional(),
})

export type PlaceOrderValues = z.infer<typeof placeOrderSchema>
