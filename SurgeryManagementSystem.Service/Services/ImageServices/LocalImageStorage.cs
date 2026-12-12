using Microsoft.AspNetCore.Hosting;
using SurgeryManagementSystem.Core.IServices;

namespace SurgeryManagementSystem.Service.Services.ImageServices;

public class LocalImageStorage(IWebHostEnvironment env) : IImageStore
{
    private string Root =>
        Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "uploads");

    public Task DeleteAsync(string publicId, CancellationToken ct = default)
    {
        var full = Path.GetFullPath(Path.Combine(Root, publicId));
        if (full.StartsWith(Root, StringComparison.Ordinal) && File.Exists(full))
            File.Delete(full);
        return Task.CompletedTask;
    }

    public async Task<StoredImage> UploadAsync(
        Stream stream,
        string fileName,
        string folder,
        CancellationToken ct = default
    )
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var safeFolder = Path.GetFileName(folder);
        var name = $"{Guid.NewGuid():N}{ext}";

        var dir = Path.Combine(Root, safeFolder);
        Directory.CreateDirectory(dir);

        await using var fs = File.Create(Path.Combine(dir, name));
        await stream.CopyToAsync(fs, ct);

        var relative = $"{safeFolder}/{name}";
        return new StoredImage($"/uploads/{relative}", relative);
    }
}
