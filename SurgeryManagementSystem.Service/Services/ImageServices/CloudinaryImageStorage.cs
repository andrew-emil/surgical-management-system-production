using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Services.ImageServices;

public class CloudinaryImageStorage : IImageStore
{
    private readonly Cloudinary _cloudinary;

    public CloudinaryImageStorage(IOptions<CloudinarySettings> o)
    {
        var s = o.Value;
        _cloudinary = new Cloudinary(new Account(s.CloudName, s.ApiKey, s.ApiSecret))
        {
            Api = { Secure = true },
        };
    }

    public Task DeleteAsync(string publicId, CancellationToken ct = default) =>
        _cloudinary.DestroyAsync(new DeletionParams(publicId) { Invalidate = true });

    public async Task<StoredImage> UploadAsync(
        Stream stream,
        string fileName,
        string folder,
        CancellationToken ct = default
    )
    {
        var result = await _cloudinary.UploadAsync(
            new ImageUploadParams
            {
                File = new FileDescription(fileName, stream),
                Folder = folder,
                UseFilename = false,
                UniqueFilename = true,
                Transformation = new Transformation()
                    .Width(512)
                    .Height(512)
                    .Crop("limit")
                    .Quality("auto")
                    .FetchFormat("auto"),
            },
            ct
        );

        return result.Error is not null
            ? throw new InvalidOperationException($"Image upload failed: {result.Error.Message}")
            : new StoredImage(result.SecureUrl.ToString(), result.PublicId);
    }
}
