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
	permissions?: Permission[];
}

export interface Permission {
	id?: number;
	code: string;
	description?: string | null;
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
