import { z } from 'zod'

export const signInSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(8),
})

export const signUpSchema = z.object({
  name:     z.string().min(1),
  email:    z.string().email(),
  password: z.string().min(8),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
})

export type SignInValues        = z.infer<typeof signInSchema>
export type SignUpValues        = z.infer<typeof signUpSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
