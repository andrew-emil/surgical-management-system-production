import { getAllProcedureTypes } from "../services/apiProcedureType";

export async function procedureTypePageLoader(): Promise<Awaited<ReturnType<typeof getAllProcedureTypes>>> {
	return getAllProcedureTypes();
}
