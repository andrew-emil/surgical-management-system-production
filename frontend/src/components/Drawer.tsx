import * as React from "react";
import { styled, useTheme, type Theme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import MuiDrawer from "@mui/material/Drawer";
import MuiAppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import List from "@mui/material/List";
import CssBaseline from "@mui/material/CssBaseline";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import MailIcon from "@mui/icons-material/Mail";
import Badge from "@mui/material/Badge";
import MenuItem from "@mui/material/MenuItem";
import Menu from "@mui/material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import AccountCircle from "@mui/icons-material/AccountCircle";
import MoreIcon from "@mui/icons-material/MoreVert";
import { useStateContext } from "../context/contextprovider";
import { clinicalPalette, type ThemeMode } from "../theme/tokens";

/** The user shape this header reads. Replaced by the typed /api/auth/me user in phase 3. */
interface DrawerUser {
	id?: string;
	name?: string;
	email?: string;
	picture?: { data: ArrayBuffer };
	role?: { name?: string };
	permissions?: string[];
}

interface SurgeryOption {
	id?: string;
	name?: string;
	icdCode?: string | null;
	cptCode?: string | null;
}
import DarkModeButton from "./darkmodeButton";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Autocomplete, Link, TextField, Avatar } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import VaccinesIcon from "@mui/icons-material/Vaccines";
import axiosClient from "../axiosClient";
import { convertImage } from "./../utils/convertImage";
import { useNotifications} from "../hooks/useNotifications";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import Notification from "./Notification";
import { Typography } from "@mui/material";
import { Circle } from "@mui/icons-material";
import AssignmentIndTwoTone from "@mui/icons-material/AssignmentIndTwoTone";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CallToActionIcon from "@mui/icons-material/CallToAction";
import ThreePIcon from "@mui/icons-material/ThreeP";

const drawerWidth = 240;

const openedMixin = (theme: Theme) => ({
	width: drawerWidth,
	transition: theme.transitions.create("width", {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.enteringScreen,
	}),
	overflowX: "hidden",
});

const closedMixin = (theme: Theme) => ({
	transition: theme.transitions.create("width", {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.leavingScreen,
	}),
	overflowX: "hidden",
	width: `calc(${theme.spacing(7)} + 1px)`,
	[theme.breakpoints.up("sm")]: {
		width: `calc(${theme.spacing(8)} + 1px)`,
	},
});

const DrawerHeader = styled("div")(({ theme }) => ({
	display: "flex",
	alignItems: "center",
	justifyContent: "flex-end",
	padding: theme.spacing(0, 1),

	...theme.mixins.toolbar,
}));

const AppBar = styled(MuiAppBar, {
	shouldForwardProp: (prop) => prop !== "open",
})(({ theme }) => ({
	zIndex: theme.zIndex.drawer + 1,
	transition: theme.transitions.create(["width", "margin"], {
		easing: theme.transitions.easing.sharp,
		duration: theme.transitions.duration.leavingScreen,
	}),
	variants: [
		{
			props: ({ open }: { open: boolean }) => open,
			style: {
				marginLeft: drawerWidth,
				width: `calc(100% - ${drawerWidth}px)`,
				transition: theme.transitions.create(["width", "margin"], {
					easing: theme.transitions.easing.sharp,
					duration: theme.transitions.duration.enteringScreen,
				}),
			},
		},
	],
}));

const Drawer = styled(MuiDrawer, {
	shouldForwardProp: (prop) => prop !== "open",
})(({ theme }) => ({
	width: drawerWidth,
	flexShrink: 0,
	whiteSpace: "nowrap",
	boxSizing: "border-box",
	variants: [
		{
			props: ({ open }: { open: boolean }) => open,
			style: {
				...openedMixin(theme),
				"& .MuiDrawer-paper": openedMixin(theme),
			},
		},
		{
			props: ({ open }) => !open,
			style: {
				...closedMixin(theme),
				"& .MuiDrawer-paper": closedMixin(theme),
			},
		},
	],
}));

