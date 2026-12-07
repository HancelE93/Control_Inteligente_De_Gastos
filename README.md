<div align="center">

<br />

# ExpenseFlow ERP
### Control Inteligente de Gastos Corporativos, Presupuestos y Aprobaciones

Sistema empresarial **Full-Stack** construido con **ASP.NET Core 8**, **SQL Server** y **Angular 19**, diseñado para gestionar viáticos, comprobantes digitales, control presupuestario en tiempo real y reportes ejecutivos en **Excel (`.xlsx`)** y **PDF (`.pdf`)**.

<p>
  <a href="https://expenseflow-erp.vercel.app/" target="_blank">
    <img src="https://img.shields.io/badge/🚀_Demo_en_Vivo-expenseflow--erp.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white" alt="Demo en Vivo en Vercel" />
  </a>
</p>

<p>
  <a href="#-características-principales">Características</a> •
  <a href="#-capturas-de-pantalla">Capturas</a> •
  <a href="#-roles-y-flujo">Roles y Flujo</a> •
  <a href="#-arquitectura-y-api">Arquitectura y API</a> •
  <a href="#-instalación-local">Instalación</a> •
  <a href="#-cuentas-demo">Demo</a>
</p>

<p>
  <img src="https://img.shields.io/badge/.NET-8.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt=".NET 8" />
  <img src="https://img.shields.io/badge/EF_Core-8.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white" alt="EF Core 8" />
  <img src="https://img.shields.io/badge/SQL_Server-Express-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white" alt="SQL Server" />
  <img src="https://img.shields.io/badge/Angular-19-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>
<p>
  <img src="https://img.shields.io/badge/Auth-JWT_RBAC-111827?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT RBAC" />
  <img src="https://img.shields.io/badge/ExcelJS-Reportes_.xlsx-217346?style=flat-square&logo=microsoftexcel&logoColor=white" alt="ExcelJS" />
  <img src="https://img.shields.io/badge/jsPDF-Reportes_.pdf-EC1C24?style=flat-square&logo=adobeacrobatreader&logoColor=white" alt="jsPDF" />
  <img src="https://img.shields.io/badge/UI-Light_%26_Dark_Mode-2563EB?style=flat-square" alt="Light and Dark Mode" />
</p>

</div>

---

## ✨ Características Principales

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔐 Seguridad y Roles (RBAC)</h3>
      <p>Autenticación stateless con <strong>JWT Bearer</strong> y contraseñas encriptadas con <strong>BCrypt</strong>. Rutas protegidas en Angular mediante <code>authGuard</code>, <code>managerGuard</code> y <code>adminGuard</code>, junto a políticas <code>[Authorize(Roles = ...)]</code> en .NET 8.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧾 Comprobantes y Trazabilidad</h3>
      <p>Carga <em>drag & drop</em> de facturas (imagen o PDF hasta 2 MB) persistidas en SQL Server, visor modal integrado (<code>Ver comprobante</code>) y motivo obligatorio al rechazar solicitudes para auditoría interna.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Presupuestos en Tiempo Real</h3>
      <p>Control por departamento con barras animadas y semáforo de consumo (<code>&lt;75%</code> verde, <code>75–89%</code> ámbar, <code>&ge;90%</code> rojo), alertas de política por categoría y gráfico comparativo <strong>Asignado vs. Ejecutado</strong>.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📑 Reportes Excel y PDF Corporativos</h3>
      <p>Generación de libros <code>.xlsx</code> con fórmulas <code>=SUM(...)</code>, formato <code>$#,##0.00</code> y doble hoja en Admin; y documentos <code>.pdf</code> horizontales con banner corporativo, tarjetas KPI y pie de página numerado.</p>
    </td>
  </tr>
</table>

---

## 📸 Capturas de Pantalla

