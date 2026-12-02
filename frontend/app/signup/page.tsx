import type { Metadata } from "next"
import { AuthPage } from "@/components/auth-page"

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a KINDLY account and find a volunteer event near you.",
}

export default function Signup() {
  return <AuthPage />
}
