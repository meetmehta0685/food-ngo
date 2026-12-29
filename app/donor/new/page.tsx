import { DonationForm } from "@/components/donor/donation-form"
import { PageHeader } from "@/components/layout/page-header"
import { requireUser } from "@/lib/auth/session"

export const metadata = { title: "Report food" }

export default async function NewDonationPage() {
  await requireUser("DONOR")

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Report available food"
        description="Fill in the details once. Nearby NGOs are notified automatically."
      />
      <DonationForm />
    </div>
  )
}
