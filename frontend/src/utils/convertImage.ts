/**
 * Reads a file into a data URL.
 *
 * The old version built the base64 by spreading the whole byte array into String.fromCharCode,
 * which threw a RangeError for anything above roughly 100 kB and hardcoded image/jpeg whatever the
 * real type was. FileReader handles both correctly and gives back the real MIME type.
 */
export const convertImage = (file: Blob): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(new Error("Could not read the image"));
		reader.readAsDataURL(file);
	});
