import type { ActionFunctionArgs } from "react-router";

import { createEquipment } from "../services/apiSurgeryEquipment";
import { getApiMessage } from "../types/errors";
import type { SurgicalEquipment } from "../types/api";

export interface CreateEquipmentActionResult {
	message?: string;
	equipment?: SurgicalEquipment;
	error?: string;
}

export async function createEquipmentAction({
	request,
}: ActionFunctionArgs): Promise<CreateEquipmentActionResult> {
	const formData = await request.formData();
	const name = formData.get("name");
	const photo = formData.get("photo");

	try {
		const dataToSend = new FormData();
		// formData.get returns a File for file inputs, so only a string is appended as the name.
		dataToSend.append("name", typeof name === "string" ? name : "");

		if (photo instanceof File && photo.size > 0) {
			const base64Image = await new Promise<string | ArrayBuffer | null>((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => resolve(reader.result);
				reader.onerror = () => reject(reader.error ?? new Error("Could not read the photo"));
				reader.readAsDataURL(photo);
			});
			dataToSend.append("photo", base64Image as string);
		}

		const { message, equipment } = await createEquipment(
			dataToSend as unknown as Record<string, unknown>
		);
		return { message, equipment };
	} catch (error) {
		// createEquipment throws ApiError, which has no .response; the old catch read
		// err.response.data.message and therefore always fell through to the generic text.
		return { error: getApiMessage(error, "An unexpected error occurred.") };
	}
}
