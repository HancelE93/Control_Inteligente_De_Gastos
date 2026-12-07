using System.ComponentModel.DataAnnotations;
using ExpenseFlow.Api.Models;

namespace ExpenseFlow.Api.DTOs;

public record CreateExpenseDto(
    [Required, MinLength(3), MaxLength(160)] string Title,
    [MaxLength(600)] string Description,
    [Required, MaxLength(60)] string Category,
    [Range(0.01, 1000000)] decimal Amount,
    [Required] DateTime ExpenseDate,
    bool SaveAsDraft = false,
    string? ReceiptFileName = null,
    string? ReceiptDataUrl = null
);

public record ReviewExpenseDto(
    [Required] bool Approve,
    [MaxLength(400)] string? Comment
);

public record ExpenseResponseDto(
    Guid Id,
    string RequestCode,
    string Title,
    string Description,
    string Category,
    decimal Amount,
    DateTime ExpenseDate,
    string Status,
    Guid EmployeeId,
    string EmployeeName,
    Guid DepartmentId,
    string DepartmentName,
    string? ReviewedByName,
    string? ReviewComment,
    DateTime? ReviewedAt,
    string? ReceiptFileName,
    string? ReceiptDataUrl,
    DateTime CreatedAt
)
{
    public static ExpenseResponseDto FromEntity(ExpenseRequest e) => new(
        e.Id,
        e.RequestCode,
        e.Title,
        e.Description,
        e.Category,
        e.Amount,
        e.ExpenseDate,
        e.Status.ToString(),
        e.EmployeeId,
        e.Employee?.FullName ?? string.Empty,
        e.DepartmentId,
        e.Department?.Name ?? string.Empty,
        e.ReviewedBy?.FullName,
        e.ReviewComment,
        e.ReviewedAt,
        e.ReceiptFileName,
        e.ReceiptDataUrl,
        e.CreatedAt
    );
}

public record DepartmentSummaryDto(
    Guid DepartmentId,
    string DepartmentName,
    decimal MonthlyBudget,
    decimal ApprovedAmount,
    decimal PendingAmount,
    int TotalRequests
);
