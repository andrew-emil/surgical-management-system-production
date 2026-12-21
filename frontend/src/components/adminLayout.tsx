import { Box } from "@mui/material";
import { Navigate, Outlet } from "react-router-dom";
import { useStateContext } from "../context/contextprovider";
import Dashboard from "./dashboard";

export default function AdminLayout() {
	const { token, user } = useStateContext();

	// Force strict role-based access control
	if (!token) {
		return <Navigate to="/login" />;
	}
	if (!user || user.role?.name !== "Admin") {
		return <Navigate to="/" />;
	}

	return (
		<Box id="defaultLayout" sx={{ display: "block" }}>
			<Dashboard></Dashboard>
			<Outlet />
		</Box>
	);
}
