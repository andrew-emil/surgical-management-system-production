import { getAllProcedureTypes } from "../services/apiProcedureType";

export async function procedureTypePageLoader(){
    const result = await getAllProcedureTypes()
    return result
}