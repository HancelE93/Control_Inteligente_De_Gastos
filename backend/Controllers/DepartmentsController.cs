using System.ComponentModel.DataAnnotations;
using ExpenseFlow.Api.Data;
using ExpenseFlow.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseFlow.Api.Controllers;

public record UpdateBudgetDto([Range(0, 10000000)] decimal MonthlyBudget);

[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public DepartmentsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var departments = await _db.Departments
            .OrderBy(d => d.Name)
            .Select(d => new
            {
                d.Id,
                d.Name,
                d.MonthlyBudget
            })
            .ToListAsync();

        return Ok(departments);
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpPatch("{id:guid}/budget")]
    public async Task<IActionResult> UpdateBudget(Guid id, UpdateBudgetDto dto)
    {
        var department = await _db.Departments.FindAsync(id);
        if (department is null)
            return NotFound(new { error = "Departamento no encontrado." });

        department.MonthlyBudget = dto.MonthlyBudget;
        await _db.SaveChangesAsync();

        return Ok(new
        {
            department.Id,
            department.Name,
            department.MonthlyBudget
        });
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.Users
            .Include(u => u.Department)
            .OrderBy(u => u.FullName)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Email,
                u.Role,
                DepartmentName = u.Department.Name,
                u.CreatedAt
            })
            .ToListAsync();

        return Ok(users);
    }
}
