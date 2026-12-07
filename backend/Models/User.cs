namespace ExpenseFlow.Api.Models;

public static class UserRoles
{
    public const string Employee = "Employee";
    public const string Manager = "Manager";
    public const string Admin = "Admin";
}

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = UserRoles.Employee;
    public bool IsActive { get; set; } = true;
    public Guid DepartmentId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Department Department { get; set; } = null!;
    public ICollection<ExpenseRequest> SubmittedExpenses { get; set; } = new List<ExpenseRequest>();
    public ICollection<ExpenseRequest> ReviewedExpenses { get; set; } = new List<ExpenseRequest>();
}
