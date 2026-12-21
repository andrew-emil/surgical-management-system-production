import { useContext, useState, createContext, useCallback, useEffect } from "react";
import type { ReactNode } from "react";
import Cookies from "js-cookie";
import { io, type Socket } from "socket.io-client";

/** What the app reads off the access token today. Replaced by /api/auth/me in phase 3. */
export interface DecodedToken {
	id?: string;
	sub?: string;
	name?: string;
	email?: string;
	userRole?: string;
	role?: { id?: number; name?: string };
	permissions?: string[];
	exp?: number;
	[key: string]: unknown;
}

export interface UserSettings {
	theme: "light" | "dark" | string;
	language: string;
}

type SettingsPatch = Partial<UserSettings> | string;

interface ContextValue {
	token: string | null;
	user: DecodedToken | null;
	settings: UserSettings;
	socket: Socket | null;
	setToken: (newToken: string | null) => void;
	setUser: (newUser: DecodedToken | null) => void;
	setSettings: (newSettings: SettingsPatch) => void;
}

function decodeJWT(token: string): DecodedToken | null {
	try {
		const base64Url = token.split(".")[1] ?? "";
		const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
		const jsonPayload = decodeURIComponent(
			atob(base64)
				.split("")
				.map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
				.join("")
		);
		return JSON.parse(jsonPayload) as DecodedToken;
	} catch {
		return null;
	}
}

const defaultSettings: UserSettings = { theme: "light", language: "en" };

const StateContext = createContext<ContextValue>({
	token: null,
	user: null,
	settings: defaultSettings,
	socket: null,
	setToken: () => {},
	setUser: () => {},
	setSettings: () => {},
});

export const ContextProvider = ({ children }: { children: ReactNode }) => {
	const [token, _setToken] = useState<string | null>(
		() => Cookies.get("ACCESS_TOKEN") ?? null
	);
	const [user, setUser] = useState<DecodedToken | null>(() => {
		const savedToken = Cookies.get("ACCESS_TOKEN");
		return savedToken ? decodeJWT(savedToken) : null;
	});
	const [settings, _setSettings] = useState<UserSettings>(() => {
		const savedSettings = localStorage.getItem("user_settings");
		return savedSettings
			? (JSON.parse(savedSettings) as UserSettings)
			: defaultSettings;
	});
	const [socket, setSocket] = useState<Socket | null>(null);

	const setToken = (newToken: string | null) => {
		_setToken(newToken);
		if (newToken) {
			Cookies.set("ACCESS_TOKEN", newToken, {
				expires: 30,
				secure: false,
				sameSite: "Lax",
				path: "/",
			});
			setUser(decodeJWT(newToken));
		} else {
			Cookies.remove("ACCESS_TOKEN");
			setUser(null);
		}
	};

	const setSettings = useCallback((newSettings: SettingsPatch) => {
		const patch: Partial<UserSettings> =
			typeof newSettings === "string" ? { theme: newSettings } : newSettings;

		_setSettings((prev) => {
			const updatedSettings = { ...prev, ...patch };
			localStorage.setItem("user_settings", JSON.stringify(updatedSettings));
			return updatedSettings;
		});
	}, []);

	const SOCKET_URL = import.meta.env.VITE_SOCKET_URL as string | undefined;

	useEffect(() => {
		let newSocket: Socket | undefined;

		if (token && !socket && SOCKET_URL) {
			const socketInstance = io(SOCKET_URL, {
				withCredentials: true,
				autoConnect: true,
			});

			socketInstance.on("connect", () => {
				setSocket(socketInstance);
			});

			socketInstance.on("disconnect", (reason: string) => {
				if (reason === "io server disconnect") {
					setTimeout(() => void socketInstance.connect(), 1000);
				}
			});

			socketInstance.on("connect_error", (err: Error) => {
				console.error("Connection error:", err.message);
			});

			newSocket = socketInstance;
		}

		return () => {
			if (newSocket) {
				newSocket.off("connect");
				newSocket.off("disconnect");
				newSocket.off("connect_error");
				newSocket.disconnect();
			}
		};
	}, [token, socket, SOCKET_URL]);

	return (
		<StateContext.Provider
			value={{ token, user, settings, socket, setToken, setUser, setSettings }}
		>
			{children}
		</StateContext.Provider>
	);
};

export const useStateContext = () => useContext(StateContext);
