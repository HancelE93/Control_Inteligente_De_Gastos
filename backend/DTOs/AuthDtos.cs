using System.ComponentModel.DataAnnotations;

namespace ExpenseFlow.Api.DTOs;

public record RegisterDto(
    [Required, MinLength(2), MaxLength(120)] string FullName,
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    Guid? DepartmentId
);

public record LoginDto(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record DemoLoginDto(string? Role);

public record UserDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    Guid DepartmentId,
    string DepartmentName
);

public record AuthResponseDto(string Token, UserDto User);
