import DashboardIcon from "@mui/icons-material/Dashboard";
import PeopleIcon from "@mui/icons-material/People";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import PersonIcon from "@mui/icons-material/Person";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import HistoryIcon from "@mui/icons-material/History";
import AssessmentIcon from "@mui/icons-material/Assessment";
import { Navigate, Outlet } from "react-router-dom";

import { AppShell, type NavItem } from "./layout";
import Loading from "../Loading";
import { useStateContext } from "../context/contextprovider";

const ADMIN_NAV: NavItem[] = [
	{ label: "Dashboard", to: "/admin/dashboard", icon: <DashboardIcon fontSize="small" />, section: "Overview" },
	{ label: "Pending users", to: "/admin/pending-users", icon: <PeopleIcon fontSize="small" />, section: "Organization" },
	{ label: "Affiliations", to: "/admin/affiliations", icon: <LocalHospitalIcon fontSize="small" />, section: "Organization" },
	{ label: "Users", to: "/admin/users", icon: <PersonIcon fontSize="small" />, section: "Organization" },
	{ label: "Roles", to: "/admin/roles", icon: <AssignmentIndIcon fontSize="small" />, section: "Organization" },
	{ label: "Audit trail", to: "/admin/audit", icon: <HistoryIcon fontSize="small" />, section: "Compliance" },
	{ label: "Reports", to: "/admin/report", icon: <AssessmentIcon fontSize="small" />, section: "Compliance" },
];

export default function AdminLayout() {
	const { status, token, user } = useStateContext();

	// The session bootstrap has to finish before this decides anything: on a hard navigation to an
	// admin URL the user is still null while /me is in flight, and answering that with a redirect
	// sent a signed-in admin back to Home instead of the page they asked for.
	if (status === "loading") return <Loading />;

	// The API enforces every permission on every request; this only keeps the admin chrome out of
	// the way of someone who cannot use it.
	if (!token) {
		return <Navigate to="/login" />;
	}
	if (!user || user.role?.name !== "Admin") {
		return <Navigate to="/" />;
	}

	return (
		<AppShell nav={ADMIN_NAV} title="Administration">
			<Outlet />
		</AppShell>
	);
}
