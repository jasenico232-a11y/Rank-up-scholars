import type { Metadata } from "next";
import { AuthForm } from "@/features/teacher/AuthForm";

export const metadata: Metadata = { title: "Teacher sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/teacher/sign-in">) {
  const { error } = await searchParams;
  return <AuthForm mode="sign-in" linkError={error === "link"} />;
}
