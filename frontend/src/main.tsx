import "./main.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { ThemeWrapper } from "./components/ThemeWrapper";
import { ContextProvider } from "./context/contextprovider";
import router from "./router";

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("Failed to find the root element");
}

createRoot(rootElement).render(
	<StrictMode>
		<ContextProvider>
			<ThemeWrapper>
				<RouterProvider router={router} />
			</ThemeWrapper>
		</ContextProvider>
	</StrictMode>
);