<table>
  <tr>
    <td width="50%" align="center">
      <strong>🔐 Login & Acceso Rápido Demo</strong><br />
      <img src="docs/screenshots/01-login.jpg" alt="Login y Acceso Rápido Demo" />
    </td>
    <td width="50%" align="center">
      <strong>💼 Empleado — Mis Solicitudes de Gasto</strong><br />
      <img src="docs/screenshots/02-expenses.jpg" alt="Mis Solicitudes de Gasto" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>🧾 Modal — Nueva Solicitud con Comprobante</strong><br />
      <img src="docs/screenshots/03-new-expense-modal.jpg" alt="Modal Nueva Solicitud de Gasto" />
    </td>
    <td width="50%" align="center">
      <strong>✅ Gerente — Bandeja de Aprobaciones</strong><br />
      <img src="docs/screenshots/04-approvals.jpg" alt="Bandeja de Aprobaciones y Presupuesto" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>📊 Admin — Presupuestos y Comparativo</strong><br />
      <img src="docs/screenshots/05-admin-budgets.jpg" alt="Administración de Presupuestos" />
    </td>
    <td width="50%" align="center">
      <strong>👥 Admin — Usuarios y Roles (RBAC)</strong><br />
      <img src="docs/screenshots/06-admin-users.jpg" alt="Gestión de Usuarios y Roles" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>🏷️ Admin — Categorías y Políticas</strong><br />
      <img src="docs/screenshots/07-admin-categories.jpg" alt="Categorías y Políticas de Gasto" />
    </td>
    <td width="50%" align="center">
      <strong>🔎 Admin — Auditoría Global</strong><br />
      <img src="docs/screenshots/08-admin-audit.jpg" alt="Auditoría Global de Gastos" />
    </td>
  </tr>
</table>

---

## 👥 Roles y Flujo

| Rol | Ruta | Responsabilidades |
| :--- | :---: | :--- |
| **Empleado** | `/expenses` | KPIs personales, gráfico colapsable por categoría, modal **+ Nueva Solicitud** con comprobante, filtros por estado/fecha, paginación y exportación Excel/PDF. |
| **Gerente** | `/approvals` | Tarjetas de presupuesto por área, bandeja de **Solicitudes Pendientes** con alertas de política, pestaña **Historial / Resueltas** y exportación Excel/PDF. |
| **Administrador** | `/admin` | Edición en vivo de presupuestos, gestión completa de **Usuarios y Roles** (crear, editar, activar/desactivar), **Categorías y Políticas**, **Auditoría Global** y reportes consolidados. |

```mermaid
flowchart LR
    A["📝 Borrador (Draft)"] -->|"Enviar a revisión"| B["⏳ Pendiente (Pending)"]
    B -->|"Gerente / Admin Aprueba"| C["✅ Aprobada (Approved)"]
    B -->|"Gerente / Admin Rechaza (motivo obligatorio)"| D["❌ Rechazada (Rejected)"]
    C -->|"Recalcula en vivo"| E["📊 Presupuesto & Auditoría"]

    style A fill:#f1f5f9,stroke:#64748b,color:#0f172a
    style B fill:#fef3c7,stroke:#d97706,color:#92400e
    style C fill:#dcfce7,stroke:#10b981,color:#065f46
    style D fill:#fee2e2,stroke:#ef4444,color:#991b1b
    style E fill:#dbeafe,stroke:#2563eb,color:#1e40af
```

---

## 🎨 Sistema de Diseño y UI/UX

La interfaz fue diseñada con un sistema de **CSS Design Tokens** (`Light Mode` y `Dark Mode`) enfocado en claridad financiera y jerarquía visual:

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🪟 Glassmorfismo y Capas</h3>
      <p>Superficies translúcidas (<code>backdrop-filter: blur(12px)</code>), bordes definidos, sombras compuestas y barra de acento superior en tarjetas principales, manteniendo cifras alineadas con <code>font-variant-numeric: tabular-nums</code>.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📐 Fondo Vectorial SVG Global</h3>
      <p>Motivo financiero-analítico en <strong>SVG inline</strong> (cuadrícula arquitectónica, curvas de tendencia y nodos) fijo en toda la aplicación (<code>&lt; 2 KB</code>, nitidez infinita en pantallas HiDPI y adaptación automática al tema mediante variables CSS).</p>
    </td>
  </tr>
</table>

---

## 🛠 Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | Angular 19 (`Standalone Components`, `Signals`, `Reactive Forms`, `HttpInterceptorFn`), TypeScript 5.7, CSS Design Tokens (Modo Claro / Oscuro), ExcelJS, jsPDF |
| **Backend** | C# / .NET 8 (ASP.NET Core Web API), Entity Framework Core 8, JWT Bearer, BCrypt.Net, Swagger / OpenAPI |
| **Base de Datos** | Microsoft SQL Server 2022/2025 Express (`ExpenseFlowDb`) |

