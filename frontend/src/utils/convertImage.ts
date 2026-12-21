/** Base64 data URL for an uploaded image. */
export const convertImage = (pic: ArrayBuffer): string => {
	const bytes = new Uint8Array(pic);
	const binaryString = String.fromCharCode(...bytes);
	return `data:image/jpeg;base64,${btoa(binaryString)}`;
};
