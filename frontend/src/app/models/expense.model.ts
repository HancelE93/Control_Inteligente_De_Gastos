export type UserRole = 'Employee' | 'Manager' | 'Admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: string;
  departmentName: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Department {
  id: string;
  name: string;
  monthlyBudget: number;
}

export type ExpenseStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected';

export interface ExpenseRequest {
  id: string;
  requestCode: string;
  title: string;
  description: string;
  category: string;
  amount: number;
  expenseDate: string;
  status: ExpenseStatus;
  employeeId: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  reviewedByName?: string | null;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  receiptFileName?: string | null;
  receiptDataUrl?: string | null;
  createdAt: string;
}

export interface CreateExpensePayload {
  title: string;
  description: string;
  category: string;
  amount: number;
  expenseDate: string;
  saveAsDraft: boolean;
  receiptFileName?: string | null;
  receiptDataUrl?: string | null;
}

export interface ReviewExpensePayload {
  approve: boolean;
  comment?: string;
}

export interface DepartmentSummary {
  departmentId: string;
  departmentName: string;
  monthlyBudget: number;
  approvedAmount: number;
  pendingAmount: number;
  totalRequests: number;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  departmentId: string;
  departmentName: string;
  createdAt: string;
}

export interface ExpenseCategoryPolicy {
  id: string;
  name: string;
  maxSuggestedAmount: number;
  requiresReceipt: boolean;
  isActive: boolean;
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  departmentId: string;
}

export interface UpdateUserPayload {
  role?: UserRole;
  departmentId?: string;
  isActive?: boolean;
}
