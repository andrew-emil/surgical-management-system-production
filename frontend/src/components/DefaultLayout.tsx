import { Box, Container } from "@mui/material";
import { useNavigation } from "react-router";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useStateContext } from "../context/contextprovider";
import Loading from "../Loading";
import MiniDrawer from "../components/Drawer";
import { PageTransition } from "./ui/MotionPrimitives";

export default function DefaultLayout() {
	const { token } = useStateContext();
	const { state } = useNavigation();
	const location = useLocation();

	if (!token) {
		return <Navigate to="/login" />;
	}

	return (
		<Box
			id="defaultLayout"
			className="min-h-screen bg-canvas text-ink transition-colors duration-200"
			sx={{ display: "block" }}>
			<div className="content">
				<MiniDrawer />
				<main className="min-h-screen">
					<Container sx={{ mt: 10, pb: 4, pl: { sm: 10, xs: 6 }, pr: { xs: 2 } }}>
						{state === "loading" && <Loading />}
						<PageTransition key={location.pathname}>
							<Outlet />
						</PageTransition>
					</Container>
				</main>
			</div>
		</Box>
	);
}
