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
import { motion, useReducedMotion } from "motion/react";
import NotificationsNoneRounded from "@mui/icons-material/NotificationsNoneRounded";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";

/** The user shape this header reads. Replaced by the typed /api/auth/me user in phase 3. */
interface DrawerUser {
	id?: string;
	name?: string;
	email?: string;
	avatarUrl?: string | null;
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

// The bar is a frosted glass surface, so the search field is a refined muted well with a crisp teal focus ring.
const Search = styled("div")(({ theme }) => {
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	return {
		position: "relative",
		display: "flex",
		alignItems: "center",
		borderRadius: 999,
		backgroundColor: tokens.surfaceMuted,
		color: tokens.textSecondary,
		border: `1px solid transparent`,
		transition: "background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease",
		"&:hover": {
			borderColor: tokens.borderDefault,
		},
		"&:focus-within": {
			backgroundColor: tokens.surface,
			borderColor: tokens.primary,
			boxShadow: "0 0 0 3px var(--ring-focus)",
		},
		marginRight: theme.spacing(1),
		marginLeft: 0,
		// At xs the search shares the bar with the menu button and the actions, so it may shrink;
		// without this it pushed the brand lockup under the field.
		flex: "1 1 auto",
		minWidth: 0,
		width: "auto",
		[theme.breakpoints.up("sm")]: {
			marginLeft: theme.spacing(2.5),
			marginRight: theme.spacing(2),
			flex: "0 1 460px",
		},
	};
});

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
		width: "100%",
		backgroundColor: "transparent",
		border: "none",
		boxShadow: "none",
		paddingRight: theme.spacing(1.5),
	},

	"& .MuiOutlinedInput-notchedOutline": {
		border: "none",
	},

	"& .MuiInputBase-input": {
		width: "100%",
		padding: theme.spacing(1.05, 1.5),
		fontSize: "0.9375rem",
		[theme.breakpoints.down("sm")]: {
			fontSize: "0.875rem",
			padding: theme.spacing(0.9, 1),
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
	const prefersReduced = useReducedMotion();
	const selected = to === "/home" ? pathname === to : pathname.startsWith(to);

	const indicatorTransition = prefersReduced
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 500, damping: 35, mass: 1 };

	return (
		<ListItem disablePadding sx={{ display: "block" }}>
			<Tooltip title={open ? "" : label} placement="right" arrow disableHoverListener={open}>
				<ListItemButton
					component={RouterLink}
					to={to}
					onClick={onNavigate}
					aria-current={selected ? "page" : undefined}
					sx={{
						minHeight: 42,
						px: open ? `${spacingScale.md}px` : 0,
						justifyContent: open ? "initial" : "center",
						position: "relative",
						borderRadius: `${radii.md}px`,
						transition: "background-color 150ms ease, color 150ms ease",
						color: selected ? tokens.primary : tokens.textSecondary,
						"&:hover": {
							backgroundColor: selected ? tokens.primaryWash : tokens.surfaceMuted,
							color: selected ? tokens.primary : tokens.textPrimary,
						},
						"&.Mui-selected, &[aria-current='page']": {
							backgroundColor: tokens.primaryWash,
							color: tokens.primary,
							fontWeight: 600,
							"& .MuiListItemIcon-root": { color: tokens.primary },
						},
					}}>
					{selected && (
						<motion.span
							layoutId="drawer-active-indicator"
							transition={indicatorTransition}
							aria-hidden="true"
							style={{
								position: "absolute",
								left: 0,
								top: 9,
								bottom: 9,
								width: 3,
								borderRadius: radii.pill,
								backgroundColor: tokens.primary,
							}}
						/>
					)}
					<ListItemIcon
						sx={{
							minWidth: open ? 38 : 0,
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
							sx: {
								fontSize: "0.9375rem",
								fontWeight: selected ? 600 : 500,
								color: "inherit",
							},
						}}
						sx={{ opacity: open ? 1 : 0, minWidth: 0, transition: "opacity 140ms ease" }}
					/>
				</ListItemButton>
			</Tooltip>
		</ListItem>
	);
}

