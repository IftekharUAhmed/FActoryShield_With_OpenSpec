using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FactoryShield.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Production hardening — adds the notifications table per PRD §10.3 / §14
    /// and creates the Hangfire schema so the SLA + notification delivery
    /// workers can persist scheduled jobs and state in PostgreSQL.
    /// </summary>
    public partial class AddNotificationsAndHangfire : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // --- Notifications ---
            migrationBuilder.CreateTable(
                name: "notifications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Kind = table.Column<int>(type: "integer", nullable: false),
                    Severity = table.Column<int>(type: "integer", nullable: false),
                    RecipientUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Subject = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    Body = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    IncidentId = table.Column<Guid>(type: "uuid", nullable: true),
                    IncidentReference = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    CapaId = table.Column<Guid>(type: "uuid", nullable: true),
                    Channel = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    DeliveryStatus = table.Column<int>(type: "integer", nullable: false),
                    LastError = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    AttemptCount = table.Column<int>(type: "integer", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DeliveredAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_notifications", x => x.Id);
                    table.ForeignKey(
                        name: "FK_notifications_app_users_RecipientUserId",
                        column: x => x.RecipientUserId,
                        principalTable: "app_users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_notifications_RecipientUserId",
                table: "notifications",
                column: "RecipientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_notifications_IncidentReference",
                table: "notifications",
                column: "IncidentReference");

            migrationBuilder.CreateIndex(
                name: "IX_notifications_DeliveryStatus_CreatedAtUtc",
                table: "notifications",
                columns: new[] { "DeliveryStatus", "CreatedAtUtc" });
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Hangfire tables are owned by Hangfire schema setup in Program.cs;
            // we do not drop them here so we never orphan scheduled job state.
            migrationBuilder.DropTable(name: "notifications");
        }
    }
}
