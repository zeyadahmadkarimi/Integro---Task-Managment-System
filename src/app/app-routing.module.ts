import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { HomeComponent } from './components/homePage/homePage';
import { TasksComponent } from './components/tasks/tasks.component';
import { PendingTasksComponent } from './components/pendingTasks/pendingTasks';
import { CompletedTasksComponent } from './components/completedTasks/completedTasks';
import { TaskReportsComponent } from './components/taskReports/taskReports';
import { ProfileComponent } from './components/profilePage/profilePage';
import { HelpCenter } from './components/helpCenter/helpCenter';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'homePage', component: HomeComponent },
  { path: 'tasks', component: TasksComponent },
  { path: 'pendingTasks', component: PendingTasksComponent },
  { path: 'completedTasks', component: CompletedTasksComponent },
  { path: 'taskReports', component: TaskReportsComponent },
  { path: 'profilePage', component: ProfileComponent },
  { path: 'helpCenter', component: HelpCenter },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}