import axios, { type AxiosInstance } from "axios";
import Cookies from "js-cookie";

const axiosClient: AxiosInstance = axios.create({
	baseURL: "http://localhost:4000/api",
	headers: {
		"Content-Type": "application/json",
		Authorization: `Bearer ${Cookies.get("ACCESS_TOKEN")}`,
	},
});

axiosClient.interceptors.request.use((config) => {
	const token = Cookies.get("ACCESS_TOKEN");
	config.headers.Authorization = `Bearer ${token}`;
	return config;
});

axiosClient.interceptors.response.use(
	(response) => response,
	(error: unknown) => {
		if (axios.isAxiosError(error) && error.response?.status === 401) {
			Cookies.remove("ACCESS_TOKEN");
			window.location.href = "/login";
		}
	}
);

export default axiosClient;
