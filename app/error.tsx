"use client"

import { ArrowClockwiseIcon } from "@phosphor-icons/react"

import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <EmptyState heading="h1" title="This page could not be loaded" description="Try again in a moment.">
      <Button onClick={retry}>
        <ArrowClockwiseIcon />
        Try again
      </Button>
    </EmptyState>
  )
}
