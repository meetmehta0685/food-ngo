import { AuthCard } from "@/components/auth/auth-card"
import { SignUpForm } from "@/components/auth/sign-up-form"
import { redirectIfSignedIn } from "@/lib/auth/session"

export const metadata = { title: "Create account" }

export default async function SignUpPage() {
  await redirectIfSignedIn()

  return (
    <AuthCard
      title="Join the rescue network"
      description="Choose your part in moving food where it is needed."
      footer={{ text: "Already have an account?", href: "/sign-in", link: "Sign in" }}
      className="max-w-3xl"
    >
      <SignUpForm />
    </AuthCard>
  )
}
