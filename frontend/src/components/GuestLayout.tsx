import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useStateContext } from "../context/contextprovider";
import { PageTransition } from "./ui/MotionPrimitives";

export default function GuestLayout() {
	const { status } = useStateContext();
	const location = useLocation();

	// Nothing is rendered until the session bootstrap answers: redirecting on a null token would
	// bounce a signed-in user to /login on every hard refresh.
	if (status === "loading") return null;

	if (status === "authenticated") {
		// /home, not /, so the drawer's Home item is the one that reads as current after signing in.
		return <Navigate to="/home" replace />;
	}

	return (
		<main className="ambient-auth-backdrop min-h-screen text-ink transition-colors duration-200">
			<PageTransition key={location.pathname}>
				<Outlet />
			</PageTransition>
		</main>
	);
}