export default function MiniDrawer() {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	const navigate = useNavigate();
	const [open, setOpen] = React.useState(false);
	const [isSearchFocused, setIsSearchFocused] = React.useState(false);
	const searchInputRef = React.useRef<HTMLInputElement | null>(null);

	// Global ⌘K / Ctrl+K shortcut to jump straight to surgery search; Escape blurs it.
	React.useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				searchInputRef.current?.focus();
			} else if (event.key === "Escape" && document.activeElement === searchInputRef.current) {
				searchInputRef.current?.blur();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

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

	const resolvedAvatar =
		userData?.avatarUrl ??
		(userData?.picture ? convertImage(userData.picture.data) : user?.avatarUrl ?? undefined);

	const displayName = userData?.name ?? user?.name ?? "Signed in";
	const displayEmail = userData?.email ?? user?.email ?? null;
	const displayRole = userData?.role?.name ?? user?.role?.name ?? "Member";

	const menuId = "primary-search-account-menu";
	const renderMenu = (
		<Menu
			anchorEl={anchorEl}
			anchorOrigin={{
				vertical: "bottom",
				horizontal: "right",
			}}
			id={menuId}
			keepMounted
			transformOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
			open={isMenuOpen}
			onClose={handleMenuClose}
			slotProps={{
				paper: {
					sx: {
						mt: 1,
						minWidth: 230,
						borderRadius: `${radii.lg}px`,
						border: `1px solid ${tokens.borderSubtle}`,
						backgroundColor: tokens.surfaceElevated,
						boxShadow: "var(--shadow-elevated)",
						overflow: "hidden",
					},
				},
				list: { sx: { py: 0 } },
			}}>
			<Box
				sx={{
					px: 2,
					py: 1.5,
					display: "flex",
					alignItems: "center",
					gap: 1.25,
					borderBottom: `1px solid ${tokens.borderSubtle}`,
					backgroundColor: tokens.surfaceMuted,
				}}>
				<Avatar
					src={resolvedAvatar}
					sx={{
						width: 36,
						height: 36,
						bgcolor: tokens.primaryWash,
						color: tokens.primary,
						fontSize: "0.875rem",
						fontWeight: 600,
					}}>
					{displayName[0]?.toUpperCase() ?? <Person fontSize="small" />}
				</Avatar>
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography noWrap sx={{ fontSize: "0.875rem", fontWeight: 600, color: tokens.textPrimary }}>
						{displayName}
					</Typography>
					{displayEmail && (
						<Typography noWrap sx={{ fontSize: "0.75rem", color: tokens.textSecondary }}>
							{displayEmail}
						</Typography>
					)}
					<Chip
						label={displayRole}
						size="small"
						sx={{
							mt: 0.5,
							height: 20,
							fontSize: "0.6875rem",
							fontWeight: 600,
							backgroundColor: tokens.primaryWash,
							color: tokens.primary,
							"& .MuiChip-label": { px: 0.75 },
						}}
					/>
				</Box>
			</Box>
			<Box sx={{ py: 0.5 }}>
				<MenuItem
					sx={{ py: 1, px: 2, fontSize: "0.875rem" }}
					onClick={() => {
						handleMenuClose();
						handleMyAccont();
					}}>
					My account
				</MenuItem>
				<MenuItem
					sx={{ py: 1, px: 2, fontSize: "0.875rem", color: tokens.danger }}
					onClick={handlelogout}>
					Log Out
				</MenuItem>
			</Box>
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
					{resolvedAvatar ? (
						<Avatar src={resolvedAvatar} sx={{ width: 28, height: 28 }} />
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
			<AppBar
				position="fixed"
				elevation={0}
				sx={{
					backgroundColor: "var(--bg-glass)",
					backdropFilter: "saturate(180%) blur(14px)",
					WebkitBackdropFilter: "saturate(180%) blur(14px)",
					borderBottom: `1px solid ${tokens.borderSubtle}`,
					color: tokens.textPrimary,
				}}>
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
							renderInput={(params: { InputProps: Record<string, unknown>; inputProps: Record<string, unknown>; [key: string]: unknown }) => {
								const incomingRef = (params.inputProps as { ref?: React.Ref<HTMLInputElement> }).ref;
								const setMergedRef = (node: HTMLInputElement | null) => {
									searchInputRef.current = node;
									if (typeof incomingRef === "function") {
										incomingRef(node);
									} else if (incomingRef && typeof incomingRef === "object") {
										(incomingRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
									}
								};
								return (
									<TextField
										{...params}
										placeholder="Search surgeries…"
										InputLabelProps={{ shrink: false }}
										onFocus={() => setIsSearchFocused(true)}
										onBlur={() => setIsSearchFocused(false)}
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
											htmlInput: {
												...params.inputProps,
												ref: setMergedRef,
											},
										}}
									/>
								);
							}}
						/>
						<Box
							aria-hidden="true"
							sx={{
								display: { xs: "none", sm: "inline-flex" },
								alignItems: "center",
								pr: 1.5,
								flexShrink: 0,
								opacity: isSearchFocused ? 0 : 1,
								transition: "opacity 140ms ease",
								pointerEvents: "none",
							}}>
							<span className="kbd-chip">⌘K</span>
						</Box>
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
							anchorEl={notificationAnchorEl}
							open={Boolean(notificationAnchorEl)}
							onClose={handleCloseNotifications}
							anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
							transformOrigin={{ vertical: "top", horizontal: "right" }}
							slotProps={{
								paper: {
									sx: {
										width: 380,
										maxWidth: "calc(100vw - 24px)",
										maxHeight: 460,
										mt: 1,
										borderRadius: `${radii.lg}px`,
										border: `1px solid ${tokens.borderSubtle}`,
										backgroundColor: tokens.surfaceElevated,
										boxShadow: "var(--shadow-elevated)",
										display: "flex",
										flexDirection: "column",
										overflow: "hidden",
									},
								},
								list: { sx: { p: 0, display: "flex", flexDirection: "column", maxHeight: 460 } },
							}}>
							<Box
								sx={{
									px: 2,
									py: 1.5,
									display: "flex",
									alignItems: "center",
									justifyContent: "space-between",
									borderBottom: `1px solid ${tokens.borderSubtle}`,
									flexShrink: 0,
								}}>
								<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
									<Typography sx={{ fontSize: "0.9375rem", fontWeight: 600, color: tokens.textPrimary }}>
										Notifications
									</Typography>
									{unreadCount > 0 && (
										<Chip
											label={unreadCount}
											size="small"
											sx={{
												height: 20,
												minWidth: 20,
												fontSize: "0.6875rem",
												fontWeight: 600,
												fontVariantNumeric: "tabular-nums",
												backgroundColor: tokens.primaryWash,
												color: tokens.primary,
												"& .MuiChip-label": { px: 0.75 },
											}}
										/>
									)}
								</Box>
								<Link
									component={RouterLink}
									to="/notifications"
									onClick={handleCloseNotifications}
									underline="hover"
									sx={{
										fontSize: "0.8125rem",
										fontWeight: 600,
										color: tokens.primary,
									}}>
									View all
								</Link>
							</Box>

							<Box sx={{ overflowY: "auto", flex: 1 }}>
								{notifications.map((notification) => (
									<MenuItem
										key={notification.id}
										sx={{
											borderBottom: `1px solid ${tokens.borderSubtle}`,
											"&:last-child": {
												borderBottom: "none",
											},
											px: 2,
											py: 1.5,
											whiteSpace: "normal",
											alignItems: "flex-start",
											backgroundColor: notification.read ? "transparent" : tokens.primaryWash,
											"&:hover": {
												backgroundColor: tokens.surfaceMuted,
											},
										}}
										onClick={() => {
											handleCloseNotifications();
											void markAsRead(notification.id, notification.type);
										}}>
										<Box
											sx={{
												width: "100%",
												display: "flex",
												gap: 1.25,
												alignItems: "flex-start",
											}}>
											<Circle
												sx={{
													color: notification.read ? "transparent" : tokens.primary,
													fontSize: 8,
													mt: "7px",
													flexShrink: 0,
												}}
											/>
											<Box
												sx={{
													flexGrow: 1,
													minWidth: 0,
													display: "flex",
													flexDirection: "column",
													gap: 0.5,
												}}>
												<Notification notification={notification} />
												<Typography
													variant="caption"
													sx={{
														color: tokens.textMuted,
														alignSelf: "flex-end",
														fontSize: "0.75rem",
														fontVariantNumeric: "tabular-nums",
														whiteSpace: "nowrap",
													}}>
													{notification.datetime}
												</Typography>
											</Box>
										</Box>
									</MenuItem>
								))}
								{notifications.length === 0 && (
									<Box
										sx={{
											display: "flex",
											flexDirection: "column",
											alignItems: "center",
											justifyContent: "center",
											textAlign: "center",
											px: 3,
											py: 5,
											gap: 1,
										}}>
										<Box
											sx={{
												width: 44,
												height: 44,
												borderRadius: "50%",
												display: "grid",
												placeItems: "center",
												backgroundColor: tokens.surfaceMuted,
												color: tokens.textMuted,
												mb: 0.5,
											}}>
											<NotificationsNoneRounded sx={{ fontSize: 22 }} />
										</Box>
										<Typography
											sx={{
												fontSize: "0.875rem",
												fontWeight: 600,
												color: tokens.textPrimary,
											}}>
											You&apos;re all caught up
										</Typography>
										<Typography
											variant="caption"
											sx={{
												color: tokens.textSecondary,
												maxWidth: 240,
												lineHeight: 1.5,
											}}>
											Schedule updates, invites, and role notices will appear here.
										</Typography>
									</Box>
								)}
							</Box>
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
							color="inherit"
							sx={{ p: 0.75 }}>
							{resolvedAvatar ? (
								<Avatar src={resolvedAvatar} sx={{ width: 32, height: 32 }} />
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
							bgcolor: tokens.primaryWash,
							color: tokens.primary,
							fontSize: "0.8125rem",
							fontWeight: 600,
						}}
						src={resolvedAvatar}>
						{displayName[0]?.toUpperCase() ?? <Person />}
					</Avatar>
					{open && (
						<Box sx={{ minWidth: 0, flex: 1 }}>
							<Typography
								noWrap
								sx={{
									...typeScale.caption,
									fontWeight: 600,
									color: tokens.textPrimary,
								}}>
								{displayName}
							</Typography>
							<Typography
								noWrap
								sx={{
									...typeScale.caption,
									color: tokens.textMuted,
								}}>
								{displayRole}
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
