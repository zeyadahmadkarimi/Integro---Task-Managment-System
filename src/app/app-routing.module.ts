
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
import { TrashComponent } from './components/trash/trash';

import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'homePage',
    component: HomeComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'tasks',
    component: TasksComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'pendingTasks',
    component: PendingTasksComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'completedTasks',
    component: CompletedTasksComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'taskReports',
    component: TaskReportsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'profilePage',
    component: ProfileComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'helpCenter',
    component: HelpCenter,
    canActivate: [AuthGuard]
  },
  {
    path: 'trash',
    component: TrashComponent,
    canActivate: [AuthGuard]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'top',
      anchorScrolling: 'enabled'
    })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}
