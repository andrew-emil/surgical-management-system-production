/**
 * Shapes the API returns, read off the .NET DTOs in backend/SurgeryManagementSystem.Shared/DTOs
 * and the controllers. Only what the frontend actually reads is modelled; everything optional is
 * optional here even when the backend always sends it, so a missing field cannot crash a page.
 */

export type Id = string;

export interface PagedResult<T> {
	items: T[];
	pageNumber: number;
	pageSize: number;
	totalCount: number;
	totalPages: number;
}

export interface AuthResult {
	token: string;
	refreshTokenExpiresAt: string;
}

export interface User {
	id: Id;
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber?: string;
	avatarUrl?: string | null;
	role?: Role | null;
	roleName?: string;
	accountStatus?: string;
	department?: Department | null;
	affiliation?: Affiliation | null;
	permissions?: string[];
}

export interface Role {
	id: number;
	name: string;
	description?: string | null;
	parentId?: number | null;
	parent?: { id: number; name: string; hierarchyLevel?: number } | null;
	permissions?: Permission[];
	trainingRequirements?: RoleTrainingRequirement[];
}

export interface Permission {
	id?: number;
	code: string;
	description?: string | null;
	displayName?: string;
	module?: string;
}

/** One procedure a role has to have performed a number of times before it is granted. */
export interface RoleTrainingRequirement {
	id: number;
	procedureTypeId: number;
	procedureName: string;
	supervisionCategory?: string;
	minimumSurgicalRoleId?: number | null;
	minimumSurgicalRoleName?: string | null;
	requiredCount: number;
}

export interface Affiliation {
	id: number;
	name: string;
	institutionType?: string;
	address?: string;
	city?: string;
	country?: string;
	logoUrl?: string | null;
	departments?: Department[];
}

export interface Department {
	id: number;
	name: string;
	affiliationId?: number;
}

export interface ProcedureType {
	id: number;
	name: string;
	code?: string;
	description?: string | null;
}

export interface SurgicalRole {
	id: number;
	name: string;
	description?: string | null;
}

export interface SurgicalEquipment {
	id: number;
	name: string;
	description?: string | null;
	photoUrl?: string | null;
}

export interface Surgery {
	id: Id;
	title?: string;
	date?: string;
	status?: string;
	procedureType?: ProcedureType | null;
	department?: Department | null;
	[key: string]: unknown;
}

export interface Notification {
	id: Id;
	title: string;
	message: string;
	type?: string;
	isRead?: boolean;
	createdAt?: string;
	[key: string]: unknown;
}

export interface NotificationsResult {
	notifications: Notification[];
	unreadCount: number;
}

export interface TrainingProgress {
	[key: string]: unknown;
}

/* ---------------------------------------------------------------- auth (phase 3) */

/** GET /api/auth/me */
export interface MeResponse {
	id: Id;
	firstName: string;
	lastName: string;
	name: string;
	email: string;
	avatarUrl?: string | null;
	accountStatus: string;
	roleId?: number | null;
	roleName?: string | null;
	permissions: string[];
}

/** POST /api/auth/verify: the user plus the access token. The refresh token is the cookie. */
export interface VerifyResponse {
	id: Id;
	firstName: string;
	lastName: string;
	email: string;
	avatarUrl?: string | null;
	roleName?: string | null;
	authResult: {
		token: string;
		refreshTokenExpiresAt: string;
	};
}

/** POST /api/auth/register */
export interface RegisterPayload {
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber: string;
	password: string;
	roleId: number;
	departmentId: number;
	affiliationId: number;
}

/** GET /api/affiliations */
export interface AffiliationSummary {
	id: number;
	name: string;
	city?: string;
	country?: string;
	logoUrl?: string | null;
}

/** GET /api/users: the signed-in user's own profile. */
export interface UserProfile {
	id: Id;
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber?: string;
	avatarUrl?: string | null;
	accountStatus?: string;
	roleName?: string | null;
	roleId?: number | null;
	department?: Department | null;
	affiliation?: Affiliation | null;
	totalVerifiedProcedures?: number;
	averagePerformanceRating?: number;
	lastLoginAt?: string | null;
}

/** PATCH /api/users */
export interface UpdateAccountResponse {
	profile: UserProfile;
	accessToken: string;
	accessTokenExpiresAt: string;
}

/** GET /api/users/training/progress */
export interface TrainingProgressItem {
	procedureTypeId: number;
	procedureName: string;
	supervisionCategory?: string;
	completedCount: number;
	requiredCount: number;
	remainingCount: number;
	completionPercentage: number;
	lastCompletedAt?: string | null;
}

/** GET /api/notifications */
export interface NotificationDto {
	id: Id;
	type?: string;
	title?: string;
	message?: string;
	isRead?: boolean;
	readAt?: string | null;
	createdAt?: string;
	referenceEntityType?: string | null;
	referenceEntityId?: Id | null;
}

export interface NotificationsResponse {
	notifications: {
		items: NotificationDto[];
		pageNumber?: number;
		pageSize?: number;
		totalCount?: number;
		totalPages?: number;
	};
	unreadCount: number;
}
