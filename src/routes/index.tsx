import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <div className="p-8">
      <main className="mx-auto max-w-4xl space-y-4 py-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Scenario B · Inventory operations
        </p>
        <h1 className="text-4xl font-bold tracking-tight">
          Intelligent Inventory Dashboard
        </h1>
        <p className="max-w-2xl text-lg text-slate-600">
          The application foundation is ready. Dealership inventory workflows
          will be added in the next implementation tickets.
        </p>
      </main>
    </div>
  )
}
