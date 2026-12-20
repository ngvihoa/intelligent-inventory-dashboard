import { createFileRoute } from "@tanstack/react-router";
import { ManagerSignIn } from "../auth/ManagerSignIn";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
			<h1 className="mb-5 text-2xl font-bold tracking-tight">
				Inventory Action Dashboard
			</h1>
			<ManagerSignIn />
		</main>
	);
}
