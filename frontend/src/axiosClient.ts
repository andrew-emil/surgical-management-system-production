import axios, { type AxiosInstance } from "axios";
import Cookies from "js-cookie";
import { ApiError, toApiFailure } from "./types/errors";

const ACCESS_TOKEN_COOKIE = "ACCESS_TOKEN";

/**
 * Base URL comes from the environment: "/api" in the container (nginx proxies it) and in the
 * Vite dev server (proxied too), so no code has to know the API host.
 */
const axiosClient: AxiosInstance = axios.create({
	baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api",
	headers: { "Content-Type": "application/json" },
	// The refresh token is an HttpOnly cookie, so requests must carry credentials.
	withCredentials: true,
});

axiosClient.interceptors.request.use((config) => {
	const token = Cookies.get(ACCESS_TOKEN_COOKIE);
	if (token) config.headers.Authorization = `Bearer ${token}`;
	return config;
});

axiosClient.interceptors.response.use(
	(response) => response,
	(error: unknown) => {
		if (axios.isAxiosError(error) && error.response?.status === 401) {
			Cookies.remove(ACCESS_TOKEN_COOKIE);
			if (window.location.pathname !== "/login") window.location.assign("/login");
		}

		// Always reject with one typed error. The old handler returned undefined for everything
		// that was not a 401, so every caller got a resolved promise and then crashed reading
		// error.response.data.message.
		return Promise.reject(new ApiError(toApiFailure(error, "Something went wrong")));
	}
);

export default axiosClient;
