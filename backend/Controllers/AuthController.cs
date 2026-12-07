using System.Security.Claims;
using ExpenseFlow.Api.Data;
using ExpenseFlow.Api.DTOs;
using ExpenseFlow.Api.Models;
using ExpenseFlow.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ExpenseFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _tokenService;

    public AuthController(AppDbContext db, TokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto)
    {
        var exists = await _db.Users.AnyAsync(u => u.Email == dto.Email);
        if (exists)
            return Conflict(new { error = "Este correo ya está registrado." });

        var department = dto.DepartmentId.HasValue
            ? await _db.Departments.FindAsync(dto.DepartmentId.Value)
            : await _db.Departments.FirstOrDefaultAsync();

        if (department is null)
            return BadRequest(new { error = "Departamento inválido." });

        var user = new User
        {
            FullName = dto.FullName.Trim(),
            Email = dto.Email.Trim().ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = UserRoles.Employee,
            DepartmentId = department.Id,
            Department = department
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _tokenService.CreateToken(user);
        return Created("", new AuthResponseDto(token, MapUser(user)));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var user = await _db.Users
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user is null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return Unauthorized(new { error = "Credenciales inválidas." });

        if (!user.IsActive)
            return Unauthorized(new { error = "Tu cuenta está desactivada. Contacta al Administrador." });

        var token = _tokenService.CreateToken(user);
        return Ok(new AuthResponseDto(token, MapUser(user)));
    }

    [HttpPost("demo")]
    public async Task<ActionResult<AuthResponseDto>> DemoLogin([FromBody] DemoLoginDto? dto)
    {
        var email = dto?.Role?.ToLowerInvariant() switch
        {
            "manager" => "manager@expenseflow.dev",
            "admin" => "admin@expenseflow.dev",
            _ => "employee@expenseflow.dev"
        };

        var user = await _db.Users
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user is null)
            return NotFound(new { error = "Usuario demo no encontrado. Ejecuta el seed." });

        var token = _tokenService.CreateToken(user);
        return Ok(new AuthResponseDto(token, MapUser(user)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdClaim, out var userId))
            return Unauthorized();

        var user = await _db.Users
            .Include(u => u.Department)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return NotFound();

        return Ok(MapUser(user));
    }

    private static UserDto MapUser(User u) => new(
        u.Id,
        u.FullName,
        u.Email,
        u.Role,
        u.DepartmentId,
        u.Department.Name
    );
}
