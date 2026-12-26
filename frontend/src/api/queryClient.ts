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
	procedureTypes: ["procedure-types"] as const,
	surgicalRoles: ["surgical-roles"] as const,
	openSlots: ["surgeries", "open-slots"] as const,
	rolePermissions: (roleId: number | null) => ["roles", "permissions", roleId] as const,
	roleRequirements: ["users", "role-requirements"] as const,
	role: (roleId: number | null) => ["roles", "detail", roleId] as const,
	affiliationDetail: (id: string | null) => ["affiliations", "detail", id] as const,
	surgeries: (scope: string) => ["surgeries", scope] as const,
	surgery: (id: string | undefined) => ["surgeries", "detail", id] as const,
	surgeryRequests: (id: string | undefined) => ["surgeries", "requests", id] as const,
	surgeryRatings: (id: string | undefined) => ["surgeries", "ratings", id] as const,
	audit: (page: number) => ["audit", page] as const,
	users: (page: number, status: string) => ["users", "list", page, status] as const,
	pendingUsers: ["users", "pending"] as const,
	equipments: ["equipments"] as const,
	dashboardCounts: ["dashboard", "counts"] as const,
	successRates: ["dashboard", "success-rates"] as const,
	complicationTrends: ["dashboard", "complication-trends"] as const,
	affiliation: (id: number | null) => ["affiliations", id] as const,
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
