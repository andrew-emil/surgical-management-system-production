import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
	fetchMe,
	logout as logoutRequest,
	type AuthUser,
} from "../api/auth";
import { queryKeys } from "../api/queryClient";
import { setAccessToken, subscribeToAccessToken } from "../api/tokenStore";
import { ensureSession, resetSession, setSession } from "../api/session";
import { onSessionExpired } from "../axiosClient";
import {
	startNotifications,
	stopNotifications,
} from "../realtime/notificationConnection";

/**
 * loading   the app is asking the API whether the refresh cookie is still good
 * anonymous no session
 * authenticated /api/auth/me answered
 */
export type AuthStatus = "loading" | "anonymous" | "authenticated";

export interface UserSettings {
	theme: "light" | "dark" | string;
	language: string;
}

type SettingsPatch = Partial<UserSettings> | string;

interface ContextValue {
	status: AuthStatus;
	isAuthenticated: boolean;
	/** The access token, in memory only. Here so components can show "signed in" state. */
	token: string | null;
	user: AuthUser | null;
	settings: UserSettings;
	setSettings: (newSettings: SettingsPatch) => void;
	/** Called after verify: the API has already set the refresh cookie and the token is in memory. */
	signIn: (user: AuthUser) => void;
	/** Clears the refresh cookie server-side, then every trace of the session in the browser. */
	logout: () => Promise<void>;
	/** Re-reads /api/auth/me, e.g. after the profile was edited. */
	reloadUser: () => Promise<void>;
}

const defaultSettings: UserSettings = { theme: "light", language: "en" };

const StateContext = createContext<ContextValue>({
	status: "loading",
	isAuthenticated: false,
	token: null,
	user: null,
	settings: defaultSettings,
	setSettings: () => {},
	signIn: () => {},
	logout: async () => {},
	reloadUser: async () => {},
});

export const ContextProvider = ({ children }: { children: ReactNode }) => {
	const queryClient = useQueryClient();
	const [status, setStatus] = useState<AuthStatus>("loading");
	const [user, setUser] = useState<AuthUser | null>(null);
	const [token, setToken] = useState<string | null>(null);
	const [settings, _setSettings] = useState<UserSettings>(() => {
		const savedSettings = localStorage.getItem("user_settings");
		try {
			return savedSettings
				? (JSON.parse(savedSettings) as UserSettings)
				: defaultSettings;
		} catch {
			return defaultSettings;
		}
	});

	useEffect(() => subscribeToAccessToken(setToken), []);

	// One session bootstrap per app load: the access token is never persisted, so a hard refresh
	// gets a new one from the HttpOnly refresh cookie, then asks the API who the user is.
	useEffect(() => {
		let active = true;

		// ensureSession() is shared with the route loaders, so the token is restored once and a
		// loader never sends a request before it exists.
		const bootstrap = async () => {
			const result = await ensureSession();
			if (!active) return;

			if (!result) {
				setStatus("anonymous");
				return;
			}

			setUser(result.user);
			setStatus("authenticated");
		};

		void bootstrap();

		return () => {
			active = false;
		};
	}, []);

	const clearSession = useCallback(() => {
		resetSession();
		setSession(null);
		setAccessToken(null);
		setUser(null);
		setStatus("anonymous");
		queryClient.clear();
		void stopNotifications();
	}, [queryClient]);

	// A request came back 401 and refreshing did not help: the session is over.
	useEffect(() => onSessionExpired(clearSession), [clearSession]);

	// One SignalR connection while signed in, torn down on sign out.
	useEffect(() => {
		if (status === "authenticated") void startNotifications();
		else void stopNotifications();
	}, [status]);

	const setSettings = useCallback((newSettings: SettingsPatch) => {
		const patch: Partial<UserSettings> =
			typeof newSettings === "string" ? { theme: newSettings } : newSettings;

		_setSettings((prev) => {
			const updatedSettings = { ...prev, ...patch };
			localStorage.setItem("user_settings", JSON.stringify(updatedSettings));
			return updatedSettings;
		});
	}, []);

	const signIn = useCallback(
		(signedInUser: AuthUser) => {
			setUser(signedInUser);
			setSession(signedInUser);
			setStatus("authenticated");
			queryClient.setQueryData(queryKeys.me, signedInUser);
		},
		[queryClient]
	);

	const logout = useCallback(async () => {
		try {
			await logoutRequest();
		} finally {
			clearSession();
		}
	}, [clearSession]);

	const reloadUser = useCallback(async () => {
		const me = await fetchMe();
		setUser(me);
		queryClient.setQueryData(queryKeys.me, me);
	}, [queryClient]);

	return (
		<StateContext.Provider
			value={{
				status,
				isAuthenticated: status === "authenticated",
				token,
				user,
				settings,
				setSettings,
				signIn,
				logout,
				reloadUser,
			}}>
			{children}
		</StateContext.Provider>
	);
};

export const useStateContext = () => useContext(StateContext);
