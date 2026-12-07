<div align="center">

# ExpenseFlow ERP — Portal Corporativo de Gastos y Aprobaciones

**Sistema empresarial Full-Stack construido con ASP.NET Core 8 Web API, Entity Framework Core, SQL Server y Angular 19.**

[![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![SQL Server](https://img.shields.io/badge/SQL_Server-Express-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![Angular 19](https://img.shields.io/badge/Angular-19-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

---

## Descripción General

**ExpenseFlow ERP** gestiona el ciclo completo de solicitudes de gastos corporativos, viáticos y control presupuestario por departamento:

- **Control de Acceso por Roles (RBAC):**
  - **Employee:** Crea borradores, envía solicitudes de gasto, consulta su historial y ve comentarios de revisión.
  - **Manager / Admin:** Accede a la bandeja de aprobaciones, aprueba o rechaza solicitudes con comentarios de auditoría y visualiza el consumo presupuestario por departamento.
- **Arquitectura .NET 8 + SQL Server:**
  - `AppDbContext` con Entity Framework Core 8, precisión monetaria `decimal(18,2)`, llaves foráneas con `DeleteBehavior.Restrict` y seeding automático.
  - Autenticación JWT Bearer + Swagger/OpenAPI con soporte de autorización integrado.
- **Arquitectura Angular 19:**
  - `Standalone Components`, **Signals**, `Reactive Forms` con validaciones, **Functional HTTP Interceptor** (`authInterceptor`) y **Route Guards** (`authGuard`, `managerGuard`), además de **Modo Claro / Oscuro**.

---

## Flujo de Aprobación

```mermaid
flowchart LR
    A["Borrador (Draft)"] -->|"Enviar a aprobación"| B["Pendiente (Pending)"]
    B -->|"Manager / Admin Aprueba"| C["Aprobada (Approved)"]
    B -->|"Manager / Admin Rechaza"| D["Rechazada (Rejected)"]
```

---

## Estructura del Proyecto

```text
expenseflow-erp/
├── backend/                     # ASP.NET Core 8 Web API
│   ├── Controllers/             # AuthController, ExpensesController, DepartmentsController
│   ├── Data/                    # AppDbContext (SQL Server) y DbSeeder
│   ├── DTOs/                    # Records tipados y validaciones DataAnnotations
│   ├── Migrations/              # Migraciones EF Core para SQL Server
│   ├── Models/                  # Department, User, ExpenseRequest
│   ├── Services/                # TokenService (JWT)
│   └── Program.cs               # Configuración DI, JWT, CORS y Swagger
└── frontend/                    # Angular 19 SPA
    └── src/app/
        ├── core/                # authInterceptor y authGuard / managerGuard
        ├── models/              # Interfaces TypeScript
        ├── pages/               # Login, Expenses, ExpenseForm, Approvals
        └── services/            # AuthService (Signals) y ExpenseService
```

---

## Endpoints Principales

| Método | Ruta | Rol | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Público | Estado del servicio |
| `POST` | `/api/auth/register` | Público | Registro de colaborador |
| `POST` | `/api/auth/login` | Público | Inicio de sesión con JWT |
| `POST` | `/api/auth/demo` | Público | Acceso rápido demo (`Employee`, `Manager`, `Admin`) |
| `GET` | `/api/departments` | Público | Lista de departamentos y presupuesto mensual |
| `GET` | `/api/expenses` | Auth | Lista de gastos (filtrada por rol y estado) |
| `POST` | `/api/expenses` | Auth | Crear solicitud (`Pending` o `Draft`) |
| `PATCH` | `/api/expenses/{id}/submit` | Auth | Enviar borrador a aprobación |
| `PATCH` | `/api/expenses/{id}/review` | Manager/Admin | Aprobar o rechazar solicitud con comentario |
| `GET` | `/api/expenses/summary` | Manager/Admin | Resumen presupuestario por departamento |

---

## Ejecución Local

### 1. Base de Datos y Backend (.NET 8 + SQL Server)

```powershell
cd backend
dotnet ef database update
dotnet run
```

* **API:** `http://localhost:5000`
* **Swagger:** `http://localhost:5000/swagger`

### 2. Frontend (Angular 19)

```powershell
cd frontend
npm install
npm start
```

* **Web App:** `http://localhost:4200`

---

## Cuentas Demo (1 Clic en Login)

- **Empleado:** `employee@expenseflow.dev` / `Demo1234!`
- **Gerente:** `manager@expenseflow.dev` / `Demo1234!`
- **Admin:** `admin@expenseflow.dev` / `Admin1234!`
