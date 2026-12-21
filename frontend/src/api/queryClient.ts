import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "../types/errors";

/**
 * The one data layer. Query keys are collected here so two pages cannot invent two keys for the
 * same resource, and a mutation can invalidate exactly what it changed.
 */
export const queryKeys = {
	me: ["auth", "me"] as const,
	notifications: ["notifications"] as const,
	roles: ["roles"] as const,
	affiliations: ["affiliations"] as const,
	departments: (affiliationId: number | null) =>
		["departments", affiliationId] as const,
	profile: ["users", "profile"] as const,
	trainingProgress: ["users", "training-progress"] as const,
};

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			// A failed request is retried once, not three times: the API is on the same origin and
			// a 4xx will not fix itself.
			retry: (failureCount, error) => {
				if (isApiError(error) && error.status && error.status < 500) return false;
				return failureCount < 1;
			},
			staleTime: 30_000,
			refetchOnWindowFocus: false,
		},
		mutations: { retry: false },
	},
});