// The bar is a surface now, not a primary block, so the search field is a muted well on it.
const Search = styled("div")(({ theme }) => ({
	position: "relative",
	borderRadius: 999,
	backgroundColor: clinicalPalette[theme.palette.mode as ThemeMode].surfaceMuted,
	color: clinicalPalette[theme.palette.mode as ThemeMode].textSecondary,
	transition: "background-color 180ms ease, box-shadow 180ms ease",
	"&:hover": {
		backgroundColor: clinicalPalette[theme.palette.mode as ThemeMode].surfaceMuted,
		boxShadow: `inset 0 0 0 1px ${clinicalPalette[theme.palette.mode as ThemeMode].borderDefault}`,
	},
	marginRight: theme.spacing(2),
	marginLeft: 0,
	width: "100%",
	[theme.breakpoints.up("sm")]: {
		marginLeft: theme.spacing(3),
		width: "auto",
	},
}));

const SearchIconWrapper = styled("div")(({ theme }) => ({
	padding: theme.spacing(0, 2),
	height: "100%",
	position: "absolute",
	pointerEvents: "none",
	display: "flex",
	alignItems: "center",
	justifyContent: "center",
}));

// MUI's styled() drops the generic parameter of Autocomplete, so the option type is restated here.
const AutocompleteField = Autocomplete as unknown as React.ComponentType<
	Record<string, unknown> & {
		options: SurgeryOption[];
		filterOptions?: (
			options: SurgeryOption[],
			state: { inputValue: string }
		) => SurgeryOption[];
		getOptionLabel?: (option: SurgeryOption) => string;
		onChange?: (event: React.SyntheticEvent, value: SurgeryOption | null) => void;
	}
>;

const StyledInputBase = styled(AutocompleteField)(({ theme }) => ({
	width: "100%",
	maxWidth: "500rem",
	marginLeft: theme.spacing(4),

	"& .MuiInputBase-root": {
		width: "90%",
		backgroundColor: "transparent",
		border: "none",
		boxShadow: "none",
	},

	"& .MuiOutlinedInput-notchedOutline": {
		border: "none",
	},

	"& .MuiInputBase-input": {
		width: "100%",
		padding: theme.spacing(1.2, 2),
		fontSize: "1rem",
		[theme.breakpoints.down("sm")]: {
			fontSize: "0.9rem",
			padding: theme.spacing(1),
		},
	},
}));

