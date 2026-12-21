import { useEffect, useState } from "react";
import {
	Avatar,
	Button,
	CircularProgress,
	Container,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	Pagination,
	Paper,
	Skeleton,
	Snackbar,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { AccountCircle } from "@mui/icons-material";
import CloseIcon from "@mui/icons-material/Close";

import { PageHeader } from "../../components/layout";
import axiosClient from "../../axiosClient";
import { convertImage } from "../../utils/convertImage";
import { getApiMessage } from "../../types/errors";

/** The shapes the old Node API returned for the admin user list. */
interface AdminUserRow {
	id: string;
	first_name?: string;
	last_name?: string;
	email?: string;
	picture?: { data?: ArrayBuffer } | null;
	role?: { id: number; name?: string } | null;
	affiliation?: { name?: string } | null;
	department?: { name?: string } | null;
}

interface UsersPageResponse {
	users?: AdminUserRow[];
	pagination?: { currentPage?: number; pages?: number; total?: number };
}

interface ChildRole {
	id: number;
	name?: string;
}

const UsersPage = () => {
	const [users, setUsers] = useState<AdminUserRow[]>([]);
	const [pagination, setPagination] = useState({
		currentPage: 1,
		pages: 1,
		total: 1,
	});
	const [loading, setLoading] = useState(true);
	const [buttonLoading, setButtonLoading] = useState(false);
	const [open, setOpen] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
	const [childRoles, setChildRoles] = useState<ChildRole[]>([]);
	const [rolesLoading, setRolesLoading] = useState(false);
	const [delegateDialogOpen, setDelegateDialogOpen] = useState(false);

	useEffect(() => {
		let active = true;

		const fetchUsersData = async () => {
			try {
				const { data } = await axiosClient.get<UsersPageResponse>(
					`/admin/users?page=${pagination.currentPage}`
				);

				if (!active) return;
				setUsers(data.users ?? []);
				setPagination((prev) => ({
					currentPage: data.pagination?.currentPage ?? prev.currentPage,
					pages: data.pagination?.pages ?? prev.pages,
					total: data.pagination?.total ?? prev.total,
				}));
			} catch (caught) {
				if (active) {
					setError(getApiMessage(caught, "The user list could not be loaded."));
					setOpen(true);
				}
			} finally {
				if (active) setLoading(false);
			}
		};

		void fetchUsersData();

		return () => {
			active = false;
		};
	}, [pagination.currentPage]);

	const fetchChildRoles = async (roleId: number) => {
		try {
			setRolesLoading(true);
			const { data } = await axiosClient.get<{ children?: ChildRole[] }>(
				`/roles/get-children/${roleId}`
			);
			setChildRoles(data.children ?? []);
		} catch (caught) {
			setError(getApiMessage(caught, "Failed to fetch roles"));
			setOpen(true);
		} finally {
			setRolesLoading(false);
		}
	};

	const handlePromote = async (userId: string) => {
		setButtonLoading(true);

		try {
			const { data } = await axiosClient.patch<{ message?: string }>(
				`/admin/promote/${userId}`,
				{}
			);
			setMessage(data.message ?? "User promoted");
			setOpen(true);
		} catch (caught) {
			setError(getApiMessage(caught, "The user could not be promoted."));
			setOpen(true);
		} finally {
			setButtonLoading(false);
		}
	};

	const handleDelegate = async (userId: string, roleId: number) => {
		try {
			setButtonLoading(true);
			await axiosClient.patch(`/admin/delegate/${userId}/${roleId}`, { roleId });

			setMessage("User delegated successfully");
			setOpen(true);
		} catch (caught) {
			setError(getApiMessage(caught, "Delegation failed"));
			setOpen(true);
		} finally {
			setButtonLoading(false);
			setDelegateDialogOpen(false);
			setSelectedUserId(null);
		}
	};

	const handleDelegateClick = async (userId: string, roleId: number) => {
		setSelectedUserId(userId);
		await fetchChildRoles(roleId);
		setDelegateDialogOpen(true);
	};

	const handleClose = (_event?: unknown, reason?: string) => {
		if (reason === "clickaway") return;
		setOpen(false);
	};

	const action = (
		<>
			<Button color="secondary" size="small" onClick={() => handleClose()}>
				Close
			</Button>
			<IconButton
				size="small"
				aria-label="close"
				color="inherit"
				onClick={() => handleClose()}>
				<CloseIcon fontSize="small" />
			</IconButton>
		</>
	);

	if (loading) {
		return (
			<Container sx={{ marginY: "2rem" }}>
				<Skeleton height={400} variant="rounded" />
			</Container>
		);
	}

	return (
		<Container>
			<Paper sx={{ padding: 3, marginTop: 2 }}>
				<PageHeader title="Users" subtitle="Accounts and their roles." />

				<TableContainer>
					<Table>
						<TableHead>
							<TableRow>
								<TableCell>Profile</TableCell>
								<TableCell>Name</TableCell>
								<TableCell>Email</TableCell>
								<TableCell>Role</TableCell>
								<TableCell>Affiliation</TableCell>
								<TableCell>Department</TableCell>
								<TableCell align="center">Actions</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{users.map((user) => (
								<TableRow key={user.id}>
									<TableCell>
										{user.picture?.data?.byteLength ? (
											<Avatar
												src={convertImage(user.picture.data)}
												alt={`${user.first_name ?? ""} ${user.last_name ?? ""}`}
											/>
										) : (
											<AccountCircle sx={{ height: 45, width: 45 }} />
										)}
									</TableCell>
									<TableCell>{`${user.first_name ?? ""} ${user.last_name ?? ""}`}</TableCell>
									<TableCell>{user.email}</TableCell>
									<TableCell>{user.role?.name ?? "N/A"}</TableCell>
									<TableCell>{user.affiliation?.name ?? "N/A"}</TableCell>
									<TableCell>{user.department?.name ?? "N/A"}</TableCell>
									<TableCell align="center">
										<Button
											variant="contained"
											color="primary"
											onClick={() => void handlePromote(user.id)}
											sx={{ mb: 0.5, width: 110 }}
											disabled={buttonLoading}>
											Promote
										</Button>
										<Button
											variant="outlined"
											color="secondary"
											onClick={() =>
												user.role && void handleDelegateClick(user.id, user.role.id)
											}
											disabled={buttonLoading || !user.role}>
											Delegate
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>

				<Pagination
					count={pagination.pages}
					page={pagination.currentPage}
					onChange={(_event, page) =>
						setPagination((prev) => ({ ...prev, currentPage: page }))
					}
					sx={{
						mt: 3,
						display: "flex",
						justifyContent: "center",
						"& .MuiPaginationItem-root": { color: "primary.main" },
					}}
				/>
			</Paper>

			<Dialog
				open={delegateDialogOpen}
				onClose={() => setDelegateDialogOpen(false)}>
				<DialogTitle>Select Target Role</DialogTitle>
				<DialogContent>
					{rolesLoading ? (
						<CircularProgress />
					) : (
						<List>
							{childRoles.length === 0 ? (
								<Typography variant="body2">
									No available roles for delegation
								</Typography>
							) : (
								childRoles.map((role) => (
									<ListItem key={role.id} disablePadding>
										<ListItemButton
											onClick={() => {
												if (selectedUserId) {
													void handleDelegate(selectedUserId, role.id);
												}
											}}>
											{role.name}
										</ListItemButton>
									</ListItem>
								))
							)}
						</List>
					)}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDelegateDialogOpen(false)}>Cancel</Button>
				</DialogActions>
			</Dialog>

			{(message ?? error) && (
				<Snackbar
					open={open}
					autoHideDuration={3000}
					onClose={handleClose}
					message={message ?? error ?? ""}
					action={action}
				/>
			)}
		</Container>
	);
};

export default UsersPage;
