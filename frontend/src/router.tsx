import { createBrowserRouter } from "react-router-dom";
import AddDepartmentRaw from "./admin/pages/AddDepartments";
import AddRoleRaw from "./admin/pages/AddRole";
import AdminDashboardRaw from "./admin/pages/AdminDashboard";
import AffiliationDetailsRaw from "./admin/pages/AffiliationDetails";
import AffiliationPageRaw from "./admin/pages/AffiliationPage";
import CreateAffiliationRaw from "./admin/pages/CreateAffiliation";
import EditAffiliationRaw from "./admin/pages/EditAffiliation";
import EditDepartmentRaw from "./admin/pages/editDepartment";
import EditRoleRaw from "./admin/pages/EditRole";
import PendingUsersRaw from "./admin/pages/PendingUsers";
import RolesPageRaw from "./admin/pages/RolesPage";
import UsersPageRaw from "./admin/pages/UsersPage";
import AdminLayout from "./components/adminLayout";
import DefaultLayout from "./components/DefaultLayout";
import GuestLayout from "./components/GuestLayout";
import ForgotPassword from "./views/auth/ForgotPassword";
import Login from "./views/auth/Login";
import MyAccount from "./views/auth/MyAccount";
import Otp from "./views/auth/Otp";
import Register from "./views/auth/Register";
import ResetPassword from "./views/auth/ResetPassword";
import CreateEquipments from "./views/equipments/createEquipment";
import EditEquipment from "./views/equipments/editEquipment";
import Equipments from "./views/equipments/equipmentsPage";
import Home from "./views/Home";
import NotFoundPage from "./views/not_found";
import RequestPage from "./views/requests/requestPage";
import RoleAssignmentPage from "./views/roles/RoleAssignment";
import RoleManagementPage from "./views/roles/RoleManagementPage";
import CreateSurgery from "./views/surgery/createSurgery";
import EditSurgery from "./views/surgery/editSurgery";
import PostSurgery from "./views/surgery/postSurgery";
import Surgeries from "./views/surgery/surgeries";
import SurgeryDetails from "./views/surgery/SurgeryDetails";

import AuditTrailTableRaw from "./admin/pages/AuditTrailTable";
import ReportsPanelRaw from "./admin/pages/ReportPanel";
import NotificationPage from "./views/NotificationPage";
import AddProcedureType from "./views/procedure-type/AddProcedureType";
import EditProcedureType from "./views/procedure-type/EditProcedureType";
import ProcedureTypePage from "./views/procedure-type/ProcedureTypes";
import RequestManagement from "./views/requests/requestManagement";
import RequestsForSurgery from "./views/requests/requestsForSurgery";
import OpenSlotsSurgeries from "./views/surgery/OpenSlotsSurgeries";
import AddSurgicalRole from "./views/surgical-roles/AddSurgicalRole";
import EditSurgicalRole from "./views/surgical-roles/EditSurgicalRole";
import SurgicalRolePage from "./views/surgical-roles/SurgicalRoles";

import Error from "./Error";

//loaders
import { openSlotsLoader } from "./loaders/openSlotsLoader";
import { procedureTypePageLoader } from "./loaders/procedureTypePageLoader";
import { requestManagementLoader } from "./loaders/requestManagementLoader";
import { requestPageLoader } from "./loaders/requestPageLoader";
import { roleAssignmentLoader } from "./loaders/roleAssignmentLoader";
import { roleManagementLoader } from "./loaders/roleManagementLoader";
import { loader as surgeryDetailsLoader } from "./loaders/surgeryDetailsLoader";
import { surgicalRolePageLoader } from "./loaders/surgicalRolePageLoader";

//actions
import { createEquipmentAction } from "./actions/createEquipmentAction";
import { requestPageAction } from "./actions/requestPageAction";
import { roleAssignmentAction } from "./actions/roleAssignmentAction";
import { requestsForSurgeryLoader } from "./loaders/requestsForSurgeryLoader";
// The admin pages are legacy JavaScript and are rebuilt in the UI phase (docs/PLAN.md).
// Their prop contracts are inferred from the old code, so the router mounts them through
// this cast instead of passing props they never received.
const AddDepartment = AddDepartmentRaw as unknown as React.ComponentType<Record<string, never>>;
const AddRole = AddRoleRaw as unknown as React.ComponentType<Record<string, never>>;
const AdminDashboard = AdminDashboardRaw as unknown as React.ComponentType<Record<string, never>>;
const AffiliationDetails = AffiliationDetailsRaw as unknown as React.ComponentType<Record<string, never>>;
const AffiliationPage = AffiliationPageRaw as unknown as React.ComponentType<Record<string, never>>;
const CreateAffiliation = CreateAffiliationRaw as unknown as React.ComponentType<Record<string, never>>;
const EditAffiliation = EditAffiliationRaw as unknown as React.ComponentType<Record<string, never>>;
const EditDepartment = EditDepartmentRaw as unknown as React.ComponentType<Record<string, never>>;
const EditRole = EditRoleRaw as unknown as React.ComponentType<Record<string, never>>;
const PendingUsers = PendingUsersRaw as unknown as React.ComponentType<Record<string, never>>;
const RolesPage = RolesPageRaw as unknown as React.ComponentType<Record<string, never>>;
const UsersPage = UsersPageRaw as unknown as React.ComponentType<Record<string, never>>;
const AuditTrailTable = AuditTrailTableRaw as unknown as React.ComponentType<Record<string, never>>;
const ReportsPanel = ReportsPanelRaw as unknown as React.ComponentType<Record<string, never>>;


