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
			"/hubs": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				ws: true,
				changeOrigin: false,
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
			"/hubs": {
				target: process.env.VITE_DEV_API_TARGET ?? "http://localhost:8081",
				ws: true,
				changeOrigin: false,
			},
		},
	},
});
