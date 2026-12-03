using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Myapi.Migrations
{
    /// <inheritdoc />
    public partial class AddIsSampleToTestCase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsSample",
                table: "TestCases",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsSample",
                table: "TestCases");
        }
    }
}
