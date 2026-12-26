import { Box, Container } from "@mui/material";
import { useNavigation } from "react-router";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useStateContext } from "../context/contextprovider";
import Loading from "../Loading";
import MiniDrawer from "../components/Drawer";
import { PageTransition } from "./ui/MotionPrimitives";

export default function DefaultLayout() {
	const { status } = useStateContext();
	const { state } = useNavigation();
	const location = useLocation();

	// Wait for the session bootstrap before deciding: a null token while it is still running is
	// not the same as "signed out".
	if (status === "loading") return <Loading />;

	if (status !== "authenticated") {
		return <Navigate to="/login" replace />;
	}

	return (
		<Box
			id="defaultLayout"
			className="min-h-screen bg-canvas text-ink transition-colors duration-200"
			sx={{ display: "block" }}>
			<div className="content">
				<MiniDrawer />
				<main className="min-h-screen">
					{/* The mini drawer is 57px wide at xs and 65px from sm up, so the content starts
					    clear of it instead of running underneath its icons. */}
					<Container
						maxWidth={false}
						sx={{
							mt: 10,
							pb: 4,
							pl: {
								xs: "calc(var(--rail-width, 65px) + 16px)",
								sm: "calc(var(--rail-width, 65px) + 24px)",
							},
							pr: { xs: 2, sm: 3 },
						}}>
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
