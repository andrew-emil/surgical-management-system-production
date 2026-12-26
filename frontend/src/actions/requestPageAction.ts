import { redirect, type ActionFunctionArgs } from "react-router";

import { requestForSurgery } from "../services/apiRequestSurgery";
import { getApiMessage } from "../types/errors";

export interface RequestPageActionResult {
	error?: string;
}

export async function requestPageAction({
	request,
}: ActionFunctionArgs): Promise<Response | RequestPageActionResult> {
	const formData = await request.formData();
	const data: Record<string, unknown> = Object.fromEntries(formData);

	try {
		await requestForSurgery(data);
		return redirect("/surgeries-open-slots");
	} catch (error) {
		// The old catch returned the raw thrown value, which React Router renders as
		// "[object Object]" when the request fails with an API error.
		return { error: getApiMessage(error, "Submission failed") };
	}
}
