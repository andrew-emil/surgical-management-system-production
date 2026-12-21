namespace SurgeryManagementSystem.Core.IServices;

public record StoredImage(string Url, string PublicId);

public interface IImageStore
{
    Task<StoredImage> UploadAsync(
        Stream stream,
        string fileName,
        string folder,
        CancellationToken ct = default
    );
    Task DeleteAsync(string publicId, CancellationToken ct = default);
}
