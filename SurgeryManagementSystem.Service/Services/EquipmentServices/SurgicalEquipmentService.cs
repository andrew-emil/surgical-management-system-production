using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.ApiResponses;
using SurgeryManagementSystem.Shared.DTOs.SurgicalEquipments;
using SurgeryManagementSystem.Shared.Exceptions;
using SurgeryManagementSystem.Shared.Helpers;

namespace SurgeryManagementSystem.Service.Services.EquipmentServices;

public class SurgicalEquipmentService(
    IUnitOfWork unitOfWork,
    [FromKeyedServices("local")] IImageStore localImageStore,
    ILogger<SurgicalEquipmentService> logger
) : ISurgicalEquipmentService
{
    private const string EquipmentUploadsFolder = "equipments";
    private const string UploadsUrlPrefix = "/uploads/";

    public async Task<PagedResult<SurgicalEquipmentResponseDto>> GetAllAsync(
        int page = 1,
        int pageSize = 20,
        string? search = null,
        CancellationToken ct = default
    )
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        IQueryable<SurgicalEquipment> query = unitOfWork
            .Repository<SurgicalEquipment>()
            .Query()
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            query = query.Where(e =>
                e.Name.ToLower().Contains(term)
                || (e.Description != null && e.Description.ToLower().Contains(term))
            );
        }

        int totalCount = await query.CountAsync(ct);
        int totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling((double)totalCount / pageSize);
        if (totalPages > 0 && page > totalPages)
            page = totalPages;

        int skip = (page - 1) * pageSize;

        List<SurgicalEquipment> items = await query
            .OrderBy(e => e.Name)
            .ThenBy(e => e.Id)
            .Skip(skip)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<SurgicalEquipmentResponseDto>(
            items.Select(MapToResponse).ToList(),
            totalCount,
            page,
            pageSize,
            totalPages
        );
    }

    public async Task<SurgicalEquipmentResponseDto> GetByIdAsync(
        int id,
        CancellationToken ct = default
    )
    {
        if (id <= 0)
            throw new BadRequestException("Invalid equipment ID");

        SurgicalEquipment equipment = await unitOfWork
            .Repository<SurgicalEquipment>()
            .Query()
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id, ct)
            ?? throw new NotFoundException("Surgical equipment not found");

        return MapToResponse(equipment);
    }

    public async Task<SurgicalEquipmentResponseDto> CreateAsync(
        CreateSurgicalEquipmentDto dto,
        CancellationToken ct = default
    )
    {
        string trimmedName = dto.Name.Trim();
        if (trimmedName.Length < 2)
            throw new BadRequestException("Equipment name must be at least 2 characters");

        var repo = unitOfWork.Repository<SurgicalEquipment>();
        bool exists = await repo
            .Query()
            .AnyAsync(e => e.Name.ToLower() == trimmedName.ToLower(), ct);

        if (exists)
            throw new ConflictException("Surgical equipment already exists");

        StoredImage? uploadedPhoto = null;
        if (dto.Photo is not null)
        {
            ValidatePhotoOrThrow(dto.Photo);
            uploadedPhoto = await UploadPhotoAsync(dto.Photo, ct);
        }

        var equipment = new SurgicalEquipment
        {
            Name = trimmedName,
            Description = dto.Description?.Trim(),
            PhotoUrl = uploadedPhoto?.Url,
        };

        await repo.AddAsync(equipment);

        try
        {
            await unitOfWork.CompleteAsync();
        }
        catch
        {
            if (uploadedPhoto is not null)
                await TryDeleteLocalPhotoAsync(uploadedPhoto.Url, CancellationToken.None);
            throw;
        }

        return MapToResponse(equipment);
    }

    public async Task<SurgicalEquipmentResponseDto> UpdateAsync(
        int id,
        UpdateSurgicalEquipmentDto dto,
        CancellationToken ct = default
    )
    {
        if (id <= 0)
            throw new BadRequestException("Invalid equipment ID");

        var repo = unitOfWork.Repository<SurgicalEquipment>();
        SurgicalEquipment equipment = await repo
            .Query()
            .FirstOrDefaultAsync(e => e.Id == id, ct)
            ?? throw new NotFoundException("Surgical equipment not found");

        if (dto.Name is not null)
        {
            string trimmedName = dto.Name.Trim();
            if (trimmedName.Length < 2)
                throw new BadRequestException("Equipment name must be at least 2 characters");

            if (!trimmedName.Equals(equipment.Name, StringComparison.OrdinalIgnoreCase))
            {
                bool duplicate = await repo
                    .Query()
                    .AnyAsync(
                        e => e.Id != id && e.Name.ToLower() == trimmedName.ToLower(),
                        ct
                    );

                if (duplicate)
                    throw new ConflictException("Equipment name already exists");

                equipment.Name = trimmedName;
            }
        }

        if (dto.Description is not null)
            equipment.Description = dto.Description.Trim();

        StoredImage? newUploadedPhoto = null;
        string? photoUrlToDeleteAfterCommit = null;

        if (dto.Photo is not null)
        {
            ValidatePhotoOrThrow(dto.Photo);
            newUploadedPhoto = await UploadPhotoAsync(dto.Photo, ct);
            photoUrlToDeleteAfterCommit = equipment.PhotoUrl;
            equipment.PhotoUrl = newUploadedPhoto.Url;
        }
        else if (dto.RemovePhoto && equipment.PhotoUrl is not null)
        {
            photoUrlToDeleteAfterCommit = equipment.PhotoUrl;
            equipment.PhotoUrl = null;
        }

        try
        {
            await unitOfWork.CompleteAsync();
        }
        catch
        {
            if (newUploadedPhoto is not null)
                await TryDeleteLocalPhotoAsync(newUploadedPhoto.Url, CancellationToken.None);
            throw;
        }

        if (photoUrlToDeleteAfterCommit is not null)
            await TryDeleteLocalPhotoAsync(photoUrlToDeleteAfterCommit, ct);

        return MapToResponse(equipment);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        if (id <= 0)
            throw new BadRequestException("Invalid equipment ID");

        var repo = unitOfWork.Repository<SurgicalEquipment>();
        SurgicalEquipment equipment = await repo
            .Query()
            .FirstOrDefaultAsync(e => e.Id == id, ct)
            ?? throw new NotFoundException("Surgical equipment not found");

        bool isAssigned = await unitOfWork
            .Repository<SurgeryEquipmentAssignment>()
            .Query()
            .AsNoTracking()
            .AnyAsync(a => a.SurgicalEquipmentId == id, ct);

        if (isAssigned)
        {
            throw new ConflictException(
                "Cannot delete surgical equipment because it is assigned to one or more surgeries"
            );
        }

        string? photoUrlToDelete = equipment.PhotoUrl;
        repo.Delete(equipment);
        await unitOfWork.CompleteAsync();

        if (photoUrlToDelete is not null)
            await TryDeleteLocalPhotoAsync(photoUrlToDelete, ct);
    }

    private static void ValidatePhotoOrThrow(IFormFile photo)
    {
        try
        {
            _ = ImageValidator.Validate(photo);
        }
        catch (ArgumentException ex)
        {
            throw new BadRequestException(ex.Message);
        }
    }

    private async Task<StoredImage> UploadPhotoAsync(IFormFile photo, CancellationToken ct)
    {
        await using Stream stream = photo.OpenReadStream();
        return await localImageStore.UploadAsync(
            stream,
            photo.FileName,
            EquipmentUploadsFolder,
            ct
        );
    }

    private async Task TryDeleteLocalPhotoAsync(string photoUrl, CancellationToken ct)
    {
        if (!photoUrl.StartsWith(UploadsUrlPrefix, StringComparison.Ordinal))
            return;

        string publicId = photoUrl[UploadsUrlPrefix.Length..];
        try
        {
            await localImageStore.DeleteAsync(publicId, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Failed to delete local equipment photo {PhotoUrl}", photoUrl);
        }
    }

    private static SurgicalEquipmentResponseDto MapToResponse(SurgicalEquipment equipment) =>
        new(
            equipment.Id,
            equipment.Name,
            equipment.Description,
            equipment.PhotoUrl,
            equipment.CreatedAt,
            equipment.UpdatedAt
        );
}
