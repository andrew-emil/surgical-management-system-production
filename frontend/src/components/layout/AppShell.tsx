import { useMemo, useState, type ReactNode } from "react";
import { NavLink, Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import {
	AppBar,
	Avatar,
	Box,
	Button,
	Chip,
	Divider,
	Drawer,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
	Toolbar,
	Typography,
	useMediaQuery,
	useTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import PersonIcon from "@mui/icons-material/Person";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { motion, useReducedMotion } from "motion/react";

import DarkModeButton from "../darkmodeButton";
import { useStateContext } from "../../context/contextprovider";
import { PageTransition } from "../ui/MotionPrimitives";
import {
	clinicalPalette,
	radii,
	spacingScale,
	typeScale,
	type ThemeMode,
} from "../../theme/tokens";

export interface NavItem {
	label: string;
	to: string;
	icon: ReactNode;
	section?: string;
}

const DRAWER_WIDTH = 256;

interface AppShellProps {
	/** The sections this area shows. Each becomes a link, so the router stays the only router. */
	nav: NavItem[];
	/** Shown in the top bar, next to the section list. */
	title: string;
	children: ReactNode;
}

/**
 * The admin chrome: a section list on the left, a top bar, and one `main` landmark for the page.
 * Built on MUI directly rather than a shell library, so there is exactly one router in the app and
 * one place that decides how a page is framed.
 */
export function AppShell({ nav, title, children }: AppShellProps) {
	const theme = useTheme();
	const tokens = clinicalPalette[theme.palette.mode as ThemeMode];
	const prefersReduced = useReducedMotion();
	const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
	const { pathname } = useLocation();
	const [mobileOpen, setMobileOpen] = useState(false);
	const [accountAnchor, setAccountAnchor] = useState<null | HTMLElement>(null);
	const navigate = useNavigate();
	const { logout, user } = useStateContext();

	const accountMenuId = "admin-account-menu";

	const activeItem = useMemo(
		() =>
			nav.find((item) =>
				item.to === "/admin" ? pathname === item.to : pathname.startsWith(item.to)
			),
		[nav, pathname]
	);

	const groupedNav = useMemo(() => {
		const groups: Array<{ section: string | null; items: NavItem[] }> = [];
		for (const item of nav) {
			const section = item.section ?? null;
			const existing = groups.find((g) => g.section === section);
			if (existing) {
				existing.items.push(item);
			} else {
				groups.push({ section, items: [item] });
			}
		}
		return groups;
	}, [nav]);

	const activePillTransition = prefersReduced
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 500, damping: 35, mass: 1 };

	const brandHeader = (
		<Box
			sx={{
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				minHeight: 64,
				px: `${spacingScale.md}px`,
				gap: 1,
			}}>
			<Box
				component={RouterLink}
				to="/admin/dashboard"
				onClick={() => setMobileOpen(false)}
				sx={{
					display: "flex",
					alignItems: "center",
					gap: 1.25,
					textDecoration: "none",
					minWidth: 0,
				}}>
				<Box
					sx={{
						width: 32,
						height: 32,
						flexShrink: 0,
						display: "grid",
						placeItems: "center",
						borderRadius: `${radii.md}px`,
						backgroundColor: tokens.primary,
						color: theme.palette.mode === "dark" ? tokens.canvas : tokens.onPrimaryBorder,
					}}>
					<LocalHospitalIcon sx={{ fontSize: 18 }} />
				</Box>
				<Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
					<Typography
						noWrap
						sx={{
							...typeScale.subtitle,
							color: tokens.textPrimary,
							letterSpacing: "-0.02em",
						}}>
						Surgical Web
					</Typography>
					<Chip
						label="Admin"
						size="small"
						sx={{
							height: 20,
							fontSize: "0.6875rem",
							fontWeight: 600,
							letterSpacing: "0.02em",
							backgroundColor: tokens.primaryWash,
							color: tokens.primary,
							"& .MuiChip-label": { px: 0.75 },
						}}
					/>
				</Box>
			</Box>
		</Box>
	);

	const navigation = (
		<Box
			component="nav"
			aria-label={title}
			sx={{ flex: 1, overflowY: "auto", py: 1.5, px: 0.5 }}>
			{groupedNav.map((group, groupIndex) => (
				<Box
					key={group.section ?? `group-${groupIndex}`}
					sx={{ mb: groupIndex === groupedNav.length - 1 ? 0 : 2 }}>
					{group.section && (
						<Typography
							sx={{
								...typeScale.label,
								textTransform: "uppercase",
								fontSize: "0.6875rem",
								color: tokens.textMuted,
								px: `${spacingScale.md}px`,
								pb: 0.75,
								display: "block",
							}}>
							{group.section}
						</Typography>
					)}
					<List dense disablePadding>
						{group.items.map((item) => {
							const isActive =
								item.to === "/admin"
									? pathname === item.to
									: pathname.startsWith(item.to);
							return (
								<ListItem key={item.to} disablePadding>
									<ListItemButton
										component={NavLink}
										to={item.to}
										end={item.to === "/admin"}
										onClick={() => setMobileOpen(false)}
										sx={{
											position: "relative",
											minHeight: 40,
											mx: 1,
											my: 0.25,
											px: 1.5,
											borderRadius: `${radii.md}px`,
											overflow: "hidden",
											color: isActive ? tokens.primary : tokens.textSecondary,
											backgroundColor: "transparent",
											"&:hover": {
												backgroundColor: isActive ? "transparent" : tokens.surfaceMuted,
												color: isActive ? tokens.primary : tokens.textPrimary,
											},
											"&.active": {
												backgroundColor: "transparent",
												color: tokens.primary,
												fontWeight: 600,
											},
										}}>
										{isActive && (
											<motion.span
												layoutId="admin-nav-active-pill"
												transition={activePillTransition}
												aria-hidden="true"
												style={{
													position: "absolute",
													inset: 0,
													borderRadius: radii.md,
													backgroundColor: tokens.primaryWash,
													zIndex: 0,
												}}
											/>
										)}
										<ListItemIcon
											sx={{
												position: "relative",
												zIndex: 1,
												minWidth: 34,
												color: "inherit",
											}}>
											{item.icon}
										</ListItemIcon>
										<ListItemText
											primary={item.label}
											primaryTypographyProps={{
												noWrap: true,
												sx: {
													fontSize: "0.875rem",
													fontWeight: isActive ? 600 : 500,
													color: "inherit",
												},
											}}
											sx={{ position: "relative", zIndex: 1 }}
										/>
									</ListItemButton>
								</ListItem>
							);
						})}
					</List>
				</Box>
			))}
		</Box>
	);

	const sidebarFooter = (
		<>
			<Divider />
			<Box
				sx={{
					display: "flex",
					alignItems: "center",
					gap: 1.25,
					px: `${spacingScale.md}px`,
					py: 1.5,
					minHeight: 60,
				}}>
				<Avatar
					src={user?.avatarUrl ?? undefined}
					sx={{
						width: 34,
						height: 34,
						fontSize: "0.8125rem",
						fontWeight: 600,
						backgroundColor: tokens.primaryWash,
						color: tokens.primary,
					}}>
					{user?.name?.[0]?.toUpperCase() ?? <PersonIcon fontSize="small" />}
				</Avatar>
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography
						noWrap
						sx={{
							fontSize: "0.8125rem",
							fontWeight: 600,
							lineHeight: 1.3,
							color: tokens.textPrimary,
						}}>
						{user?.name ?? "Administrator"}
					</Typography>
					<Typography
						noWrap
						sx={{
							fontSize: "0.75rem",
							lineHeight: 1.3,
							color: tokens.textMuted,
						}}>
						{user?.role?.name ?? "Admin"}
					</Typography>
				</Box>
			</Box>
		</>
	);

	return (
		<Box sx={{ display: "flex", minHeight: "100vh", backgroundColor: tokens.canvas }}>
			<AppBar
				position="fixed"
				color="inherit"
				elevation={0}
				sx={{
					backgroundColor: "var(--bg-glass)",
					backdropFilter: "saturate(180%) blur(14px)",
					WebkitBackdropFilter: "saturate(180%) blur(14px)",
					borderBottom: `1px solid ${tokens.borderSubtle}`,
					width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
					ml: { md: `${DRAWER_WIDTH}px` },
				}}>
				<Toolbar sx={{ gap: 1, minHeight: { xs: 56, md: 64 } }}>
					{!isDesktop && (
						<IconButton
							edge="start"
							aria-label="Open navigation"
							aria-expanded={mobileOpen}
							onClick={() => setMobileOpen(true)}>
							<MenuIcon />
						</IconButton>
					)}

					<Box
						sx={{
							display: "flex",
							alignItems: "center",
							gap: 0.5,
							minWidth: 0,
							flexGrow: 1,
						}}>
						<Typography
							component="p"
							variant="body2"
							sx={{
								color: activeItem ? tokens.textSecondary : tokens.textPrimary,
								fontWeight: activeItem ? 500 : 600,
								display: { xs: activeItem ? "none" : "block", sm: "block" },
							}}>
							{title}
						</Typography>
						{activeItem && (
							<>
								<ChevronRightRounded
									sx={{
										fontSize: 16,
										color: tokens.textMuted,
										display: { xs: "none", sm: "block" },
									}}
								/>
								<Typography
									component="p"
									variant="subtitle2"
									noWrap
									sx={{
										fontSize: "0.875rem",
										fontWeight: 600,
										letterSpacing: "-0.01em",
										color: tokens.textPrimary,
									}}>
									{activeItem.label}
								</Typography>
							</>
						)}
					</Box>

					<Button
						component={RouterLink}
						to="/home"
						size="small"
						variant="outlined"
						startIcon={<ArrowBackRounded sx={{ fontSize: 16 }} />}
						sx={{
							display: { xs: "none", sm: "inline-flex" },
							px: 1.75,
							py: 0.625,
							fontSize: "0.8125rem",
							borderColor: tokens.borderDefault,
							color: tokens.textSecondary,
							"&:hover": {
								borderColor: tokens.borderStrong,
								backgroundColor: tokens.surfaceMuted,
								color: tokens.textPrimary,
							},
						}}>
						Workspace
					</Button>

					<DarkModeButton compact />

					{/* A person icon rather than initials: initials are visible text, and an accessible
					name that does not contain them is the label-content mismatch axe flags. */}
					<IconButton
						aria-label="Account menu"
						aria-controls={accountMenuId}
						aria-haspopup="true"
						onClick={(event) => setAccountAnchor(event.currentTarget)}
						sx={{
							ml: 0.25,
							border: `1px solid ${tokens.borderSubtle}`,
							backgroundColor: tokens.surface,
							"&:hover": { backgroundColor: tokens.surfaceMuted },
						}}>
						<PersonIcon fontSize="small" />
					</IconButton>
					<Menu
						id={accountMenuId}
						anchorEl={accountAnchor}
						open={accountAnchor !== null}
						onClose={() => setAccountAnchor(null)}
						anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
						transformOrigin={{ vertical: "top", horizontal: "right" }}
						slotProps={{
							paper: {
								sx: {
									mt: 1,
									minWidth: 210,
									borderRadius: `${radii.md}px`,
									border: `1px solid ${tokens.borderSubtle}`,
									backgroundColor: tokens.surfaceElevated,
									boxShadow: "var(--shadow-elevated)",
								},
							},
						}}>
						{user && (
							<Box sx={{ px: 2, py: 1.25, borderBottom: `1px solid ${tokens.borderSubtle}` }}>
								<Typography variant="body2" sx={{ fontWeight: 600, color: tokens.textPrimary }} noWrap>
									{user.name ?? "Administrator"}
								</Typography>
								{user.email && (
									<Typography variant="caption" sx={{ color: tokens.textMuted }} noWrap display="block">
										{user.email}
									</Typography>
								)}
							</Box>
						)}
						<MenuItem
							sx={{ py: 1, fontSize: "0.875rem", display: { sm: "none" } }}
							onClick={() => {
								setAccountAnchor(null);
								navigate("/home");
							}}>
							Back to workspace
						</MenuItem>
						<MenuItem
							sx={{ py: 1, fontSize: "0.875rem" }}
							onClick={() => {
								setAccountAnchor(null);
								navigate("/account");
							}}>
							My account
						</MenuItem>
						<MenuItem
							sx={{ py: 1, fontSize: "0.875rem", color: tokens.danger }}
							onClick={() => {
								setAccountAnchor(null);
								// Server-side too: POST /api/auth/logout clears the refresh cookie.
								void logout();
							}}>
							Log Out
						</MenuItem>
					</Menu>
				</Toolbar>
			</AppBar>

			<Box component="aside" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: 0 }}>
				{isDesktop ? (
					<Drawer
						variant="permanent"
						open
						sx={{
							"& .MuiDrawer-paper": {
								width: DRAWER_WIDTH,
								boxSizing: "border-box",
								display: "flex",
								flexDirection: "column",
								backgroundColor: tokens.surface,
								borderRight: `1px solid ${tokens.borderSubtle}`,
							},
						}}>
						{brandHeader}
						<Divider />
						{navigation}
						{sidebarFooter}
					</Drawer>
				) : (
					<Drawer
						variant="temporary"
						open={mobileOpen}
						onClose={() => setMobileOpen(false)}
						ModalProps={{ keepMounted: true }}
						sx={{
							"& .MuiDrawer-paper": {
								width: DRAWER_WIDTH,
								display: "flex",
								flexDirection: "column",
								backgroundColor: tokens.surface,
							},
						}}>
						{brandHeader}
						<Divider />
						{navigation}
						{sidebarFooter}
					</Drawer>
				)}
			</Box>

			<Box
				component="main"
				id="main-content"
				sx={{
					flexGrow: 1,
					minWidth: 0,
					px: { xs: 2, md: 4 },
					py: { xs: 2, md: 4 },
					mt: { xs: 7, md: 8 },
				}}>
				<Box sx={{ maxWidth: 1200, mx: "auto" }}>
					<PageTransition>{children}</PageTransition>
				</Box>
			</Box>
		</Box>
	);
}