export default function MiniDrawer() {
	const theme = useTheme();
	const navigate = useNavigate();
	const [open, setOpen] = React.useState(false);

	const handleDrawerOpen = () => {
		setOpen(true);
	};

	const handleDrawerClose = () => {
		setOpen(false);
	};

	const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
	const [mobileMoreAnchorEl, setMobileMoreAnchorEl] =
		React.useState<HTMLElement | null>(null);

	const isMenuOpen = Boolean(anchorEl);
	const isMobileMenuOpen = Boolean(mobileMoreAnchorEl);

	const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
		setAnchorEl(event.currentTarget);
	};

	const handleMobileMenuClose = () => {
		setMobileMoreAnchorEl(null);
	};

	const handleMenuClose = () => {
		setAnchorEl(null);
		handleMobileMenuClose();
	};
	const handleMyAccont = () => {
		navigate("/account");
	};

	const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
		setMobileMoreAnchorEl(event.currentTarget);
	};
	const { logout } = useStateContext();
	const handlelogout = (ev: React.MouseEvent<HTMLElement>) => {
		ev.preventDefault();
		// Server-side too: POST /api/auth/logout clears the refresh cookie, so a reload cannot
		// bring the session back.
		void logout();
	};

	const [userData, setUserData] = React.useState<DrawerUser | null>(null);
	const { user } = useStateContext();
	const { notifications, unreadCount, setNotifications, setUnreadCount } =
		useNotifications();
	const [notificationAnchorEl, setNotificationAnchorEl] =
		React.useState<HTMLElement | null>(null);

	const menuId = "primary-search-account-menu";
	const renderMenu = (
		<Menu
			anchorEl={anchorEl}
			anchorOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
			id={menuId}
			keepMounted
			transformOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
			open={isMenuOpen}
			onClose={handleMenuClose}>
			<MenuItem onClick={handleMyAccont}>My account</MenuItem>
			<MenuItem onClick={handlelogout}>Log Out</MenuItem>
		</Menu>
	);
	const mobileMenuId = "primary-search-account-menu-mobile";
	React.useEffect(() => {
		const fetchData = async () => {
			const response = await axiosClient.get("/users", {
				withCredentials: true,
			});
			const { data } = response;
			setUserData(data.user);
		};

		// Notifications come from useNotifications (GET /api/notifications), not from a second fetch
		// here: /notification/{userId} does not exist and the duplicate call only produced a 404.
		fetchData();
	}, [setNotifications, setUnreadCount, user]);
	const renderMobileMenu = (
		<Menu
			anchorEl={mobileMoreAnchorEl}
			anchorOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
			id={mobileMenuId}
			keepMounted
			transformOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
			open={isMobileMenuOpen}
			onClose={handleMobileMenuClose}>
			<MenuItem
				onClick={() => {
					navigate("/notifications");
				}}>
				<IconButton
					size="large"
					aria-label={`show ${unreadCount} notification`}
					color="inherit">
					<Badge badgeContent={unreadCount} color="error">
						<MailIcon />
					</Badge>
				</IconButton>
				<p>Notifications</p>
			</MenuItem>
			<MenuItem onClick={handleProfileMenuOpen}>
				<IconButton
					size="large"
					edge="end"
					aria-label="account of current user"
					aria-controls={menuId}
					aria-haspopup="true"
					onClick={handleProfileMenuOpen}
					color="inherit">
					{userData?.picture ? (
						<Avatar src={convertImage(userData.picture.data)} />
					) : (
						<AccountCircle />
					)}
				</IconButton>
				<p>Profile</p>
			</MenuItem>
			<MenuItem>
				<DarkModeButton></DarkModeButton>
			</MenuItem>
		</Menu>
	);

	const handleNotificationClick = (event: React.MouseEvent<HTMLElement>) => {
		setNotificationAnchorEl(event.currentTarget);
	};

	const handleCloseNotifications = () => {
		setNotificationAnchorEl(null);
	};

	const checkNotificationtype = (type: string | undefined) => {
		let navigateString;
		if (type === "invite" || type === "schedule_update") {
			navigateString = "/home";
		}
		if (type === "User Registration") {
			navigateString = "/admin/pending-users";
		}
		if (type === "auth_request") {
			navigateString = "/surgery-requests-management/all-requests";
		}
		if (type === "role Update") {
			navigateString = "/account";
		}

		return navigateString;
	};

	const markAsRead = async (notificationId: string, type?: string) => {
		try {
			await axiosClient.patch(
				"/notification",
				{ userId: user?.id, notificationId },
				{ withCredentials: true }
			);

			setNotifications((prev) =>
				prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
			);
			if (unreadCount > 0) {
				setUnreadCount((prev) => prev - 1);
			}
			const navigatePath = checkNotificationtype(type);
			if (navigatePath) navigate(navigatePath);
		} catch (error) {
			console.error("Error marking notification as read:", error);
		}
	};

	const [userSurgeries, setUserSurgeries] = React.useState<SurgeryOption[]>([]);
	React.useEffect(() => {
		const fetchData = async () => {
			const response = await axiosClient.get("/surgeries", {
				withCredentials: true,
			});
			const { data } = response;
			// GET /api/surgeries answers a paged list; the drawer's search reads title and id.
			const rows =
				(data as { items?: Array<{ id: string; title: string }> }).items ?? [];
			setUserSurgeries(rows.map((row) => ({ id: row.id, name: row.title })));
		};
		fetchData();
	}, []);

	const filterOptions = (
		options: SurgeryOption[],
		{ inputValue }: { inputValue: string }
	) => {
		return options.filter((option: SurgeryOption) => {
			const searchStr = inputValue.toLowerCase();
			return (
				(option.name?.toLowerCase().includes(searchStr) ?? false) ||
				(option.icdCode?.toLowerCase().includes(searchStr) ?? false) ||
				(option.cptCode?.toLowerCase().includes(searchStr) ?? false)
			);
		});
	};

	const handleButtonClick = (surgeryId: string) => {
		navigate("/surgeryDetails", {
			state: {
				surgeryId,
			},
		});
	};

	const handleSurgerySelect = (
		_event: React.SyntheticEvent,
		value: SurgeryOption | null
	) => {
		if (value && value.id) {
			handleButtonClick(value.id);
		}
	};
	return (
		<Box sx={{ display: "flex" }}>
			<CssBaseline />
			<AppBar position="fixed">
				<Toolbar>
					<IconButton
						color="inherit"
						aria-label="open drawer"
						onClick={handleDrawerOpen}
						edge="start"
						sx={[
							{
								marginRight: 5,
							},
							open && { display: "none" },
						]}>
						<MenuIcon />
					</IconButton>

					<Link
						component={RouterLink}
						to="/home"
						variant="h6"
						noWrap
						sx={{
							display: { xs: "none", sm: "block" },
							fontWeight: 700,
							letterSpacing: "-0.02em",
							color: clinicalPalette[theme.palette.mode as ThemeMode].primary,
						}}
						underline="none">
						Surgical Web
					</Link>
					<Search sx={{ flexGrow: 1 }}>
						<SearchIconWrapper>
							<SearchIcon />
						</SearchIconWrapper>
						<StyledInputBase
							disableClearable
							freeSolo
							id="custom-search"
							options={userSurgeries}
							filterOptions={filterOptions}
							getOptionLabel={(option: SurgeryOption) => option.name ?? ""}
							onChange={handleSurgerySelect}
							renderInput={(params: { InputProps: Record<string, unknown>; inputProps: Record<string, unknown>; [key: string]: unknown }) => (
								<TextField
									{...params}
									placeholder="Search…"
									InputLabelProps={{ shrink: false }}
									sx={{
										"&& .MuiOutlinedInput-notchedOutline": {
											borderColor: "transparent",
										},
									}}
									slotProps={{
										input: {
											...params.InputProps,
											type: "search",
										},
									}}
								/>
							)}
						/>
					</Search>
					<Box sx={{ flexGrow: 1 }} />
					<Box sx={{ display: { xs: "none", md: "flex" } }}>
						<IconButton
							sx={{ marginX: 2 }}
							size="large"
							aria-label={`show ${unreadCount} notification`}
							color="inherit"
							onClick={handleNotificationClick}>
							<Badge badgeContent={unreadCount} color="error">
								<MailIcon />
							</Badge>
						</IconButton>
						<Menu
							sx={{
								width: "70rem",
								maxHeight: "40rem",
								position: "absolute",
								boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.1)",
								borderRadius: "8px",
								left: 50,
							}}
							anchorEl={notificationAnchorEl}
							open={Boolean(notificationAnchorEl)}
							onClose={handleCloseNotifications}>
							{notifications.map((notification) => (
								<MenuItem
									key={notification.id}
									sx={{
										borderBottom: "1px solid", borderColor: "divider",
										"&:last-child": {
											borderBottom: "none",
										},
										padding: "1rem",
										alignItems: "flex-start",
									}}
									onClick={() =>
										markAsRead(notification.id, notification.type)
									}>
									<Box
										sx={{
											width: "100%",
											display: "flex",
											gap: "0.75rem",
											alignItems: "flex-start",
										}}>
										{!notification.read && (
											<Circle
												sx={{
													color: "primary.main",
													fontSize: "10px",
													mt: "4px",
													flexShrink: 0,
												}}
											/>
										)}
										<Box
											sx={{
												flexGrow: 1,
												display: "flex",
												flexDirection: "column",
												gap: "0.5rem",
												width: "calc(100% - 20px)",
											}}>
											<Notification notification={notification} />
											<Typography
												variant="body2"
												sx={{
													color: "text.secondary",
													alignSelf: "flex-end",
													fontSize: "0.75rem",
													whiteSpace: "nowrap",
												}}>
												{notification.datetime}
											</Typography>
										</Box>
									</Box>
								</MenuItem>
							))}
							{notifications.length === 0 && (
								<MenuItem
									disabled
									sx={{
										display: "flex",
										justifyContent: "center",
										color: "text.secondary",
										py: 3,
									}}>
									No new notifications
								</MenuItem>
							)}
						</Menu>
						<Box sx={{ padding: 1 }}>
							<DarkModeButton></DarkModeButton>
						</Box>

						<IconButton
							size="large"
							edge="end"
							aria-label="account of current user"
							aria-controls={menuId}
							aria-haspopup="true"
							onClick={handleProfileMenuOpen}
							color="inherit">
							{userData?.picture ? (
								<Avatar src={convertImage(userData.picture.data)} />
							) : (
								<AccountCircle />
							)}
						</IconButton>
					</Box>
					<Box sx={{ display: { xs: "flex", md: "none" } }}>
						<IconButton
							size="large"
							aria-label="show more"
							aria-controls={mobileMenuId}
							aria-haspopup="true"
							onClick={handleMobileMenuOpen}
							color="inherit">
							<MoreIcon />
						</IconButton>
					</Box>
				</Toolbar>
			</AppBar>
			<Drawer variant="permanent" open={open}>
				<DrawerHeader>
					<IconButton
						onClick={handleDrawerClose}
						aria-label={open ? "Collapse navigation" : "Expand navigation"}>
						{theme.direction === "rtl" ? (
							<ChevronRightIcon />
						) : (
							<ChevronLeftIcon />
						)}
					</IconButton>
				</DrawerHeader>
				<Divider />
				<List>
					<ListItem
						key={"home"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/home"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<HomeIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Home"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"Surgery"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/surgeries"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<LocalHospitalIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Surgery"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"ُEquipments"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/equipments"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<VaccinesIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Equipments"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>
				</List>
				<Divider />
				<List>
					<ListItem
						key={"open-slots"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/surgeries-open-slots"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<MedicalServicesIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Open Slots"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"Role Management"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/consultant/roles"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<AssignmentIndTwoTone />
							</ListItemIcon>
							<ListItemText
								primary={"Role Management"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"Request Management"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/surgery-requests-management"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<PendingActionsIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Requests Management"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>
					<ListItem
						key={"Admin Pannel"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/admin"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<AdminPanelSettingsIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Admin Pannel"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"surgical-roles"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/surgical-roles"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<ThreePIcon />
							</ListItemIcon>
							<ListItemText
								primary={"Surgical Roles"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>

					<ListItem
						key={"procedure-types"}
						disablePadding
						sx={{
							display: "block",
							textDecoration: "none",
							color: theme.palette.text.primary,
							"&:visited": {
								color: theme.palette.text.primary,
							},
							"&:hover": {
								textDecoration: "none",
							},
						}}>
						<ListItemButton
							component={RouterLink}
							to="/procedure-types"
							sx={[
								{
									minHeight: 48,
									px: 2.5,
								},
								open
									? {
											justifyContent: "initial",
										}
									: {
											justifyContent: "center",
										},
							]}>
							<ListItemIcon
								sx={[
									{
										minWidth: 0,
										justifyContent: "center",
									},
									open
										? {
												mr: 3,
											}
										: {
												mr: "auto",
											},
								]}>
								<CallToActionIcon />
							</ListItemIcon>
							<ListItemText
								primary={"procedure-types"}
								sx={[
									open
										? {
												opacity: 1,
											}
										: {
												opacity: 0,
											},
								]}
							/>
						</ListItemButton>
					</ListItem>
				</List>
			</Drawer>
			{renderMobileMenu}
			{renderMenu}
		</Box>
	);
}
