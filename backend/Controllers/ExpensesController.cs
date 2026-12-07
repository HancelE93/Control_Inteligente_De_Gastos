using System.Security.Claims;
using ExpenseFlow.Api.Data;
using ExpenseFlow.Api.DTOs;
using ExpenseFlow.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseFlow.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ExpensesController : ControllerBase
{
    private readonly AppDbContext _db;

    public ExpensesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ExpenseResponseDto>>> GetAll(
        [FromQuery] string? status,
        [FromQuery] Guid? departmentId)
    {
        var userId = GetCurrentUserId();
        var role = User.FindFirstValue(ClaimTypes.Role);

        var query = _db.ExpenseRequests
            .Include(e => e.Employee)
            .Include(e => e.Department)
            .Include(e => e.ReviewedBy)
            .AsQueryable();

        if (role == UserRoles.Employee)
        {
            query = query.Where(e => e.EmployeeId == userId);
        }
        else if (departmentId.HasValue)
        {
            query = query.Where(e => e.DepartmentId == departmentId.Value);
        }

        if (!string.IsNullOrWhiteSpace(status) &&
            Enum.TryParse<ExpenseStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(e => e.Status == parsedStatus);
        }

        var items = await query
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();

        return Ok(items.Select(ExpenseResponseDto.FromEntity));
    }

    [HttpPost]
    public async Task<ActionResult<ExpenseResponseDto>> Create(CreateExpenseDto dto)
    {
        var userId = GetCurrentUserId();
        var user = await _db.Users
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return Unauthorized();

        var count = await _db.ExpenseRequests.CountAsync();
        var code = $"EXP-{DateTime.UtcNow.Year}-{101 + count}";

        var expense = new ExpenseRequest
        {
            RequestCode = code,
            Title = dto.Title.Trim(),
            Description = dto.Description.Trim(),
            Category = dto.Category.Trim(),
            Amount = dto.Amount,
            ExpenseDate = dto.ExpenseDate,
            Status = dto.SaveAsDraft ? ExpenseStatus.Draft : ExpenseStatus.Pending,
            EmployeeId = user.Id,
            Employee = user,
            DepartmentId = user.DepartmentId,
            Department = user.Department,
            ReceiptFileName = dto.ReceiptFileName,
            ReceiptDataUrl = dto.ReceiptDataUrl
        };

        _db.ExpenseRequests.Add(expense);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = expense.Id }, ExpenseResponseDto.FromEntity(expense));
    }

    [HttpPatch("{id:guid}/submit")]
    public async Task<ActionResult<ExpenseResponseDto>> Submit(Guid id)
    {
        var userId = GetCurrentUserId();
        var expense = await _db.ExpenseRequests
            .Include(e => e.Employee)
            .Include(e => e.Department)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (expense is null)
            return NotFound(new { error = "Solicitud no encontrada." });

        if (expense.EmployeeId != userId)
            return Forbid();

        if (expense.Status != ExpenseStatus.Draft)
            return BadRequest(new { error = "Solo los borradores pueden enviarse a aprobación." });

        expense.Status = ExpenseStatus.Pending;
        expense.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(ExpenseResponseDto.FromEntity(expense));
    }

    [Authorize(Roles = $"{UserRoles.Manager},{UserRoles.Admin}")]
    [HttpPatch("{id:guid}/review")]
    public async Task<ActionResult<ExpenseResponseDto>> Review(Guid id, ReviewExpenseDto dto)
    {
        var reviewerId = GetCurrentUserId();
        var reviewer = await _db.Users.FindAsync(reviewerId);
        if (reviewer is null)
            return Unauthorized();

        var expense = await _db.ExpenseRequests
            .Include(e => e.Employee)
            .Include(e => e.Department)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (expense is null)
            return NotFound(new { error = "Solicitud no encontrada." });

        if (expense.Status != ExpenseStatus.Pending)
            return BadRequest(new { error = "Solo se pueden revisar solicitudes pendientes." });

        expense.Status = dto.Approve ? ExpenseStatus.Approved : ExpenseStatus.Rejected;
        expense.ReviewedById = reviewerId;
        expense.ReviewedBy = reviewer;
        expense.ReviewComment = dto.Comment?.Trim();
        expense.ReviewedAt = DateTime.UtcNow;
        expense.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(ExpenseResponseDto.FromEntity(expense));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = GetCurrentUserId();
        var expense = await _db.ExpenseRequests.FindAsync(id);
        if (expense is null)
            return NotFound(new { error = "Solicitud no encontrada." });

        if (expense.EmployeeId != userId && !User.IsInRole(UserRoles.Admin))
            return Forbid();

        if (expense.Status == ExpenseStatus.Approved)
            return BadRequest(new { error = "No se puede eliminar un gasto ya aprobado." });

        _db.ExpenseRequests.Remove(expense);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [Authorize(Roles = $"{UserRoles.Manager},{UserRoles.Admin}")]
    [HttpGet("summary")]
    public async Task<ActionResult<IEnumerable<DepartmentSummaryDto>>> Summary()
    {
        var departments = await _db.Departments
            .Include(d => d.Expenses)
            .OrderBy(d => d.Name)
            .ToListAsync();

        var summary = departments.Select(d => new DepartmentSummaryDto(
            d.Id,
            d.Name,
            d.MonthlyBudget,
            d.Expenses.Where(e => e.Status == ExpenseStatus.Approved).Sum(e => e.Amount),
            d.Expenses.Where(e => e.Status == ExpenseStatus.Pending).Sum(e => e.Amount),
            d.Expenses.Count
        ));

        return Ok(summary);
    }

    private Guid GetCurrentUserId()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(claim, out var id) ? id : Guid.Empty;
    }
}
