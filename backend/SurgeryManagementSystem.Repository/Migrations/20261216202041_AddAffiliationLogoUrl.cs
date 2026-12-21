using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SurgeryManagementSystem.Repository.Migrations;

/// <inheritdoc />
public partial class _20261216202041_AddAffiliationLogoUrl : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "logo_url",
            table: "affiliations",
            type: "character varying(500)",
            maxLength: 500,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "logo_url",
            table: "affiliations");
    }
}
