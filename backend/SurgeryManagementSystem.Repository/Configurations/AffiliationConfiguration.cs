using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class AffiliationConfiguration : IEntityTypeConfiguration<Affiliation>
{
    public void Configure(EntityTypeBuilder<Affiliation> builder)
    {
        builder.ToTable("affiliations");

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(a => a.Name).HasColumnName("name").HasMaxLength(150).IsRequired();
        builder.Property(a => a.InstitutionType)
            .HasColumnName("institution_type")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<InstitutionType>())
            .HasDefaultValue(InstitutionType.Hospital)
            .IsRequired();

        builder.Property(a => a.Address).HasColumnName("address").HasMaxLength(255).IsRequired();
        builder.Property(a => a.City).HasColumnName("city").HasMaxLength(100).IsRequired();
        builder.Property(a => a.Country).HasColumnName("country").HasMaxLength(100).IsRequired();
        builder.Property(a => a.CountryCode).HasColumnName("country_code").HasColumnType("char(2)");
        builder.Property(a => a.LogoUrl).HasColumnName("logo_url").HasMaxLength(500);

        builder.Property(a => a.IsDeleted).HasColumnName("is_deleted").HasDefaultValue(false);
        builder.Property(a => a.DeletedAt).HasColumnName("deleted_at").HasColumnType("timestamptz");
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(a => a.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasIndex(a => new { a.Name, a.City, a.Country })
            .HasDatabaseName("ux_affiliations_name_city_country")
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(a => a.InstitutionType)
            .HasDatabaseName("ix_affiliations_institution_type");

        builder.HasIndex(a => a.Name)
            .HasDatabaseName("ix_affiliations_name_trgm")
            .HasMethod("gin")
            .HasOperators("gin_trgm_ops");
    }
}
