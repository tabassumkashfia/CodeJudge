using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Myapi.Migrations
{
    /// <inheritdoc />
    public partial class AddTestCaseRelation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PassedTests",
                table: "Submissions",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "TotalTests",
                table: "Submissions",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Verdict",
                table: "Submissions",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PassedTests",
                table: "Submissions");

            migrationBuilder.DropColumn(
                name: "TotalTests",
                table: "Submissions");

            migrationBuilder.DropColumn(
                name: "Verdict",
                table: "Submissions");
        }
    }
}
