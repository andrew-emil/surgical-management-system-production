import { jwtDecode, type JwtPayload } from "jwt-decode";

export interface AuthTokenPayload extends JwtPayload {
	id: string;
	userRole?: string;
	permissions?: string[];
	name?: string;
	email?: string;
}

export async function decodeJWTToken(token: string): Promise<AuthTokenPayload> {
	if (!token) {
		throw new Error("No token provided");
	}

	try {
		return jwtDecode<AuthTokenPayload>(token);
	} catch {
		throw new Error("Error in authentication");
	}
}
