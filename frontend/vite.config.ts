import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	// `vite preview` serves the built app; the same proxy keeps /api first-party there too, which is
	// how the screenshot checks in docs/screens/phase5 run without a dev server.
	preview: {
		proxy: {
			"/api": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				changeOrigin: false,
			},
			// Server-sent events: the proxy must pass each event straight through rather than
			// buffering the response, or the badge only updates when the stream closes.
			"/api/notifications/stream": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				changeOrigin: false,
				configure: (proxy) => {
					proxy.on("proxyRes", (proxyRes) => {
						proxyRes.headers["cache-control"] = "no-cache";
						delete proxyRes.headers["content-length"];
					});
				},
			},
		},
	},
	server: {
		// Dev server talks to the API through the same paths the container uses, so the
		// refresh cookie stays first-party and no code has to know the API host.
		proxy: {
			"/api": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				changeOrigin: false,
			},
			// Server-sent events: the proxy must pass each event straight through rather than
			// buffering the response, or the badge only updates when the stream closes.
			"/api/notifications/stream": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				changeOrigin: false,
				configure: (proxy) => {
					proxy.on("proxyRes", (proxyRes) => {
						proxyRes.headers["cache-control"] = "no-cache";
						delete proxyRes.headers["content-length"];
					});
				},
			},
		},
	},
});
