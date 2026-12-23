import { getAllProcedureTypes } from "../services/apiProcedureType";
import { ensureSession } from "../api/session";

export async function procedureTypePageLoader(): Promise<Awaited<ReturnType<typeof getAllProcedureTypes>>> {
	// The access token is restored from the refresh cookie first; without this the loader
	// answered 401 before the session existed.
	await ensureSession();
	return getAllProcedureTypes();
}
