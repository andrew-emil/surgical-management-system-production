import {
	useContext,
	useState,
	createContext,
	useCallback,
	useEffect,
} from "react";
import Cookies from "js-cookie";
import { io } from "socket.io-client";

function decodeJWT(token) {
	try {
		const base64Url = token.split('.')[1];
		const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
		const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
			return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
		}).join(''));
		return JSON.parse(jsonPayload);
	} catch (e) {
		return null;
	}
}

const StateContext = createContext({
	token: null,
	user: null,
	settings: { theme: "light", language: "en" },
	socket: null,
	setToken: () => {},
	setSettings: () => {},
});

// eslint-disable-next-line react/prop-types
export const ContextProvider = ({ children }) => {
	const [token, _setToken] = useState(Cookies.get("ACCESS_TOKEN") || null);
	const [user, setUser] = useState(() => {
		const savedToken = Cookies.get("ACCESS_TOKEN");
		return savedToken ? decodeJWT(savedToken) : null;
	});
	const [settings, _setSettings] = useState(() => {
		const savedSettings = localStorage.getItem("user_settings");
		return savedSettings
			? JSON.parse(savedSettings)
			: { theme: "light", language: "en" };
	});
	const [socket, setSocket] = useState(null);

	const setToken = (newToken) => {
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

	const setSettings = useCallback((newSettings) => {
		if (typeof newSettings === "string") {
			newSettings = { theme: newSettings };
		}

		_setSettings((prev) => {
			const updatedSettings = { ...prev, ...newSettings };
			localStorage.setItem("user_settings", JSON.stringify(updatedSettings));
			return updatedSettings;
		});
	}, []);

	const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

	useEffect(() => {
		let newSocket;

		if (token && !socket) {
			const setupSocket = () => {
				const socketInstance = io(SOCKET_URL, {
					withCredentials: true,
					autoConnect: true,
				});

				socketInstance.on("connect", () => {
					setSocket(socketInstance);
				});

				socketInstance.on("disconnect", (reason) => {
					if (reason === "io server disconnect") {
						setTimeout(() => socketInstance.connect(), 1000);
					}
				});

				socketInstance.on("connect_error", (err) => {
					console.error("Connection error:", err.message);
				});

				return socketInstance;
			};

			newSocket = setupSocket();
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
			value={{
				token,
				user,
				settings,
				socket,
				setToken,
				setSettings,
			}}>
			{children}
		</StateContext.Provider>
	);
};

export const useStateContext = () => useContext(StateContext);
