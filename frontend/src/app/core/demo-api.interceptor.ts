import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  AdminUser,
  AuthResponse,
  CreateExpensePayload,
  CreateUserPayload,
  Department,
  DepartmentSummary,
  ExpenseCategoryPolicy,
  ExpenseRequest,
  ReviewExpensePayload,
  UpdateUserPayload,
  User,
  UserRole,
} from '../models/expense.model';

const DEMO_STORE_KEY = 'expenseflow_demo_store_v1';
const USER_KEY = 'expenseflow_user';

interface DemoStore {
  departments: Department[];
  users: AdminUser[];
  categories: ExpenseCategoryPolicy[];
  expenses: ExpenseRequest[];
  nextSeq: number;
}

const SAMPLE_RECEIPT_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="320" viewBox="0 0 520 320">
      <rect width="520" height="320" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="24" y="24" width="472" height="54" rx="8" fill="#1e3a8a"/>
      <text x="44" y="57" fill="#ffffff" font-family="Arial, sans-serif" font-size="18" font-weight="bold">COMPROBANTE FISCAL DIGITAL (DEMO)</text>
      <text x="28" y="114" fill="#0f172a" font-family="Arial, sans-serif" font-size="14" font-weight="bold">Proveedor: Cloud &amp; Travel Corp S.A.</text>
      <text x="28" y="140" fill="#475569" font-family="Arial, sans-serif" font-size="13">Folio: FAC-2026-08914 • RUC: 20601948211</text>
      <line x1="28" y1="162" x2="492" y2="162" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="28" y="192" fill="#334155" font-family="Arial, sans-serif" font-size="13">Concepto: Servicio corporativo / viáticos autorizados</text>
      <text x="28" y="220" fill="#334155" font-family="Arial, sans-serif" font-size="13">Subtotal + Impuestos incluidos</text>
      <rect x="28" y="248" width="464" height="44" rx="8" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="44" y="276" fill="#1e40af" font-family="Arial, sans-serif" font-size="15" font-weight="bold">Documento adjunto válido para auditoría</text>
    </svg>`
  );

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function createInitialStore(): DemoStore {
  const departments: Department[] = [
    { id: 'dept-eng', name: 'Ingeniería', monthlyBudget: 12000 },
    { id: 'dept-sales', name: 'Ventas', monthlyBudget: 9500 },
    { id: 'dept-mkt', name: 'Marketing', monthlyBudget: 7000 },
    { id: 'dept-ops', name: 'Operaciones', monthlyBudget: 6500 },
  ];

  const users: AdminUser[] = [
    {
      id: 'usr-emp',
      fullName: 'Carlos Mendoza',
      email: 'carlos.mendoza@expenseflow.dev',
      role: 'Employee',
      isActive: true,
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      createdAt: daysAgoIso(60),
    },
    {
      id: 'usr-mgr',
      fullName: 'Ana García',
      email: 'ana.garcia@expenseflow.dev',
      role: 'Manager',
      isActive: true,
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      createdAt: daysAgoIso(90),
    },
    {
      id: 'usr-adm',
      fullName: 'Laura Torres',
      email: 'laura.torres@expenseflow.dev',
      role: 'Admin',
      isActive: true,
      departmentId: 'dept-ops',
      departmentName: 'Operaciones',
      createdAt: daysAgoIso(120),
    },
    {
      id: 'usr-emp2',
      fullName: 'David Ramírez',
      email: 'david.ramirez@expenseflow.dev',
      role: 'Employee',
      isActive: true,
      departmentId: 'dept-sales',
      departmentName: 'Ventas',
      createdAt: daysAgoIso(45),
    },
  ];

  const categories: ExpenseCategoryPolicy[] = [
    { id: 'cat-1', name: 'Viajes', maxSuggestedAmount: 1500, requiresReceipt: true, isActive: true },
    { id: 'cat-2', name: 'Alimentación', maxSuggestedAmount: 250, requiresReceipt: true, isActive: true },
    { id: 'cat-3', name: 'Software', maxSuggestedAmount: 600, requiresReceipt: true, isActive: true },
    { id: 'cat-4', name: 'Transporte', maxSuggestedAmount: 180, requiresReceipt: false, isActive: true },
    { id: 'cat-5', name: 'Equipamiento', maxSuggestedAmount: 1200, requiresReceipt: true, isActive: true },
  ];

  const expenses: ExpenseRequest[] = [
    {
      id: 'exp-101',
      requestCode: 'EXP-2026-0101',
      title: 'Licencia anual JetBrains & Copilot',
      description: 'Renovación anual de herramientas de desarrollo para sprint Q4.',
      category: 'Software',
      amount: 420,
      expenseDate: daysAgoIso(12).slice(0, 10),
      status: 'Approved',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      reviewedByName: 'Ana García',
      reviewComment: 'Aprobado dentro del presupuesto de Ingeniería.',
      reviewedAt: daysAgoIso(10),
      receiptFileName: 'factura-software-demo.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(12),
    },
    {
      id: 'exp-102',
      requestCode: 'EXP-2026-0102',
      title: 'Vuelo y hotel conferencia Cloud Summit',
      description: 'Asistencia técnica a evento anual de arquitectura cloud.',
      category: 'Viajes',
      amount: 1180.5,
      expenseDate: daysAgoIso(8).slice(0, 10),
      status: 'Approved',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      reviewedByName: 'Ana García',
      reviewComment: 'Viáticos validados con comprobante.',
      reviewedAt: daysAgoIso(7),
      receiptFileName: 'boleto-cloud-summit.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(8),
    },
    {
      id: 'exp-103',
      requestCode: 'EXP-2026-0103',
      title: 'Almuerzo de integración equipo backend',
      description: 'Almuerzo tras cierre de release v2.4.',
      category: 'Alimentación',
      amount: 145.75,
      expenseDate: daysAgoIso(3).slice(0, 10),
      status: 'Pending',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      receiptFileName: 'ticket-restaurante.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(3),
    },
    {
      id: 'exp-104',
      requestCode: 'EXP-2026-0104',
      title: 'Monitor ergonómico 27" USB-C',
      description: 'Reposición de monitor para estación de trabajo.',
      category: 'Equipamiento',
      amount: 540,
      expenseDate: daysAgoIso(2).slice(0, 10),
      status: 'Pending',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      receiptFileName: 'cotizacion-monitor.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(2),
    },
    {
      id: 'exp-105',
      requestCode: 'EXP-2026-0105',
      title: 'Suscripción servicio externo sin factura',
      description: 'Compra menor pendiente de validación fiscal.',
      category: 'Software',
      amount: 89,
      expenseDate: daysAgoIso(15).slice(0, 10),
      status: 'Rejected',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      reviewedByName: 'Ana García',
      reviewComment: 'Falta adjuntar comprobante fiscal válido.',
      reviewedAt: daysAgoIso(14),
      createdAt: daysAgoIso(15),
    },
    {
      id: 'exp-106',
      requestCode: 'EXP-2026-0106',
      title: 'Traslados aeropuerto cliente corporativo',
      description: 'Movilidad para reunión presencial con cuenta clave.',
      category: 'Transporte',
      amount: 64.25,
      expenseDate: daysAgoIso(1).slice(0, 10),
      status: 'Draft',
      employeeId: 'usr-emp',
      employeeName: 'Carlos Mendoza',
      departmentId: 'dept-eng',
      departmentName: 'Ingeniería',
      createdAt: daysAgoIso(1),
    },
    {
      id: 'exp-107',
      requestCode: 'EXP-2026-0107',
      title: 'Cena comercial con cliente Enterprise',
      description: 'Presentación de propuesta anual de licenciamiento.',
      category: 'Alimentación',
      amount: 210,
      expenseDate: daysAgoIso(5).slice(0, 10),
      status: 'Approved',
      employeeId: 'usr-emp2',
      employeeName: 'David Ramírez',
      departmentId: 'dept-sales',
      departmentName: 'Ventas',
      reviewedByName: 'Laura Torres',
      reviewComment: 'Aprobado.',
      reviewedAt: daysAgoIso(4),
      receiptFileName: 'factura-cena.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(5),
    },
    {
      id: 'exp-108',
      requestCode: 'EXP-2026-0108',
      title: 'Viaje cierre comercial zona norte',
      description: 'Visita de dos días a prospectos corporativos.',
      category: 'Viajes',
      amount: 890,
      expenseDate: daysAgoIso(2).slice(0, 10),
      status: 'Pending',
      employeeId: 'usr-emp2',
      employeeName: 'David Ramírez',
      departmentId: 'dept-sales',
      departmentName: 'Ventas',
      receiptFileName: 'itinerario-viaje.svg',
      receiptDataUrl: SAMPLE_RECEIPT_SVG,
      createdAt: daysAgoIso(2),
    },
  ];

  return {
    departments,
    users,
    categories,
    expenses,
    nextSeq: 109,
  };
}

function loadStore(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStore;
    }
  } catch {
    // fallback to seed
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: DemoStore): void {
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
}

export function resetDemoStore(): void {
  const initial = createInitialStore();
  saveStore(initial);
}

function getCurrentDemoUser(store: DemoStore): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    const match = store.users.find((u) => u.id === parsed.id);
    return match ? toSessionUser(match) : parsed;
  } catch {
    return null;
  }
}

function toSessionUser(u: AdminUser): User {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    departmentId: u.departmentId,
    departmentName: u.departmentName,
  };
}

function makeAuthResponse(u: AdminUser): AuthResponse {
  return {
    token: `demo-jwt-${u.role.toLowerCase()}-${Date.now()}`,
    user: toSessionUser(u),
  };
}

function ok<T>(body: T) {
  return of(new HttpResponse({ status: 200, body })).pipe(delay(120));
}

function fail(status: number, message: string) {
  return throwError(
    () => new HttpErrorResponse({ status, error: { message } })
  );
}

export const demoApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.demoMode || !req.url.includes('/api/')) {
    return next(req);
  }

  const path = req.url.replace(/^.*\/api/, '');
  const method = req.method.toUpperCase();
  const store = loadStore();

  // --- AUTH ---
  if (method === 'POST' && path === '/auth/demo') {
    const { role } = (req.body ?? {}) as { role?: UserRole };
    const found = store.users.find((u) => u.role === role && u.isActive);
    if (!found) {
      return fail(404, 'Usuario demo no encontrado.');
    }
    return ok(makeAuthResponse(found));
  }

  if (method === 'POST' && path === '/auth/login') {
    const { email } = (req.body ?? {}) as { email?: string; password?: string };
    const normalized = (email ?? '').trim().toLowerCase();
    const found = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return fail(401, 'Credenciales inválidas. Usa el acceso rápido demo o regístrate.');
    }
    if (!found.isActive) {
      return fail(403, 'Esta cuenta se encuentra desactivada.');
    }
    return ok(makeAuthResponse(found));
  }

  if (method === 'POST' && path === '/auth/register') {
    const { fullName, email } = (req.body ?? {}) as {
      fullName: string;
      email: string;
      password: string;
    };
    const normalized = (email ?? '').trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
      return fail(409, 'Ya existe una cuenta registrada con ese correo.');
    }
    const defaultDept = store.departments[0];
    const newUser: AdminUser = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: normalized,
      role: 'Employee',
      isActive: true,
      departmentId: defaultDept.id,
      departmentName: defaultDept.name,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);
    return ok(makeAuthResponse(newUser));
  }

  // --- EXPENSES ---
  if (method === 'GET' && path === '/expenses/summary') {
    const summaries: DepartmentSummary[] = store.departments.map((dept) => {
      const deptExpenses = store.expenses.filter((e) => e.departmentId === dept.id);
      const approvedAmount = deptExpenses
        .filter((e) => e.status === 'Approved')
        .reduce((acc, e) => acc + e.amount, 0);
      const pendingAmount = deptExpenses
        .filter((e) => e.status === 'Pending')
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        departmentId: dept.id,
        departmentName: dept.name,
        monthlyBudget: dept.monthlyBudget,
        approvedAmount,
        pendingAmount,
        totalRequests: deptExpenses.length,
      };
    });
    return ok(summaries);
  }

  if (method === 'GET' && path === '/expenses') {
    const currentUser = getCurrentDemoUser(store);
    const statusFilter = req.params.get('status');
    let list = [...store.expenses];
    if (currentUser?.role === 'Employee') {
      list = list.filter((e) => e.employeeId === currentUser.id);
    }
    if (statusFilter && statusFilter !== 'All') {
      list = list.filter((e) => e.status === statusFilter);
    }
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(list);
  }

  if (method === 'POST' && path === '/expenses') {
    const currentUser = getCurrentDemoUser(store);
    if (!currentUser) {
      return fail(401, 'Sesión expirada.');
    }
    const payload = req.body as CreateExpensePayload;
    const seq = store.nextSeq++;
    const created: ExpenseRequest = {
      id: `exp-${seq}`,
      requestCode: `EXP-2026-${String(seq).padStart(4, '0')}`,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      amount: Number(payload.amount),
      expenseDate: payload.expenseDate,
      status: payload.saveAsDraft ? 'Draft' : 'Pending',
      employeeId: currentUser.id,
      employeeName: currentUser.fullName,
      departmentId: currentUser.departmentId,
      departmentName: currentUser.departmentName,
      receiptFileName: payload.receiptFileName ?? null,
      receiptDataUrl: payload.receiptDataUrl ?? null,
      createdAt: new Date().toISOString(),
    };
    store.expenses.unshift(created);
    saveStore(store);
    return ok(created);
  }

  const submitMatch = path.match(/^\/expenses\/([^/]+)\/submit$/);
  if (method === 'PATCH' && submitMatch) {
    const exp = store.expenses.find((e) => e.id === submitMatch[1]);
    if (!exp) return fail(404, 'Solicitud no encontrada.');
    exp.status = 'Pending';
    saveStore(store);
    return ok(exp);
  }

  const reviewMatch = path.match(/^\/expenses\/([^/]+)\/review$/);
  if (method === 'PATCH' && reviewMatch) {
    const currentUser = getCurrentDemoUser(store);
    const exp = store.expenses.find((e) => e.id === reviewMatch[1]);
    if (!exp) return fail(404, 'Solicitud no encontrada.');
    const payload = req.body as ReviewExpensePayload;
    exp.status = payload.approve ? 'Approved' : 'Rejected';
    exp.reviewedByName = currentUser?.fullName ?? 'Gerencia';
    exp.reviewComment = payload.comment?.trim() || (payload.approve ? 'Aprobado' : 'Rechazado');
    exp.reviewedAt = new Date().toISOString();
    saveStore(store);
    return ok(exp);
  }

  const deleteMatch = path.match(/^\/expenses\/([^/]+)$/);
  if (method === 'DELETE' && deleteMatch) {
    store.expenses = store.expenses.filter((e) => e.id !== deleteMatch[1]);
    saveStore(store);
    return ok(null);
  }

  // --- DEPARTMENTS / USERS / CATEGORIES ---
  if (method === 'GET' && path === '/departments') {
    return ok(store.departments);
  }

  const budgetMatch = path.match(/^\/departments\/([^/]+)\/budget$/);
  if (method === 'PATCH' && budgetMatch) {
    const dept = store.departments.find((d) => d.id === budgetMatch[1]);
    if (!dept) return fail(404, 'Departamento no encontrado.');
    const { monthlyBudget } = req.body as { monthlyBudget: number };
    dept.monthlyBudget = Number(monthlyBudget);
    saveStore(store);
    return ok(dept);
  }

  if (method === 'GET' && path === '/departments/users') {
    return ok(store.users);
  }

  if (method === 'POST' && path === '/departments/users') {
    const payload = req.body as CreateUserPayload;
    const normalized = payload.email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
      return fail(409, 'Ya existe un usuario con ese correo.');
    }
    const dept = store.departments.find((d) => d.id === payload.departmentId) ?? store.departments[0];
    const created: AdminUser = {
      id: `usr-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: normalized,
      role: payload.role,
      isActive: true,
      departmentId: dept.id,
      departmentName: dept.name,
      createdAt: new Date().toISOString(),
    };
    store.users.push(created);
    saveStore(store);
    return ok(created);
  }

  const updateUserMatch = path.match(/^\/departments\/users\/([^/]+)$/);
  if (method === 'PATCH' && updateUserMatch) {
    const user = store.users.find((u) => u.id === updateUserMatch[1]);
    if (!user) return fail(404, 'Usuario no encontrado.');
    const payload = req.body as UpdateUserPayload;
    if (payload.role !== undefined) user.role = payload.role;
    if (payload.isActive !== undefined) user.isActive = payload.isActive;
    if (payload.departmentId !== undefined) {
      const dept = store.departments.find((d) => d.id === payload.departmentId);
      if (dept) {
        user.departmentId = dept.id;
        user.departmentName = dept.name;
      }
    }
    saveStore(store);
    return ok(user);
  }

  if (method === 'GET' && path === '/departments/categories') {
    return ok(store.categories);
  }

  if (method === 'POST' && path === '/departments/categories') {
    const payload = req.body as Omit<ExpenseCategoryPolicy, 'id'>;
    const created: ExpenseCategoryPolicy = {
      id: `cat-${Date.now()}`,
      name: payload.name.trim(),
      maxSuggestedAmount: Number(payload.maxSuggestedAmount),
      requiresReceipt: Boolean(payload.requiresReceipt),
      isActive: Boolean(payload.isActive),
    };
    store.categories.push(created);
    saveStore(store);
    return ok(created);
  }

  const updateCatMatch = path.match(/^\/departments\/categories\/([^/]+)$/);
  if (method === 'PATCH' && updateCatMatch) {
    const cat = store.categories.find((c) => c.id === updateCatMatch[1]);
    if (!cat) return fail(404, 'Categoría no encontrada.');
    const payload = req.body as Omit<ExpenseCategoryPolicy, 'id'>;
    cat.name = payload.name.trim();
    cat.maxSuggestedAmount = Number(payload.maxSuggestedAmount);
    cat.requiresReceipt = Boolean(payload.requiresReceipt);
    cat.isActive = Boolean(payload.isActive);
    saveStore(store);
    return ok(cat);
  }

  return next(req);
};
