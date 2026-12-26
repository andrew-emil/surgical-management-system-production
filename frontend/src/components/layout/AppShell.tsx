import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
	AppBar,
	Box,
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
import { useNavigate } from "react-router-dom";
import { useState as useReactState } from "react";

import DarkModeButton from "../darkmodeButton";
import { useStateContext } from "../../context/contextprovider";
import { PageTransition } from "../ui/MotionPrimitives";

export interface NavItem {
	label: string;
	to: string;
	icon: ReactNode;
}

const DRAWER_WIDTH = 248;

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
	const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
	const [mobileOpen, setMobileOpen] = useState(false);
	const [accountAnchor, setAccountAnchor] = useReactState<null | HTMLElement>(null);
	const navigate = useNavigate();
	const { logout } = useStateContext();

	// The admin area used to carry the title and nothing else, so the theme toggle and the way out
	// of the session existed on every other screen and not on these.
	const accountMenuId = "admin-account-menu";

	const navigation = (
		<Box component="nav" aria-label={title} sx={{ py: 1 }}>
			<List dense disablePadding>
				{nav.map((item) => (
					<ListItem key={item.to} disablePadding>
					<ListItemButton
						component={NavLink}
						to={item.to}
						end={item.to === "/admin"}
						onClick={() => setMobileOpen(false)}
						sx={{
							mx: 1,
							borderRadius: 2,
							"&.active": {
								backgroundColor: "action.selected",
								fontWeight: 600,
							},
						}}>
						<ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
						<ListItemText primary={item.label} />
					</ListItemButton>
					</ListItem>
				))}
			</List>
		</Box>
	);

	return (
		<Box sx={{ display: "flex", minHeight: "100vh", backgroundColor: "background.default" }}>
			<AppBar
				position="fixed"
				color="inherit"
				elevation={0}
				sx={{
					borderBottom: "1px solid",
					borderColor: "divider",
					width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
					ml: { md: `${DRAWER_WIDTH}px` },
				}}>
				<Toolbar sx={{ gap: 1 }}>
					{!isDesktop && (
						<IconButton
							edge="start"
							aria-label="Open navigation"
							aria-expanded={mobileOpen}
							onClick={() => setMobileOpen(true)}>
							<MenuIcon />
						</IconButton>
					)}
					<Typography component="p" variant="subtitle1" sx={{ fontWeight: 600, flexGrow: 1 }}>
						{title}
					</Typography>
					<DarkModeButton compact />
					{/* A person icon rather than initials: initials are visible text, and an accessible
					name that does not contain them is the label-content mismatch axe flags. */}
					<IconButton
						aria-label="Account menu"
						aria-controls={accountMenuId}
						aria-haspopup="true"
						onClick={(event) => setAccountAnchor(event.currentTarget)}
						sx={{ ml: 0.5 }}>
						<PersonIcon />
					</IconButton>
					<Menu
						id={accountMenuId}
						anchorEl={accountAnchor}
						open={accountAnchor !== null}
						onClose={() => setAccountAnchor(null)}
						anchorOrigin={{ vertical: "top", horizontal: "right" }}
						transformOrigin={{ vertical: "top", horizontal: "right" }}>
						<MenuItem
							onClick={() => {
								setAccountAnchor(null);
								navigate("/account");
							}}>
							My account
						</MenuItem>
						<MenuItem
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
								borderRight: "1px solid",
								borderColor: "divider",
							},
						}}>
						<Toolbar>
							<Typography variant="h6" component="p">
								Admin
							</Typography>
						</Toolbar>
						<Divider />
						{navigation}
					</Drawer>
				) : (
					<Drawer
						variant="temporary"
						open={mobileOpen}
						onClose={() => setMobileOpen(false)}
						ModalProps={{ keepMounted: true }}
						sx={{ "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}>
						<Toolbar>
							<Typography variant="h6" component="p">
								Admin
							</Typography>
						</Toolbar>
						<Divider />
						{navigation}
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