---

## 🧱 Arquitectura y API

<details>
<summary><strong>📁 Ver estructura completa del repositorio</strong></summary>

```text
expenseflow-erp/
├── backend/                          # ASP.NET Core 8 Web API
│   ├── Controllers/                  # AuthController, ExpensesController, DepartmentsController
│   ├── Data/                         # AppDbContext (SQL Server) y DbSeeder
│   ├── DTOs/                         # Records tipados con DataAnnotations
│   ├── Migrations/                   # Migraciones EF Core versionadas
│   ├── Models/                       # Department, User, ExpenseRequest, ExpenseCategory
│   ├── Services/                     # TokenService (JWT HS256)
│   └── Program.cs                    # DI, SQL Server, JWT, CORS y Swagger
└── frontend/                         # Angular 19 SPA
    └── src/app/
        ├── components/               # ToastContainerComponent, ReceiptModalComponent
        ├── core/                     # authInterceptor, authGuard/managerGuard/adminGuard, format.ts
        ├── models/                   # Interfaces TypeScript
        ├── pages/                    # Login, Expenses, ExpenseForm, Approvals, Admin
        └── services/                 # AuthService, ExpenseService, ExcelExportService, PdfExportService, ToastService
```

</details>

<details>
<summary><strong>🔌 Ver endpoints de la API REST (.NET 8)</strong></summary>

| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Público | Estado de salud de la API |
| `POST` | `/api/auth/register` | Público | Registro de colaborador (`Employee`) |
| `POST` | `/api/auth/login` | Público | Login con validación `IsActive` y JWT |
| `POST` | `/api/auth/demo` | Público | Acceso rápido demo (`Employee`, `Manager`, `Admin`) |
| `GET` | `/api/departments` | Público | Departamentos y presupuestos mensuales |
| `PATCH` | `/api/departments/{id}/budget` | Admin | Actualizar presupuesto mensual |
| `GET` / `POST` / `PATCH` | `/api/departments/users` | Admin | Gestión de usuarios, roles y estado |
| `GET` / `POST` / `PATCH` | `/api/departments/categories` | Auth / Admin | Catálogo y políticas de gasto |
| `GET` / `POST` | `/api/expenses` | Auth | Listar solicitudes o crear con comprobante |
| `PATCH` | `/api/expenses/{id}/submit` | Auth | Enviar borrador a aprobación |
| `PATCH` | `/api/expenses/{id}/review` | Manager / Admin | Aprobar o rechazar solicitud |
| `GET` | `/api/expenses/summary` | Manager / Admin | Resumen presupuestario por departamento |

</details>

---

## 🚀 Instalación Local

> [!TIP]
> Asegúrate de tener instalados **.NET 8 SDK**, **SQL Server Express** (instancia `SQLEXPRESS`) y **Node.js 20+**.

```powershell
# 1. Clonar repositorio
git clone https://github.com/HancelE93/Control_Inteligente_De_Gastos.git
cd Control_Inteligente_De_Gastos

# 2. Aplicar migraciones y levantar API .NET 8 (http://localhost:5000)
cd backend
dotnet ef database update
dotnet run --launch-profile http

# 3. En otra terminal: instalar dependencias y levantar Angular 19 (http://localhost:4200)
cd ..\frontend
npm install
npm start
```

* **Aplicación Web:** `http://localhost:4200`
* **Swagger UI (.NET 8):** `http://localhost:5000/swagger`

---

## 🔑 Cuentas Demo

> [!IMPORTANT]
> En `/login` dispones de botones de **Acceso rápido demo por rol** para ingresar con 1 clic sin escribir credenciales:

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Empleado** | `employee@expenseflow.dev` | `Demo1234!` |
| **Gerente** | `manager@expenseflow.dev` | `Demo1234!` |
| **Administrador** | `admin@expenseflow.dev` | `Admin1234!` |

---

## 📸 Capturas de Pantalla

> [!NOTE]
> Para incluir vistas previas en tu portafolio, guarda tus capturas en `docs/screenshots/` (`login.png`, `expenses.png`, `approvals.png`, `admin.png`) y enlázalas aquí.
