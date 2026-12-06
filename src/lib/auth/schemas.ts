import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .regex(/[A-Za-z]/, "Kata sandi harus mengandung minimal 1 huruf.")
  .regex(/[0-9]/, "Kata sandi harus mengandung minimal 1 angka.");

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
  password: passwordSchema,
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

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
});

export const verifyOtpSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Masukkan 6 digit kode verifikasi."),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
