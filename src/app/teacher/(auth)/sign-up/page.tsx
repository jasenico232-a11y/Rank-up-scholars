import type { Metadata } from "next";
import { AuthForm } from "@/features/teacher/AuthForm";

export const metadata: Metadata = { title: "Make a teacher account" };

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
