using ExpenseFlow.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ExpenseFlow.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (!await db.Departments.AnyAsync())
        {
            db.Departments.AddRange(
                new Department { Name = "Ingeniería", MonthlyBudget = 12000m },
                new Department { Name = "Ventas", MonthlyBudget = 8500m },
                new Department { Name = "Operaciones", MonthlyBudget = 6000m },
                new Department { Name = "Marketing", MonthlyBudget = 5500m }
            );
            await db.SaveChangesAsync();
        }

        var engDept = await db.Departments.FirstAsync(d => d.Name == "Ingeniería");
        var salesDept = await db.Departments.FirstAsync(d => d.Name == "Ventas");

        if (!await db.Users.AnyAsync())
        {
            db.Users.AddRange(
                new User
                {
                    FullName = "Carlos Mendoza (Empleado)",
                    Email = "employee@expenseflow.dev",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo1234!"),
                    Role = UserRoles.Employee,
                    DepartmentId = engDept.Id
                },
                new User
                {
                    FullName = "Laura Paredes (Gerente)",
                    Email = "manager@expenseflow.dev",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo1234!"),
                    Role = UserRoles.Manager,
                    DepartmentId = engDept.Id
                },
                new User
                {
                    FullName = "Admin Corporativo",
                    Email = "admin@expenseflow.dev",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin1234!"),
                    Role = UserRoles.Admin,
                    DepartmentId = salesDept.Id
                }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.ExpenseRequests.AnyAsync())
        {
            var employee = await db.Users.FirstAsync(u => u.Email == "employee@expenseflow.dev");
            var manager = await db.Users.FirstAsync(u => u.Email == "manager@expenseflow.dev");

            db.ExpenseRequests.AddRange(
                new ExpenseRequest
                {
                    RequestCode = "EXP-2026-101",
                    Title = "Licencia anual JetBrains & Copilot",
                    Description = "Renovación de herramientas de desarrollo para sprint Q4.",
                    Category = "Software",
                    Amount = 249.00m,
                    ExpenseDate = DateTime.UtcNow.AddDays(-5),
                    Status = ExpenseStatus.Approved,
                    EmployeeId = employee.Id,
                    DepartmentId = engDept.Id,
                    ReviewedById = manager.Id,
                    ReviewComment = "Aprobado dentro del presupuesto mensual de Ingeniería.",
                    ReviewedAt = DateTime.UtcNow.AddDays(-4)
                },
                new ExpenseRequest
                {
                    RequestCode = "EXP-2026-102",
                    Title = "Pasajes y hotel visita cliente Quito",
                    Description = "Reunión de cierre de contrato anual con cliente corporativo.",
                    Category = "Viajes",
                    Amount = 420.50m,
                    ExpenseDate = DateTime.UtcNow.AddDays(-2),
                    Status = ExpenseStatus.Pending,
                    EmployeeId = employee.Id,
                    DepartmentId = engDept.Id
                },
                new ExpenseRequest
                {
                    RequestCode = "EXP-2026-103",
                    Title = "Almuerzo equipo cierre de release",
                    Description = "Almuerzo de integración tras despliegue de versión 2.0.",
                    Category = "Alimentación",
                    Amount = 135.00m,
                    ExpenseDate = DateTime.UtcNow.AddDays(-1),
                    Status = ExpenseStatus.Pending,
                    EmployeeId = employee.Id,
                    DepartmentId = engDept.Id
                },
                new ExpenseRequest
                {
                    RequestCode = "EXP-2026-104",
                    Title = "Monitor UltraWide 34 pulgadas",
                    Description = "Solicitud de segundo monitor sin autorización previa.",
                    Category = "Equipamiento",
                    Amount = 680.00m,
                    ExpenseDate = DateTime.UtcNow.AddDays(-7),
                    Status = ExpenseStatus.Rejected,
                    EmployeeId = employee.Id,
                    DepartmentId = engDept.Id,
                    ReviewedById = manager.Id,
                    ReviewComment = "Requiere orden de compra de TI antes de reembolso.",
                    ReviewedAt = DateTime.UtcNow.AddDays(-6)
                }
            );
            await db.SaveChangesAsync();
        }

        var demoEmails = new[] { "employee@expenseflow.dev", "manager@expenseflow.dev", "admin@expenseflow.dev" };
        var inactiveDemos = await db.Users.Where(u => demoEmails.Contains(u.Email) && !u.IsActive).ToListAsync();
        if (inactiveDemos.Count > 0)
        {
            foreach (var u in inactiveDemos) u.IsActive = true;
            await db.SaveChangesAsync();
        }

        if (!await db.ExpenseCategories.AnyAsync())
        {
            db.ExpenseCategories.AddRange(
                new ExpenseCategory { Name = "Viajes", MaxSuggestedAmount = 800m, RequiresReceipt = true },
                new ExpenseCategory { Name = "Software", MaxSuggestedAmount = 500m, RequiresReceipt = true },
                new ExpenseCategory { Name = "Alimentación", MaxSuggestedAmount = 150m, RequiresReceipt = true },
                new ExpenseCategory { Name = "Equipamiento", MaxSuggestedAmount = 1000m, RequiresReceipt = true },
                new ExpenseCategory { Name = "Transporte", MaxSuggestedAmount = 200m, RequiresReceipt = false }
            );
            await db.SaveChangesAsync();
        }

        // Limpieza de posibles registros de prueba mal escritos
        var typoExpenses = await db.ExpenseRequests
            .Where(e => e.Title.Contains("Clude") || e.Description.Contains("progarmas"))
            .ToListAsync();
        if (typoExpenses.Count > 0)
        {
            foreach (var item in typoExpenses)
            {
                item.Title = "Suscripción Claude Pro - Asistente de Ingeniería";
                item.Description = "Licencia mensual de IA para productividad y revisión de código.";
                item.Category = "Software";
            }
            await db.SaveChangesAsync();
        }
    }
}
