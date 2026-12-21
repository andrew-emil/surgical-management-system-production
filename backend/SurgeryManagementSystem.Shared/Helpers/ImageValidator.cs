using Microsoft.AspNetCore.Http;

namespace SurgeryManagementSystem.Shared.Helpers;

public static class ImageValidator
{
    private const long MaxBytes = 5 * 1024 * 1024;

    private static readonly Dictionary<string, byte[][]> Signatures = new()
    {
        [".jpg"] =
        [
            [0xFF, 0xD8, 0xFF],
        ],
        [".jpeg"] =
        [
            [0xFF, 0xD8, 0xFF],
        ],
        [".png"] =
        [
            [0x89, 0x50, 0x4E, 0x47],
        ],
        [".webp"] =
        [
            [0x52, 0x49, 0x46, 0x46],
        ], // "RIFF"
    };

    public static string Validate(IFormFile file)
    {
        if (file.Length is 0 or > MaxBytes)
            throw new ArgumentException("Image must be between 1 byte and 5 MB");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!Signatures.TryGetValue(ext, out var sigs))
            throw new ArgumentException("Only jpg, png, webp allowed");

        // check real content, not just the extension/Content-Type
        using var s = file.OpenReadStream();
        var header = new byte[4];
        _ = s.Read(header, 0, header.Length);
        if (!sigs.Any(sig => header.Take(sig.Length).SequenceEqual(sig)))
            throw new ArgumentException("File content does not match its extension");

        return ext;
    }
}
