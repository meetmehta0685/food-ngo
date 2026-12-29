import { ButtonLink } from "@/components/button-link"
import { EmptyState } from "@/components/empty-state"

export default function NotFound() {
  return (
    <EmptyState
      heading="h1"
      title="Page not found"
      description="The link may be outdated, or you may not have access to this rescue."
    >
      <ButtonLink href="/">Return home</ButtonLink>
    </EmptyState>
  )
}
