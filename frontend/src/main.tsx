import "./main.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { queryClient } from "./api/queryClient";
import { ThemeWrapper } from "./components/ThemeWrapper";
import { ContextProvider } from "./context/contextprovider";
import router from "./router";

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("Failed to find the root element");
}

createRoot(rootElement).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<ContextProvider>
				<ThemeWrapper>
					<RouterProvider router={router} />
				</ThemeWrapper>
			</ContextProvider>
		</QueryClientProvider>
	</StrictMode>
);
