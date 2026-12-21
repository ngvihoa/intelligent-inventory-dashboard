import { createFileRoute } from "@tanstack/react-router";
import { ManagerSignIn } from "../auth/ManagerSignIn";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main>
			<ManagerSignIn />
		</main>
	);
}
