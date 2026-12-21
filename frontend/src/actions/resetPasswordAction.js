import { resetPassword } from "../services/apiUser";

export async function resetPasswordAction({ request }) {
	const formData = await request.formData();
	const url = new URL(request.url);
	const token = url.searchParams.get("token");
	const email = url.searchParams.get("email");

	const password = formData.get("password");
	const confirmPassword = formData.get("confirm_password");

	if (password !== confirmPassword) return { error: "passwords don't match" };

	const payload = {
		email,
		token,
		newPassword: password,
	};

	const result = await resetPassword(payload);

	if (result.error) {
		return { error: result.error };
	}

	return { message: result.message };
}
