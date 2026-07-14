using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FactoryShield.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Production hardening — adds the evidence_files table per PRD §10.3 / §17.
    /// Stores only metadata + the S3 storage key; the actual bytes live in
    /// object storage (AWS S3 in production, MinIO in local).
    /// </summary>
    public partial class AddEvidenceFiles : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "evidence_files",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    IncidentId = table.Column<Guid>(type: "uuid", nullable: false),
                    StorageKey = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    Bucket = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    FileName = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    ContentType = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    SizeBytes = table.Column<long>(type: "bigint", nullable: false),
                    ContentHashSha256 = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Visibility = table.Column<int>(type: "integer", nullable: false),
                    UploadStatus = table.Column<int>(type: "integer", nullable: false),
                    ScanStatus = table.Column<int>(type: "integer", nullable: false),
                    UploadedById = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ValidatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    RetryCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_evidence_files", x => x.Id);
                    table.ForeignKey(
                        name: "FK_evidence_files_app_users_UploadedById",
                        column: x => x.UploadedById,
                        principalTable: "app_users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_evidence_files_incidents_IncidentId",
                        column: x => x.IncidentId,
                        principalTable: "incidents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_evidence_files_IncidentId",
                table: "evidence_files",
                column: "IncidentId");

            migrationBuilder.CreateIndex(
                name: "IX_evidence_files_ContentHashSha256",
                table: "evidence_files",
                column: "ContentHashSha256");

            migrationBuilder.CreateIndex(
                name: "IX_evidence_files_UploadStatus",
                table: "evidence_files",
                column: "UploadStatus");

            migrationBuilder.CreateIndex(
                name: "IX_evidence_files_UploadedById",
                table: "evidence_files",
                column: "UploadedById");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "evidence_files");
        }
    }
}
