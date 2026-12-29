import { AuthCard } from "@/components/auth/auth-card"
import { SignInForm } from "@/components/auth/sign-in-form"
import { redirectIfSignedIn } from "@/lib/auth/session"

export const metadata = { title: "Sign in" }

export default async function SignInPage() {
  await redirectIfSignedIn()

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to continue your rescues."
      footer={{ text: "New here?", href: "/sign-up", link: "Create an account" }}
      className="max-w-md"
    >
      <SignInForm />
    </AuthCard>
  )
}