const router = createBrowserRouter([
	{
		path: "/",
		element: <DefaultLayout />,
		errorElement: <Error />,
		children: [
			{
				path: "/",
				element: <Home />,
				index: true,
			},
			{
				path: "/surgeryDetails/:surgeryId",
				element: <SurgeryDetails />,
				loader: surgeryDetailsLoader,
			},
			{
				path: "/account",
				element: <MyAccount />,
			},
			{
				path: "/add-equipment",
				element: <CreateEquipments />,
				action: createEquipmentAction,
			},


			{ path: "/create_surgery", element: <CreateSurgery /> },
			{ path: "/equipments", element: <Equipments /> },
			{ path: "/surgeries", element: <Surgeries /> },
			{ path: "/post-surgery", element: <PostSurgery /> },
			/* **************************************************************** */

			{
				path: "/surgeries-open-slots",
				element: <OpenSlotsSurgeries />,
				loader: openSlotsLoader,
			},
			{
				path: "/surgeries-request/:id",
				element: <RequestPage />,
				loader: requestPageLoader,
				action: requestPageAction,
			},

			{
				path: "/surgery-requests-management",
				element: <RequestManagement />,
				loader: requestManagementLoader,
			},
			{
				path: "/surgery-requests-management/all-requests/:surgeryId",
				element: <RequestsForSurgery />,
				loader: requestsForSurgeryLoader,
			},
			{ path: "/notifications", element: <NotificationPage /> },

			{ path: "/edit-surgery", element: <EditSurgery /> },
			{ path: "/edit-equipment/:id", element: <EditEquipment /> },

			{
				path: "/role-assign/:roleId",
				element: <RoleAssignmentPage />,
				loader: roleAssignmentLoader,
				action: roleAssignmentAction,
			},
			{
				path: "/consultant/roles",
				element: <RoleManagementPage />,
				loader: roleManagementLoader,
			},

			{
				path: "/surgical-roles",
				element: <SurgicalRolePage />,
				loader: surgicalRolePageLoader,
			},
			{ path: "/surgical-roles/add", element: <AddSurgicalRole /> },
			{ path: "/surgical-roles/edit", element: <EditSurgicalRole /> },

			{
				path: "/procedure-types",
				element: <ProcedureTypePage />,
				loader: procedureTypePageLoader,
			},
			{ path: "/procedure-types/add", element: <AddProcedureType /> },
			{ path: "/procedure-types/edit", element: <EditProcedureType /> },

			{ path: "*", element: <NotFoundPage /> },
		],
	},
	{
		path: "/",
		element: <GuestLayout />,
		children: [
			{ path: "/login", element: <Login /> },
			{ path: "/register", element: <Register /> },
			{ path: "/forgot-password", element: <ForgotPassword /> },
			{ path: "/reset-password", element: <ResetPassword /> },
			{ path: "/otp", element: <Otp /> },
			{ path: "*", element: <NotFoundPage /> },
		],
	},
	{
		//TODO: admin
		path: "/",
		element: <AdminLayout />,
		children: [
			{ path: "/admin", element: <AdminDashboard /> },
			{ path: "/admin/dashboard", element: <AdminDashboard /> },
			{ path: "/admin/pending-users", element: <PendingUsers /> },
			{ path: "/admin/affiliations", element: <AffiliationPage /> },
			{ path: "/admin/create-affiliation", element: <CreateAffiliation /> },
			{ path: "/admin/affiliation-details", element: <AffiliationDetails /> },
			{ path: "/admin/affiliations/edit", element: <EditAffiliation /> },
			{ path: "/admin/add-department", element: <AddDepartment /> },
			{ path: "/admin/edit-department", element: <EditDepartment /> },
			{ path: "/admin/users", element: <UsersPage /> },

			{ path: "/admin/roles", element: <RolesPage /> },

			{ path: "/admin/roles/add-role", element: <AddRole /> },
			{ path: "/admin/roles/edit", element: <EditRole /> },

			{ path: "/admin/audit", element: <AuditTrailTable /> },
			{ path: "/admin/report", element: <ReportsPanel /> },
		],
	},
]);

export default router;
