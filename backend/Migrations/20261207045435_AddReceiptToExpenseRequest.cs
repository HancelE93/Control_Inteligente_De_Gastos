using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ExpenseFlow.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddReceiptToExpenseRequest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ReceiptDataUrl",
                table: "ExpenseRequests",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReceiptFileName",
                table: "ExpenseRequests",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ReceiptDataUrl",
                table: "ExpenseRequests");

            migrationBuilder.DropColumn(
                name: "ReceiptFileName",
                table: "ExpenseRequests");
        }
    }
}
