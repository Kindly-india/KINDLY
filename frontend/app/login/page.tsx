import type { Metadata } from "next"
import { AuthPage } from "@/components/auth-page"

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to KINDLY with email, Google, or a passkey.",
}

export default function Login() {
  return <AuthPage />
}
