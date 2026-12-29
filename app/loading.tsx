export default function Loading() {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-8">
      <span className="sr-only">Loading…</span>
      <div className="bg-muted h-12 max-w-md rounded-md" />
      <div className="bg-muted h-80 rounded-lg" />
    </div>
  )
}
