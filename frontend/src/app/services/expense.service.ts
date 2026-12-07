import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  AdminUser,
  CreateExpensePayload,
  CreateUserPayload,
  Department,
  DepartmentSummary,
  ExpenseCategoryPolicy,
  ExpenseRequest,
  ReviewExpensePayload,
  UpdateUserPayload,
} from '../models/expense.model';

const API_URL = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private readonly http = inject(HttpClient);

  getExpenses(status?: string) {
    let params = new HttpParams();
    if (status && status !== 'All') {
      params = params.set('status', status);
    }
    return this.http.get<ExpenseRequest[]>(`${API_URL}/expenses`, { params });
  }

  createExpense(payload: CreateExpensePayload) {
    return this.http.post<ExpenseRequest>(`${API_URL}/expenses`, payload);
  }

  submitDraft(id: string) {
    return this.http.patch<ExpenseRequest>(`${API_URL}/expenses/${id}/submit`, {});
  }

  reviewExpense(id: string, payload: ReviewExpensePayload) {
    return this.http.patch<ExpenseRequest>(`${API_URL}/expenses/${id}/review`, payload);
  }

  deleteExpense(id: string) {
    return this.http.delete<void>(`${API_URL}/expenses/${id}`);
  }

  getSummary() {
    return this.http.get<DepartmentSummary[]>(`${API_URL}/expenses/summary`);
  }

  getDepartments() {
    return this.http.get<Department[]>(`${API_URL}/departments`);
  }

  updateDepartmentBudget(id: string, monthlyBudget: number) {
    return this.http.patch<Department>(`${API_URL}/departments/${id}/budget`, {
      monthlyBudget,
    });
  }

  getUsers() {
    return this.http.get<AdminUser[]>(`${API_URL}/departments/users`);
  }

  createUser(payload: CreateUserPayload) {
    return this.http.post<AdminUser>(`${API_URL}/departments/users`, payload);
  }

  updateUser(id: string, payload: UpdateUserPayload) {
    return this.http.patch<AdminUser>(`${API_URL}/departments/users/${id}`, payload);
  }

  getCategories() {
    return this.http.get<ExpenseCategoryPolicy[]>(`${API_URL}/departments/categories`);
  }

  createCategory(payload: Omit<ExpenseCategoryPolicy, 'id'>) {
    return this.http.post<ExpenseCategoryPolicy>(
      `${API_URL}/departments/categories`,
      payload
    );
  }

  updateCategory(id: string, payload: Omit<ExpenseCategoryPolicy, 'id'>) {
    return this.http.patch<ExpenseCategoryPolicy>(
      `${API_URL}/departments/categories/${id}`,
      payload
    );
  }
}
