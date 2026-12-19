import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
			<p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
				Keyloop Scenario B
			</p>
			<h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
				Inventory Action Dashboard
			</h1>
			<p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
				A multi-dealership workspace for reviewing vehicle stock and recording
				decisions.
			</p>
			<section className="mt-10 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
				<h2 className="text-lg font-semibold text-slate-900">
					Foundation is ready
				</h2>
				<p className="mt-2 text-slate-600">
					PostgreSQL, versioned migrations, deterministic demo data, and local
					email capture are configured.
				</p>
			</section>
		</main>
	);
}
