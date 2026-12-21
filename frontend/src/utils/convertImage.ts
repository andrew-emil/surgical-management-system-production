/**
 * Base64 data URL for an image the API returns as bytes.
 *
 * The original spread the whole byte array into String.fromCharCode, which threw a RangeError for
 * anything above roughly 100 kB. Chunking keeps the same synchronous signature and does not blow
 * the argument stack.
 */
export const convertImage = (data: ArrayBuffer | Uint8Array): string => {
	const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
	const chunkSize = 0x8000;
	let binary = "";

	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}

	return `data:image/jpeg;base64,${btoa(binary)}`;
};
