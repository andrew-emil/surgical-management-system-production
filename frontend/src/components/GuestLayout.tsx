import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useStateContext } from "../context/contextprovider";
import { PageTransition } from "./ui/MotionPrimitives";

export default function GuestLayout() {
	const { token } = useStateContext();
	const location = useLocation();

	if (token) {
		return <Navigate to="/" />;
	}

	return (
		<div className="ambient-auth-backdrop min-h-screen text-ink transition-colors duration-200">
			<PageTransition key={location.pathname}>
				<Outlet />
			</PageTransition>
		</div>
	);
}
