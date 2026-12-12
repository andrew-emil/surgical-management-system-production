using System;
using System.Net;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SurgeryManagementSystem.Repository.Migrations;

/// <inheritdoc />
public partial class _20261205191851_InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterDatabase()
            .Annotation("Npgsql:PostgresExtension:citext", ",,")
            .Annotation("Npgsql:PostgresExtension:pg_trgm", ",,")
            .Annotation("Npgsql:PostgresExtension:pgcrypto", ",,");

        migrationBuilder.CreateTable(
            name: "affiliations",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                institution_type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "hospital"),
                address = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                city = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                country_code = table.Column<string>(type: "char(2)", nullable: true),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_affiliations", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "permissions",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                code = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                display_name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                module = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_permissions", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "procedure_types",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                supervision_category = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                standard_cpt_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_procedure_types", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "roles",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                name = table.Column<string>(type: "citext", nullable: false),
                description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                parent_role_id = table.Column<int>(type: "integer", nullable: true),
                hierarchy_level = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                is_system_role = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_roles", x => x.id);
                table.CheckConstraint("ck_roles_hierarchy_level_non_negative", "hierarchy_level >= 0");
                table.CheckConstraint("ck_roles_no_self_parent", "parent_role_id IS NULL OR id <> parent_role_id");
                table.ForeignKey(
                    name: "FK_roles_roles_parent_role_id",
                    column: x => x.parent_role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgical_equipments",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                name = table.Column<string>(type: "citext", nullable: false),
                description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                photo_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgical_equipments", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "surgical_roles",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                name = table.Column<string>(type: "citext", nullable: false),
                description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgical_roles", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "departments",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                affiliation_id = table.Column<int>(type: "integer", nullable: false),
                name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_departments", x => x.id);
                table.ForeignKey(
                    name: "FK_departments_affiliations_affiliation_id",
                    column: x => x.affiliation_id,
                    principalTable: "affiliations",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "role_permissions",
            columns: table => new
            {
                role_id = table.Column<int>(type: "integer", nullable: false),
                permission_id = table.Column<int>(type: "integer", nullable: false),
                granted_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_role_permissions", x => new { x.role_id, x.permission_id });
                table.ForeignKey(
                    name: "FK_role_permissions_permissions_permission_id",
                    column: x => x.permission_id,
                    principalTable: "permissions",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_role_permissions_roles_role_id",
                    column: x => x.role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "role_training_requirements",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                role_id = table.Column<int>(type: "integer", nullable: false),
                procedure_type_id = table.Column<int>(type: "integer", nullable: false),
                minimum_surgical_role_id = table.Column<int>(type: "integer", nullable: true),
                required_count = table.Column<int>(type: "integer", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_role_training_requirements", x => x.id);
                table.CheckConstraint("ck_role_training_requirements_count_positive", "required_count > 0");
                table.ForeignKey(
                    name: "FK_role_training_requirements_procedure_types_procedure_type_id",
                    column: x => x.procedure_type_id,
                    principalTable: "procedure_types",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_role_training_requirements_roles_role_id",
                    column: x => x.role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_role_training_requirements_surgical_roles_minimum_surgical_~",
                    column: x => x.minimum_surgical_role_id,
                    principalTable: "surgical_roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "users",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                first_name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                last_name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                email = table.Column<string>(type: "citext", nullable: false),
                phone_number = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                password_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                avatar_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                role_id = table.Column<int>(type: "integer", nullable: true),
                affiliation_id = table.Column<int>(type: "integer", nullable: true),
                department_id = table.Column<int>(type: "integer", nullable: true),
                account_status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "pending"),
                rejection_reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                last_login_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                failed_login_attempts = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                lockout_end_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                token_version = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                total_verified_procedures = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                average_performance_rating = table.Column<decimal>(type: "numeric(3,2)", precision: 3, scale: 2, nullable: false, defaultValue: 0m),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_users", x => x.id);
                table.CheckConstraint("ck_users_avg_rating_range", "average_performance_rating >= 0 AND average_performance_rating <= 5");
                table.CheckConstraint("ck_users_failed_attempts_non_negative", "failed_login_attempts >= 0");
                table.CheckConstraint("ck_users_verified_procedures_non_negative", "total_verified_procedures >= 0");
                table.ForeignKey(
                    name: "FK_users_affiliations_affiliation_id",
                    column: x => x.affiliation_id,
                    principalTable: "affiliations",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_users_departments_department_id",
                    column: x => x.department_id,
                    principalTable: "departments",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_users_roles_role_id",
                    column: x => x.role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "audit_logs",
            columns: table => new
            {
                id = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                actor_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                actor_email_snapshot = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: true),
                actor_role_snapshot = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                action = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                entity_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                entity_id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                old_values = table.Column<string>(type: "jsonb", nullable: true),
                new_values = table.Column<string>(type: "jsonb", nullable: true),
                ip_address = table.Column<IPAddress>(type: "inet", nullable: true),
                user_agent = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_audit_logs", x => x.id);
                table.ForeignKey(
                    name: "FK_audit_logs_users_actor_user_id",
                    column: x => x.actor_user_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateTable(
            name: "notifications",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                recipient_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                message = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                reference_entity_type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                reference_entity_id = table.Column<Guid>(type: "uuid", nullable: true),
                is_read = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                read_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_notifications", x => x.id);
                table.ForeignKey(
                    name: "FK_notifications_users_recipient_user_id",
                    column: x => x.recipient_user_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "refresh_tokens",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                token_hash = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                token_family_id = table.Column<Guid>(type: "uuid", nullable: false),
                replaced_by_token_id = table.Column<Guid>(type: "uuid", nullable: true),
                jwt_id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                expires_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                created_by_ip = table.Column<IPAddress>(type: "inet", nullable: true),
                user_agent = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: true),
                device_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                revoked_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                revoked_by_ip = table.Column<IPAddress>(type: "inet", nullable: true),
                revocation_reason = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_refresh_tokens", x => x.id);
                table.CheckConstraint("ck_refresh_tokens_expiry_order", "expires_at > created_at");
                table.ForeignKey(
                    name: "FK_refresh_tokens_refresh_tokens_replaced_by_token_id",
                    column: x => x.replaced_by_token_id,
                    principalTable: "refresh_tokens",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_refresh_tokens_users_user_id",
                    column: x => x.user_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "surgeries",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                title = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                affiliation_id = table.Column<int>(type: "integer", nullable: false),
                department_id = table.Column<int>(type: "integer", nullable: false),
                procedure_type_id = table.Column<int>(type: "integer", nullable: false),
                lead_surgeon_id = table.Column<Guid>(type: "uuid", nullable: false),
                scheduled_start_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false),
                scheduled_end_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false),
                status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "scheduled"),
                cpt_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                icd_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                estimated_blood_loss_ml = table.Column<int>(type: "integer", nullable: true),
                blood_products_used = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                patient_reference_code = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                patient_bmi = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                patient_comorbidities = table.Column<string[]>(type: "text[]", nullable: false, defaultValueSql: "'{}'::text[]"),
                primary_diagnosis = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                total_slots = table.Column<int>(type: "integer", nullable: false),
                approved_team_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                open_slots_count = table.Column<int>(type: "integer", nullable: false, computedColumnSql: "GREATEST(total_slots - approved_team_count, 0)", stored: true),
                average_rating = table.Column<decimal>(type: "numeric(3,2)", precision: 3, scale: 2, nullable: false, defaultValue: 0m),
                rating_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                is_deleted = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                deleted_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgeries", x => x.id);
                table.CheckConstraint("ck_surgeries_blood_loss_non_negative", "estimated_blood_loss_ml IS NULL OR estimated_blood_loss_ml >= 0");
                table.CheckConstraint("ck_surgeries_bmi_range", "patient_bmi IS NULL OR (patient_bmi >= 10 AND patient_bmi <= 100)");
                table.CheckConstraint("ck_surgeries_rating_bounds", "average_rating >= 0 AND average_rating <= 5 AND rating_count >= 0");
                table.CheckConstraint("ck_surgeries_schedule_order", "scheduled_end_at > scheduled_start_at");
                table.CheckConstraint("ck_surgeries_slots_bounds", "total_slots >= 1 AND approved_team_count >= 0 AND approved_team_count <= total_slots");
                table.ForeignKey(
                    name: "FK_surgeries_affiliations_affiliation_id",
                    column: x => x.affiliation_id,
                    principalTable: "affiliations",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgeries_departments_department_id",
                    column: x => x.department_id,
                    principalTable: "departments",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgeries_procedure_types_procedure_type_id",
                    column: x => x.procedure_type_id,
                    principalTable: "procedure_types",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgeries_users_lead_surgeon_id",
                    column: x => x.lead_surgeon_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "user_procedure_progress",
            columns: table => new
            {
                id = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                procedure_type_id = table.Column<int>(type: "integer", nullable: false),
                completed_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                last_completed_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_user_procedure_progress", x => x.id);
                table.CheckConstraint("ck_user_procedure_progress_non_negative", "completed_count >= 0");
                table.ForeignKey(
                    name: "FK_user_procedure_progress_procedure_types_procedure_type_id",
                    column: x => x.procedure_type_id,
                    principalTable: "procedure_types",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_user_procedure_progress_users_user_id",
                    column: x => x.user_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "user_security_tokens",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                user_id = table.Column<Guid>(type: "uuid", nullable: false),
                purpose = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                token_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                expires_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false),
                consumed_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                attempt_count = table.Column<short>(type: "smallint", nullable: false, defaultValue: (short)0),
                max_attempts = table.Column<short>(type: "smallint", nullable: false, defaultValue: (short)5),
                created_by_ip = table.Column<IPAddress>(type: "inet", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_user_security_tokens", x => x.id);
                table.CheckConstraint("ck_user_security_tokens_attempts", "attempt_count >= 0 AND max_attempts > 0");
                table.CheckConstraint("ck_user_security_tokens_expiry", "expires_at > created_at");
                table.ForeignKey(
                    name: "FK_user_security_tokens_users_user_id",
                    column: x => x.user_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "surgery_equipment_assignments",
            columns: table => new
            {
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                surgical_equipment_id = table.Column<int>(type: "integer", nullable: false),
                quantity = table.Column<int>(type: "integer", nullable: false, defaultValue: 1)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_equipment_assignments", x => new { x.surgery_id, x.surgical_equipment_id });
                table.CheckConstraint("ck_surgery_equipment_quantity_positive", "quantity > 0");
                table.ForeignKey(
                    name: "FK_surgery_equipment_assignments_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_surgery_equipment_assignments_surgical_equipments_surgical_~",
                    column: x => x.surgical_equipment_id,
                    principalTable: "surgical_equipments",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgery_outcomes",
            columns: table => new
            {
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                surgical_time_minutes = table.Column<int>(type: "integer", nullable: false),
                outcome = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                discharge_status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "under_observation"),
                discharged_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                complications = table.Column<string[]>(type: "text[]", nullable: false, defaultValueSql: "'{}'::text[]"),
                complication_notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                case_notes = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                recorded_by_id = table.Column<Guid>(type: "uuid", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_outcomes", x => x.surgery_id);
                table.CheckConstraint("ck_surgery_outcomes_duration_positive", "surgical_time_minutes > 0");
                table.ForeignKey(
                    name: "FK_surgery_outcomes_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_surgery_outcomes_users_recorded_by_id",
                    column: x => x.recorded_by_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgery_participation_requests",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                trainee_id = table.Column<Guid>(type: "uuid", nullable: false),
                consultant_id = table.Column<Guid>(type: "uuid", nullable: false),
                requested_surgical_role_id = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "pending"),
                applicant_notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                rejection_reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                reviewed_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_participation_requests", x => x.id);
                table.CheckConstraint("ck_surgery_participation_requests_distinct_users", "trainee_id <> consultant_id");
                table.ForeignKey(
                    name: "FK_surgery_participation_requests_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_surgery_participation_requests_surgical_roles_requested_sur~",
                    column: x => x.requested_surgical_role_id,
                    principalTable: "surgical_roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_participation_requests_users_consultant_id",
                    column: x => x.consultant_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_participation_requests_users_trainee_id",
                    column: x => x.trainee_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgery_ratings",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                reviewer_id = table.Column<Guid>(type: "uuid", nullable: false),
                stars = table.Column<short>(type: "smallint", nullable: false),
                comment = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()"),
                updated_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_ratings", x => x.id);
                table.CheckConstraint("ck_surgery_ratings_stars_range", "stars >= 1 AND stars <= 5");
                table.ForeignKey(
                    name: "FK_surgery_ratings_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_surgery_ratings_users_reviewer_id",
                    column: x => x.reviewer_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgery_team_members",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                doctor_id = table.Column<Guid>(type: "uuid", nullable: false),
                surgical_role_id = table.Column<int>(type: "integer", nullable: false),
                participation_status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "pending_approval"),
                notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                joined_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_team_members", x => x.id);
                table.ForeignKey(
                    name: "FK_surgery_team_members_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_surgery_team_members_surgical_roles_surgical_role_id",
                    column: x => x.surgical_role_id,
                    principalTable: "surgical_roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_team_members_users_doctor_id",
                    column: x => x.doctor_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "surgery_training_credits",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                surgery_id = table.Column<Guid>(type: "uuid", nullable: false),
                trainee_id = table.Column<Guid>(type: "uuid", nullable: false),
                procedure_type_id = table.Column<int>(type: "integer", nullable: false),
                academic_role_id = table.Column<int>(type: "integer", nullable: false),
                surgical_role_id = table.Column<int>(type: "integer", nullable: false),
                is_verified = table.Column<bool>(type: "boolean", nullable: false, defaultValue: false),
                verified_by_id = table.Column<Guid>(type: "uuid", nullable: true),
                verified_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                revoked_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: true),
                revocation_reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "now()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_surgery_training_credits", x => x.id);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_procedure_types_procedure_type_id",
                    column: x => x.procedure_type_id,
                    principalTable: "procedure_types",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_roles_academic_role_id",
                    column: x => x.academic_role_id,
                    principalTable: "roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_surgeries_surgery_id",
                    column: x => x.surgery_id,
                    principalTable: "surgeries",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_surgical_roles_surgical_role_id",
                    column: x => x.surgical_role_id,
                    principalTable: "surgical_roles",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_users_trainee_id",
                    column: x => x.trainee_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_surgery_training_credits_users_verified_by_id",
                    column: x => x.verified_by_id,
                    principalTable: "users",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "ix_affiliations_institution_type",
            table: "affiliations",
            column: "institution_type");

        migrationBuilder.CreateIndex(
            name: "ix_affiliations_name_trgm",
            table: "affiliations",
            column: "name")
            .Annotation("Npgsql:IndexMethod", "gin")
            .Annotation("Npgsql:IndexOperators", new[] { "gin_trgm_ops" });

        migrationBuilder.CreateIndex(
            name: "ux_affiliations_name_city_country",
            table: "affiliations",
            columns: new[] { "name", "city", "country" },
            unique: true,
            filter: "is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ix_audit_logs_action_created",
            table: "audit_logs",
            columns: new[] { "action", "created_at" });

        migrationBuilder.CreateIndex(
            name: "ix_audit_logs_actor_created",
            table: "audit_logs",
            columns: new[] { "actor_user_id", "created_at" },
            filter: "actor_user_id IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "ix_audit_logs_created_brin",
            table: "audit_logs",
            column: "created_at")
            .Annotation("Npgsql:IndexMethod", "brin");

        migrationBuilder.CreateIndex(
            name: "ix_audit_logs_entity_lookup",
            table: "audit_logs",
            columns: new[] { "entity_name", "entity_id", "created_at" });

        migrationBuilder.CreateIndex(
            name: "ux_departments_affiliation_name",
            table: "departments",
            columns: new[] { "affiliation_id", "name" },
            unique: true,
            filter: "is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ix_notifications_recipient_created",
            table: "notifications",
            columns: new[] { "recipient_user_id", "created_at" });

        migrationBuilder.CreateIndex(
            name: "ix_notifications_recipient_unread",
            table: "notifications",
            columns: new[] { "recipient_user_id", "created_at" },
            filter: "is_read = false");

        migrationBuilder.CreateIndex(
            name: "ix_permissions_module",
            table: "permissions",
            column: "module");

        migrationBuilder.CreateIndex(
            name: "ux_permissions_code",
            table: "permissions",
            column: "code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_procedure_types_cpt",
            table: "procedure_types",
            column: "standard_cpt_code");

        migrationBuilder.CreateIndex(
            name: "ux_procedure_types_name_category",
            table: "procedure_types",
            columns: new[] { "name", "supervision_category" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_refresh_tokens_expires_at",
            table: "refresh_tokens",
            column: "expires_at");

        migrationBuilder.CreateIndex(
            name: "ix_refresh_tokens_family_id",
            table: "refresh_tokens",
            column: "token_family_id");

        migrationBuilder.CreateIndex(
            name: "IX_refresh_tokens_replaced_by_token_id",
            table: "refresh_tokens",
            column: "replaced_by_token_id");

        migrationBuilder.CreateIndex(
            name: "ix_refresh_tokens_user_active",
            table: "refresh_tokens",
            columns: new[] { "user_id", "expires_at" },
            filter: "revoked_at IS NULL");

        migrationBuilder.CreateIndex(
            name: "ux_refresh_tokens_token_hash",
            table: "refresh_tokens",
            column: "token_hash",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_role_permissions_permission_id",
            table: "role_permissions",
            column: "permission_id");

        migrationBuilder.CreateIndex(
            name: "IX_role_training_requirements_minimum_surgical_role_id",
            table: "role_training_requirements",
            column: "minimum_surgical_role_id");

        migrationBuilder.CreateIndex(
            name: "IX_role_training_requirements_procedure_type_id",
            table: "role_training_requirements",
            column: "procedure_type_id");

        migrationBuilder.CreateIndex(
            name: "ux_role_training_requirements_role_procedure",
            table: "role_training_requirements",
            columns: new[] { "role_id", "procedure_type_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_roles_parent_role_id",
            table: "roles",
            column: "parent_role_id");

        migrationBuilder.CreateIndex(
            name: "ux_roles_name",
            table: "roles",
            column: "name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_affiliation_dept_schedule",
            table: "surgeries",
            columns: new[] { "affiliation_id", "department_id", "scheduled_start_at" });

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_cpt_code",
            table: "surgeries",
            column: "cpt_code");

        migrationBuilder.CreateIndex(
            name: "IX_surgeries_department_id",
            table: "surgeries",
            column: "department_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_icd_code",
            table: "surgeries",
            column: "icd_code");

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_lead_surgeon_schedule",
            table: "surgeries",
            columns: new[] { "lead_surgeon_id", "scheduled_start_at", "scheduled_end_at" },
            filter: "is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_open_slots",
            table: "surgeries",
            columns: new[] { "scheduled_start_at", "affiliation_id", "department_id" },
            filter: "status = 'scheduled' AND approved_team_count < total_slots AND is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_patient_comorbidities_gin",
            table: "surgeries",
            column: "patient_comorbidities")
            .Annotation("Npgsql:IndexMethod", "gin");

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_procedure_status",
            table: "surgeries",
            columns: new[] { "procedure_type_id", "status" });

        migrationBuilder.CreateIndex(
            name: "ix_surgeries_title_trgm",
            table: "surgeries",
            column: "title")
            .Annotation("Npgsql:IndexMethod", "gin")
            .Annotation("Npgsql:IndexOperators", new[] { "gin_trgm_ops" });

        migrationBuilder.CreateIndex(
            name: "ix_surgery_equipment_assignments_equipment_id",
            table: "surgery_equipment_assignments",
            column: "surgical_equipment_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgery_outcomes_analytics",
            table: "surgery_outcomes",
            columns: new[] { "created_at", "outcome", "discharge_status" });

        migrationBuilder.CreateIndex(
            name: "ix_surgery_outcomes_complications_gin",
            table: "surgery_outcomes",
            column: "complications")
            .Annotation("Npgsql:IndexMethod", "gin");

        migrationBuilder.CreateIndex(
            name: "IX_surgery_outcomes_recorded_by_id",
            table: "surgery_outcomes",
            column: "recorded_by_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgery_participation_requests_consultant",
            table: "surgery_participation_requests",
            columns: new[] { "consultant_id", "status", "created_at" });

        migrationBuilder.CreateIndex(
            name: "IX_surgery_participation_requests_requested_surgical_role_id",
            table: "surgery_participation_requests",
            column: "requested_surgical_role_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgery_participation_requests_trainee",
            table: "surgery_participation_requests",
            columns: new[] { "trainee_id", "status", "created_at" });

        migrationBuilder.CreateIndex(
            name: "ux_surgery_participation_requests_active",
            table: "surgery_participation_requests",
            columns: new[] { "surgery_id", "trainee_id" },
            unique: true,
            filter: "status IN ('pending', 'approved')");

        migrationBuilder.CreateIndex(
            name: "IX_surgery_ratings_reviewer_id",
            table: "surgery_ratings",
            column: "reviewer_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgery_ratings_surgery_created",
            table: "surgery_ratings",
            columns: new[] { "surgery_id", "created_at" });

        migrationBuilder.CreateIndex(
            name: "ux_surgery_ratings_surgery_reviewer",
            table: "surgery_ratings",
            columns: new[] { "surgery_id", "reviewer_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_surgery_team_members_doctor_status",
            table: "surgery_team_members",
            columns: new[] { "doctor_id", "participation_status", "surgery_id" });

        migrationBuilder.CreateIndex(
            name: "IX_surgery_team_members_surgical_role_id",
            table: "surgery_team_members",
            column: "surgical_role_id");

        migrationBuilder.CreateIndex(
            name: "ux_surgery_team_members_surgery_doctor",
            table: "surgery_team_members",
            columns: new[] { "surgery_id", "doctor_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_surgery_training_credits_academic_role_id",
            table: "surgery_training_credits",
            column: "academic_role_id");

        migrationBuilder.CreateIndex(
            name: "IX_surgery_training_credits_procedure_type_id",
            table: "surgery_training_credits",
            column: "procedure_type_id");

        migrationBuilder.CreateIndex(
            name: "IX_surgery_training_credits_surgical_role_id",
            table: "surgery_training_credits",
            column: "surgical_role_id");

        migrationBuilder.CreateIndex(
            name: "ix_surgery_training_credits_trainee_verified",
            table: "surgery_training_credits",
            columns: new[] { "trainee_id", "procedure_type_id", "academic_role_id" },
            filter: "is_verified = true AND revoked_at IS NULL");

        migrationBuilder.CreateIndex(
            name: "IX_surgery_training_credits_verified_by_id",
            table: "surgery_training_credits",
            column: "verified_by_id");

        migrationBuilder.CreateIndex(
            name: "ux_surgery_training_credits_surgery_trainee",
            table: "surgery_training_credits",
            columns: new[] { "surgery_id", "trainee_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ux_surgical_equipments_name",
            table: "surgical_equipments",
            column: "name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ux_surgical_roles_name",
            table: "surgical_roles",
            column: "name",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_user_procedure_progress_procedure_type_id",
            table: "user_procedure_progress",
            column: "procedure_type_id");

        migrationBuilder.CreateIndex(
            name: "ux_user_procedure_progress_user_procedure",
            table: "user_procedure_progress",
            columns: new[] { "user_id", "procedure_type_id" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_user_security_tokens_active_lookup",
            table: "user_security_tokens",
            columns: new[] { "user_id", "purpose", "expires_at" },
            filter: "consumed_at IS NULL");

        migrationBuilder.CreateIndex(
            name: "ix_user_security_tokens_hash",
            table: "user_security_tokens",
            column: "token_hash",
            filter: "consumed_at IS NULL");

        migrationBuilder.CreateIndex(
            name: "ix_users_department_id",
            table: "users",
            column: "department_id");

        migrationBuilder.CreateIndex(
            name: "ix_users_pending_created",
            table: "users",
            column: "created_at",
            filter: "account_status = 'pending' AND is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "IX_users_role_id",
            table: "users",
            column: "role_id");

        migrationBuilder.CreateIndex(
            name: "ix_users_staff_recommendation",
            table: "users",
            columns: new[] { "affiliation_id", "role_id", "total_verified_procedures" },
            filter: "account_status = 'active' AND is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ux_users_email",
            table: "users",
            column: "email",
            unique: true,
            filter: "is_deleted = false");

        migrationBuilder.CreateIndex(
            name: "ux_users_phone_number",
            table: "users",
            column: "phone_number",
            unique: true,
            filter: "is_deleted = false");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "audit_logs");

        migrationBuilder.DropTable(
            name: "notifications");

        migrationBuilder.DropTable(
            name: "refresh_tokens");

        migrationBuilder.DropTable(
            name: "role_permissions");

        migrationBuilder.DropTable(
            name: "role_training_requirements");

        migrationBuilder.DropTable(
            name: "surgery_equipment_assignments");

        migrationBuilder.DropTable(
            name: "surgery_outcomes");

        migrationBuilder.DropTable(
            name: "surgery_participation_requests");

        migrationBuilder.DropTable(
            name: "surgery_ratings");

        migrationBuilder.DropTable(
            name: "surgery_team_members");

        migrationBuilder.DropTable(
            name: "surgery_training_credits");

        migrationBuilder.DropTable(
            name: "user_procedure_progress");

        migrationBuilder.DropTable(
            name: "user_security_tokens");

        migrationBuilder.DropTable(
            name: "permissions");

        migrationBuilder.DropTable(
            name: "surgical_equipments");

        migrationBuilder.DropTable(
            name: "surgeries");

        migrationBuilder.DropTable(
            name: "surgical_roles");

        migrationBuilder.DropTable(
            name: "procedure_types");

        migrationBuilder.DropTable(
            name: "users");

        migrationBuilder.DropTable(
            name: "departments");

        migrationBuilder.DropTable(
            name: "roles");

        migrationBuilder.DropTable(
            name: "affiliations");

        migrationBuilder.AlterDatabase()
            .OldAnnotation("Npgsql:PostgresExtension:citext", ",,")
            .OldAnnotation("Npgsql:PostgresExtension:pg_trgm", ",,")
            .OldAnnotation("Npgsql:PostgresExtension:pgcrypto", ",,");
    }
}
