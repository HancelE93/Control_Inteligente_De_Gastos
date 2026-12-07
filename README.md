<div align="center">

# ExpenseFlow ERP — Control Inteligente de Gastos y Aprobaciones

**Sistema empresarial Full-Stack para la gestión de viáticos, comprobantes digitales, control presupuestario por departamento y reportes ejecutivos en Excel y PDF.**

[![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![EF Core](https://img.shields.io/badge/EF_Core-8.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://learn.microsoft.com/ef/core/)
[![SQL Server](https://img.shields.io/badge/SQL_Server-Express-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![Angular 19](https://img.shields.io/badge/Angular-19-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![JWT](https://img.shields.io/badge/Auth-JWT_RBAC-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![ExcelJS](https://img.shields.io/badge/Export-Excel_.xlsx-217346?style=for-the-badge&logo=microsoftexcel&logoColor=white)](https://github.com/exceljs/exceljs)
[![jsPDF](https://img.shields.io/badge/Export-PDF_.pdf-EC1C24?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](https://github.com/parallax/jsPDF)

</div>

---

## Descripción General

**ExpenseFlow ERP** digitaliza el ciclo completo de gastos corporativos desde que un colaborador registra una solicitud con su factura adjunta hasta la aprobación gerencial, el control presupuestario en tiempo real y la auditoría administrativa.

### Capacidades Clave

* **Control de Acceso por Roles (RBAC):** Rutas protegidas con `Route Guards` en Angular (`authGuard`, `managerGuard`, `adminGuard`) y `[Authorize(Roles = ...)]` en .NET 8 para **Empleado**, **Gerente** y **Administrador**.
* **Comprobantes Digitales:** Carga *drag & drop* de facturas (imagen o PDF hasta 2 MB) almacenadas en SQL Server y visor modal integrado (`Ver comprobante`).
* **Control Presupuestario en Tiempo Real:** Barras de progreso dinámicas por departamento con semáforo de consumo (`< 75%` verde, `75–89%` ámbar, `>= 90%` rojo) y alertas automáticas si un gasto supera el límite de política o compromete el saldo disponible.
* **Exportación Corporativa Excel (`.xlsx`) y PDF (`.pdf`):**
  * **Excel (`ExcelExportService` + `exceljs`):** Encabezado corporativo, bloque KPI, zebra striping, formato numérico `$#,##0.00`, estados con color semántico, fórmulas reales `=SUM(...)` y doble hoja en Admin (*Presupuestos* + *Auditoría Global*).
  * **PDF (`PdfExportService` + `jspdf-autotable`):** Orientación horizontal (*landscape*), banner ejecutivo, tarjetas KPI, tabla estilizada, fila `TOTAL` y pie de página confidencial numerado (*Página X de Y*).
* **UI/UX Moderna:** Angular 19 (*Standalone Components*, *Signals*, *Reactive Forms*, *Functional HTTP Interceptor*), notificaciones Toast globales, Skeleton Loaders, formato de moneda unificado (`$1,584.50`), **Modo Claro / Oscuro** con resplandor ambiental y diseño *wide* (`1440px`).

---

## Vistas por Rol

| Rol | Ruta | Funcionalidades Principales |
| :--- | :--- | :--- |
| **Empleado** | `/expenses` | KPIs personales, gráfico colapsable por categoría, modal **+ Nueva Solicitud** con comprobante, filtros por estado/fecha, paginación, visor de comprobante y exportación Excel/PDF. |
| **Gerente** | `/approvals` | Tarjetas de presupuesto por departamento, bandeja de **Solicitudes Pendientes** con alertas de política, comentario obligatorio al rechazar, pestaña **Historial / Resueltas** y exportación Excel/PDF. |
| **Administrador** | `/admin` | Gráfico comparativo **Asignado vs. Ejecutado**, edición en vivo de presupuestos, **CRUD completo de Usuarios y Roles** (crear, cambiar rol/depto, activar/desactivar), gestión de **Categorías y Políticas**, **Auditoría Global** y exportación consolidada de 2 hojas/páginas. |

---

## Flujo de Aprobación y Control

```mermaid
flowchart LR
    A["Borrador (Draft)"] -->|"Enviar a aprobación"| B["Pendiente (Pending)"]
    B -->|"Gerente / Admin Aprueba"| C["Aprobada (Approved)"]
    B -->|"Gerente / Admin Rechaza (motivo obligatorio)"| D["Rechazada (Rejected)"]
    C -->|"Actualiza en tiempo real"| E["Presupuesto Ejecutado & Auditoría"]
```

---

## Estructura del Proyecto

```text
expenseflow-erp/
├── backend/                          # ASP.NET Core 8 Web API
│   ├── Controllers/                  # AuthController, ExpensesController, DepartmentsController
│   ├── Data/                         # AppDbContext (SQL Server) y DbSeeder
│   ├── DTOs/                         # Records tipados con validaciones DataAnnotations
│   ├── Migrations/                   # Migraciones EF Core (InitialCreate, Receipts, Categories/IsActive)
│   ├── Models/                       # Department, User, ExpenseRequest, ExpenseCategory
│   ├── Services/                     # TokenService (JWT HS256)
│   └── Program.cs                    # DI, EF Core SQL Server, JWT Bearer, CORS y Swagger
└── frontend/                         # Angular 19 SPA
    └── src/app/
        ├── components/               # ToastContainerComponent, ReceiptModalComponent
        ├── core/                     # authInterceptor, authGuard/managerGuard/adminGuard, format.ts
        ├── models/                   # Interfaces TypeScript
        ├── pages/                    # Login, Expenses, ExpenseForm, Approvals, Admin
        └── services/                 # AuthService, ExpenseService, ExcelExportService, PdfExportService, ToastService
```

---

## Endpoints Principales de la API

| Método | Ruta | Rol | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Público | Estado del servicio |
| `POST` | `/api/auth/register` | Público | Registro de colaborador (rol `Employee`) |
| `POST` | `/api/auth/login` | Público | Inicio de sesión con validación `IsActive` y JWT |
| `POST` | `/api/auth/demo` | Público | Acceso rápido demo (`Employee`, `Manager`, `Admin`) |
| `GET` | `/api/departments` | Público | Lista de departamentos y presupuesto mensual |
| `PATCH` | `/api/departments/{id}/budget` | Admin | Actualizar presupuesto mensual |
| `GET` | `/api/departments/users` | Admin | Directorio de usuarios |
| `POST` | `/api/departments/users` | Admin | Crear usuario con rol y departamento |
| `PATCH` | `/api/departments/users/{id}` | Admin | Cambiar rol, departamento o activar/desactivar |
| `GET` | `/api/departments/categories` | Auth | Catálogo de categorías y límites sugeridos |
| `POST` / `PATCH` | `/api/departments/categories` | Admin | Crear o actualizar políticas de categoría |
| `GET` / `POST` | `/api/expenses` | Auth | Listar gastos (por rol) o crear solicitud con comprobante |
| `PATCH` | `/api/expenses/{id}/submit` | Auth | Enviar borrador a aprobación |
| `PATCH` | `/api/expenses/{id}/review` | Manager/Admin | Aprobar o rechazar solicitud con comentario |
| `GET` | `/api/expenses/summary` | Manager/Admin | Resumen presupuestario por departamento |

---

## Instalación y Ejecución Local

### Requisitos
* [.NET 8 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/8.0)
* [SQL Server 2022/2025 Express](https://www.microsoft.com/en-us/sql-server/sql-server-downloads) (instancia `SQLEXPRESS`)
* [Node.js 20+](https://nodejs.org/)

### 1. Clonar el repositorio

```bash
git clone https://github.com/HancelE93/Control_Inteligente_De_Gastos.git
cd Control_Inteligente_De_Gastos
```

### 2. Base de Datos y Backend (.NET 8)

```powershell
cd backend
dotnet ef database update
dotnet run --launch-profile http
```

* **API:** `http://localhost:5000`
* **Swagger UI:** `http://localhost:5000/swagger`

### 3. Frontend (Angular 19)

```powershell
cd frontend
npm install
npm start
```

* **Web App:** `http://localhost:4200`

---

## Cuentas Demo (1 Clic en `/login`)

* **Empleado:** `employee@expenseflow.dev` / `Demo1234!`
* **Gerente:** `manager@expenseflow.dev` / `Demo1234!`
* **Administrador:** `admin@expenseflow.dev` / `Admin1234!`

---

## Capturas de Pantalla *(Opcional para Portafolio)*

> Si deseas mostrar vistas previas directamente en GitHub, guarda tus capturas en `docs/screenshots/` (por ejemplo `login.png`, `expenses.png`, `approvals.png`, `admin.png`) y enlázalas aquí con `![Vista](docs/screenshots/login.png)`.
