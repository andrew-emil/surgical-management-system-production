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
import {
	clinicalPalette,
	radii,
	spacingScale,
	typeScale,
	type ThemeMode,
} from "../theme/tokens";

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
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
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
import Person from "@mui/icons-material/Person";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../api/queryClient";
import ThreePIcon from "@mui/icons-material/ThreeP";

// Wide enough for the longest label ("Requests Management") at 16px with the icon and the
// section padding: a clipped label is a broken row, not a compact one.
const drawerWidth = 296;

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
	marginRight: theme.spacing(1),
	marginLeft: 0,
	// At xs the search shares the bar with the menu button and the actions, so it may shrink;
	// without this it pushed the brand lockup under the field.
	flex: "1 1 auto",
	minWidth: 0,
	width: "auto",
	[theme.breakpoints.up("sm")]: {
		marginLeft: theme.spacing(3),
		marginRight: theme.spacing(2),
		flex: "0 1 480px",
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

/** The drawer's sections, in the order a surgeon moves through the day. */
const navSections = [
	{
		label: "Workspace",
		items: [
			{ to: "/home", label: "Home", icon: <HomeIcon /> },
			{ to: "/surgeries", label: "Surgery", icon: <LocalHospitalIcon /> },
			{ to: "/equipments", label: "Equipments", icon: <VaccinesIcon /> },
			{ to: "/surgeries-open-slots", label: "Open Slots", icon: <MedicalServicesIcon /> },
		],
	},
	{
		label: "Team",
		items: [
			{
				to: "/consultant/roles",
				label: "Role Management",
				icon: <AssignmentIndTwoTone />,
			},
			{
				to: "/surgery-requests-management",
				label: "Requests Management",
				icon: <PendingActionsIcon />,
			},
		],
	},
	{
		label: "Admin",
		items: [
			{ to: "/admin", label: "Admin Panel", icon: <AdminPanelSettingsIcon /> },
			{ to: "/surgical-roles", label: "Surgical Roles", icon: <ThreePIcon /> },
			{ to: "/procedure-types", label: "Procedure Types", icon: <CallToActionIcon /> },
		],
	},
];

/**
 * One navigation row. It knows the current path, so the section you are in is marked instead of
 * the drawer being a list of identical links.
 */
function NavItem({
	to,
	label,
	icon,
	open,
	onNavigate,
}: {
	to: string;
	label: string;
	icon: React.ReactNode;
	open: boolean;
	onNavigate: () => void;
}) {
	const { pathname } = useLocation();
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	const selected = to === "/home" ? pathname === to : pathname.startsWith(to);

	return (
		<ListItem disablePadding sx={{ display: "block" }}>
			<ListItemButton
				component={RouterLink}
				to={to}
				onClick={onNavigate}
				aria-current={selected ? "page" : undefined}
				sx={{
					minHeight: 44,
					px: open ? `${spacingScale.md}px` : 0,
					justifyContent: open ? "initial" : "center",
					position: "relative",
					"&.Mui-selected, &[aria-current='page']": {
						backgroundColor: tokens.primaryWash,
						color: tokens.primary,
						fontWeight: 600,
						"& .MuiListItemIcon-root": { color: tokens.primary },
						// A quiet marker on the rail edge, so the current section reads even at a
						// glance with the labels hidden.
						"&::before": open
							? {
									content: '""',
									position: "absolute",
									left: 0,
									top: 10,
									bottom: 10,
									width: 3,
									borderRadius: `${radii.pill}px`,
									backgroundColor: tokens.primary,
								}
							: {},
					},
				}}>
				<ListItemIcon
					sx={{
						minWidth: open ? 40 : 0,
						justifyContent: "center",
						mr: open ? 0 : "auto",
						color: "inherit",
					}}>
					{icon}
				</ListItemIcon>
				<ListItemText
					primary={label}
					primaryTypographyProps={{
						noWrap: true,
						sx: { ...typeScale.body, color: "inherit" },
					}}
					sx={{ opacity: open ? 1 : 0, minWidth: 0 }}
				/>
			</ListItemButton>
		</ListItem>
	);
}

export default function MiniDrawer() {
	const theme = useTheme();
	const navigate = useNavigate();
	const [open, setOpen] = React.useState(false);

	// The drawer is fixed and the page is a sibling, so the page reads the rail width from a CSS
	// variable rather than the two pieces having to share state. Opening the rail pushes the page
	// instead of covering it.
	React.useEffect(() => {
		document.documentElement.style.setProperty(
			"--rail-width",
			open ? `${drawerWidth}px` : "65px"
		);
	}, [open]);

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

	// GET /api/users answers the profile object itself; the old code read .user off it, so the
	// avatar was always the fallback icon.
	const profileQuery = useQuery({
		queryKey: queryKeys.profile,
		queryFn: async () => {
			const { data } = await axiosClient.get<DrawerUser>("/users");
			return data;
		},
	});
	const userData = profileQuery.data ?? null;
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
	// Notifications come from useNotifications (GET /api/notifications), not from a second fetch
	// here: /notification/{userId} does not exist and the duplicate call only produced a 404.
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

	// The search's options: GET /api/surgeries answers a paged list, so the drawer reads title and
	// id from its items.
	const surgeriesQuery = useQuery({
		queryKey: queryKeys.surgeries("search"),
		queryFn: async () => {
			const { data } = await axiosClient.get<{ items?: Array<{ id: string; title: string }> }>(
				"/surgeries"
			);
			return (data.items ?? []).map((row) => ({ id: row.id, name: row.title }));
		},
	});
	const userSurgeries: SurgeryOption[] = surgeriesQuery.data ?? [];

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

					{/* One lockup: the mark and the wordmark together, the same pair the drawer opens
					    with, so the two pieces of chrome read as one system. */}
					<Link
						component={RouterLink}
						to="/home"
						noWrap
						sx={{
							display: "flex",
							alignItems: "center",
							gap: `${spacingScale.sm}px`,
							textDecoration: "none",
							mr: `${spacingScale.sm}px`,
						}}
						underline="none">
						<Box
							sx={{
								width: 32,
								height: 32,
								flexShrink: 0,
								display: "grid",
								placeItems: "center",
								borderRadius: `${radii.md}px`,
								backgroundColor: clinicalPalette[theme.palette.mode as ThemeMode].primary,
								color: clinicalPalette[theme.palette.mode as ThemeMode].canvas,
							}}>
							<LocalHospitalIcon sx={{ fontSize: 18 }} />
						</Box>
						<Typography
							sx={{
								...typeScale.subtitle,
								color: clinicalPalette[theme.palette.mode as ThemeMode].textPrimary,
								display: { xs: "none", sm: "block" },
							}}>
							Surgical Web
						</Typography>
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
					<Divider
						orientation="vertical"
						flexItem
						sx={{ mx: `${spacingScale.sm}px`, display: { xs: "none", md: "block" }, my: 1.5 }}
					/>
					<Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.5 }}>
						<IconButton
							size="medium"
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
					<Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 0.5 }}>
						{/* Reachable without opening the overflow menu: the theme is a preference a
						    phone user changes as often as anyone else. */}
						<DarkModeButton compact />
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
				{/* The drawer and the header share one brand lockup, so the app has a single
				    identity instead of a wordmark in the bar and a bare chevron in the rail. */}
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: open ? "space-between" : "center",
						gap: `${spacingScale.sm}px`,
						minHeight: 64,
						px: open ? `${spacingScale.md}px` : 0,
					}}>
					<Box sx={{ display: "flex", alignItems: "center", gap: `${spacingScale.sm}px`, minWidth: 0 }}>
						<Box
							sx={{
								width: 32,
								height: 32,
								flexShrink: 0,
								display: "grid",
								placeItems: "center",
								borderRadius: `${radii.md}px`,
								backgroundColor: clinicalPalette[theme.palette.mode as ThemeMode].primary,
								color: clinicalPalette[theme.palette.mode as ThemeMode].canvas,
							}}>
							<LocalHospitalIcon sx={{ fontSize: 18 }} />
						</Box>
						{open && (
							<Typography
								sx={{
									...typeScale.subtitle,
									color: clinicalPalette[theme.palette.mode as ThemeMode].textPrimary,
									whiteSpace: "nowrap",
								}}>
								Surgical Web
							</Typography>
						)}
					</Box>
				</Box>
				<Divider />
				<Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", py: `${spacingScale.sm}px` }}>
					{navSections.map((section) => (
						<Box key={section.label} sx={{ mb: `${spacingScale.sm}px` }}>
							{open && (
								<Typography
									sx={{
										...typeScale.label,
										textTransform: "uppercase",
										color: clinicalPalette[theme.palette.mode as ThemeMode].textMuted,
										px: `${spacingScale.lg}px`,
										pt: `${spacingScale.sm}px`,
										pb: `${spacingScale.xs}px`,
									}}>
									{section.label}
								</Typography>
							)}
							<List dense disablePadding>
								{section.items.map((item) => (
									<NavItem
										key={item.to}
										to={item.to}
										label={item.label}
										icon={item.icon}
										open={open}
										onNavigate={handleDrawerClose}
									/>
								))}
							</List>
						</Box>
					))}
				</Box>
				<Divider />
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						gap: `${spacingScale.sm}px`,
						px: open ? `${spacingScale.md}px` : 0,
						py: `${spacingScale.sm}px`,
						justifyContent: open ? "initial" : "center",
						minHeight: 56,
					}}>
					<Avatar
						sx={{
							width: 32,
							height: 32,
							bgcolor: clinicalPalette[theme.palette.mode as ThemeMode].surfaceMuted,
							color: clinicalPalette[theme.palette.mode as ThemeMode].textSecondary,
						}}
						src={user?.avatarUrl ?? undefined}>
						{user?.name?.[0] ?? <Person />}
					</Avatar>
					{open && (
						<Box sx={{ minWidth: 0, flex: 1 }}>
							<Typography
								noWrap
								sx={{
									...typeScale.caption,
									fontWeight: 600,
									color: clinicalPalette[theme.palette.mode as ThemeMode].textPrimary,
								}}>
								{user?.name ?? "Signed in"}
							</Typography>
							<Typography
								noWrap
								sx={{
									...typeScale.caption,
									color: clinicalPalette[theme.palette.mode as ThemeMode].textMuted,
								}}>
								{user?.role?.name ?? "Member"}
							</Typography>
						</Box>
					)}
					{/* One control, in the same place in both states: the rail can always be opened
					    and closed, and the icon says which way it will go. */}
					<IconButton
						size="small"
						onClick={open ? handleDrawerClose : handleDrawerOpen}
						aria-label={open ? "Collapse navigation" : "Expand navigation"}
						sx={{ ml: open ? 0 : "auto", mr: open ? 0 : "auto" }}>
						{open ? (
							theme.direction === "rtl" ? (
								<ChevronRightIcon fontSize="small" />
							) : (
								<ChevronLeftIcon fontSize="small" />
							)
						) : (
							<ChevronRightIcon fontSize="small" />
						)}
					</IconButton>
				</Box>
			</Drawer>
			{renderMobileMenu}
			{renderMenu}
		</Box>
	);
}
