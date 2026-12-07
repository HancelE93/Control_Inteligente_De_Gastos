import { Routes } from '@angular/router';
import { adminGuard, authGuard, managerGuard } from './core/auth.guard';
import { AdminComponent } from './pages/admin/admin.component';
import { ApprovalsComponent } from './pages/approvals/approvals.component';
import { ExpenseFormComponent } from './pages/expense-form/expense-form.component';
import { ExpensesComponent } from './pages/expenses/expenses.component';
import { LoginComponent } from './pages/login/login.component';

export const routes: Routes = [
  { path: '', redirectTo: 'expenses', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'expenses', component: ExpensesComponent, canActivate: [authGuard] },
  { path: 'expenses/new', component: ExpenseFormComponent, canActivate: [authGuard] },
  {
    path: 'approvals',
    component: ApprovalsComponent,
    canActivate: [authGuard, managerGuard],
  },
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [authGuard, adminGuard],
  },
  { path: '**', redirectTo: 'expenses' },
];
