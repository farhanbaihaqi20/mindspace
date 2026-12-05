import { z } from "zod";

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama panggilan wajib diisi.")
    .max(80, "Nama panggilan maksimal 80 karakter."),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .regex(/[A-Za-z]/, "Kata sandi harus mengandung minimal 1 huruf.")
    .regex(/[0-9]/, "Kata sandi harus mengandung minimal 1 angka."),
  consent: z
    .boolean()
    .refine(
      (value) => value === true,
      "Harap setujui pernyataan pemahaman sebelum mendaftar.",
    ),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
