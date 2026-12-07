using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using ExpenseFlow.Api.Data;
using ExpenseFlow.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseFlow.Api.Controllers;

public record UpdateBudgetDto([Range(0, 10000000)] decimal MonthlyBudget);

public record AdminCreateUserDto(
    [Required, MinLength(2), MaxLength(120)] string FullName,
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    [Required] string Role,
    [Required] Guid DepartmentId
);

public record AdminUpdateUserDto(
    string? Role,
    Guid? DepartmentId,
    bool? IsActive
);

public record UpsertCategoryDto(
    [Required, MinLength(2), MaxLength(80)] string Name,
    [Range(0.01, 1000000)] decimal MaxSuggestedAmount,
    bool RequiresReceipt = true,
    bool IsActive = true
);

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
                u.IsActive,
                u.DepartmentId,
                DepartmentName = u.Department.Name,
                u.CreatedAt
            })
            .ToListAsync();

        return Ok(users);
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser(AdminCreateUserDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { error = "Este correo ya está registrado." });

        var department = await _db.Departments.FindAsync(dto.DepartmentId);
        if (department is null)
            return BadRequest(new { error = "Departamento inválido." });

        var validRole = dto.Role is UserRoles.Employee or UserRoles.Manager or UserRoles.Admin
            ? dto.Role
            : UserRoles.Employee;

        var user = new User
        {
            FullName = dto.FullName.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = validRole,
            DepartmentId = department.Id,
            Department = department,
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Created("", new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Role,
            user.IsActive,
            user.DepartmentId,
            DepartmentName = department.Name,
            user.CreatedAt
        });
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpPatch("users/{id:guid}")]
    public async Task<IActionResult> UpdateUser(Guid id, AdminUpdateUserDto dto)
    {
        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = await _db.Users.Include(u => u.Department).FirstOrDefaultAsync(u => u.Id == id);
        if (user is null)
            return NotFound(new { error = "Usuario no encontrado." });

        if (dto.IsActive.HasValue && !dto.IsActive.Value && user.Id.ToString() == currentUserId)
            return BadRequest(new { error = "No puedes desactivar tu propia cuenta de Administrador." });

        if (!string.IsNullOrWhiteSpace(dto.Role) &&
            dto.Role is UserRoles.Employee or UserRoles.Manager or UserRoles.Admin)
        {
            user.Role = dto.Role;
        }

        if (dto.DepartmentId.HasValue)
        {
            var dept = await _db.Departments.FindAsync(dto.DepartmentId.Value);
            if (dept is null)
                return BadRequest(new { error = "Departamento inválido." });
            user.DepartmentId = dept.Id;
            user.Department = dept;
        }

        if (dto.IsActive.HasValue)
            user.IsActive = dto.IsActive.Value;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Role,
            user.IsActive,
            user.DepartmentId,
            DepartmentName = user.Department.Name,
            user.CreatedAt
        });
    }

    [Authorize]
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _db.ExpenseCategories
            .OrderBy(c => c.Name)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.MaxSuggestedAmount,
                c.RequiresReceipt,
                c.IsActive
            })
            .ToListAsync();

        return Ok(categories);
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory(UpsertCategoryDto dto)
    {
        var name = dto.Name.Trim();
        if (await _db.ExpenseCategories.AnyAsync(c => c.Name == name))
            return Conflict(new { error = "Ya existe una categoría con ese nombre." });

        var category = new ExpenseCategory
        {
            Name = name,
            MaxSuggestedAmount = dto.MaxSuggestedAmount,
            RequiresReceipt = dto.RequiresReceipt,
            IsActive = dto.IsActive
        };

        _db.ExpenseCategories.Add(category);
        await _db.SaveChangesAsync();

        return Created("", category);
    }

    [Authorize(Roles = UserRoles.Admin)]
    [HttpPatch("categories/{id:guid}")]
    public async Task<IActionResult> UpdateCategory(Guid id, UpsertCategoryDto dto)
    {
        var category = await _db.ExpenseCategories.FindAsync(id);
        if (category is null)
            return NotFound(new { error = "Categoría no encontrada." });

        category.Name = dto.Name.Trim();
        category.MaxSuggestedAmount = dto.MaxSuggestedAmount;
        category.RequiresReceipt = dto.RequiresReceipt;
        category.IsActive = dto.IsActive;
        await _db.SaveChangesAsync();

        return Ok(category);
    }
}
