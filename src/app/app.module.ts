import { NgModule, isDevMode } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { AppRoutingModule } from './app-routing.module';

import { AppComponent } from './app.component';
import { NavbarComponent } from './components/navBar/navBar';
import { SidebarComponent } from './components/sideBar/sideBar';
import { LoginComponent } from './components/login/login.component';
import { HomeComponent } from './components/homePage/homePage';
import { TasksComponent } from './components/tasks/tasks.component';
import { PendingTasksComponent } from './components/pendingTasks/pendingTasks';
import { CompletedTasksComponent } from './components/completedTasks/completedTasks';
import { TaskReportsComponent } from './components/taskReports/taskReports';
import { ProfileComponent } from './components/profilePage/profilePage';
import { HelpCenter } from './components/helpCenter/helpCenter';
import { ServiceWorkerModule } from '@angular/service-worker';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    SidebarComponent,
    LoginComponent,
    HomeComponent,
    TasksComponent,
    PendingTasksComponent,
    CompletedTasksComponent,
    TaskReportsComponent,
    ProfileComponent,
    HelpCenter
  ],
  imports: [
    BrowserModule,
    FormsModule,
    AppRoutingModule,
    
      ServiceWorkerModule.register('ngsw-worker.js', {
        enabled: !isDevMode(),
        // Register the ServiceWorker as soon as the application is stable
        // or after 30 seconds (whichever comes first).
        registrationStrategy: 'registerWhenStable:30000'
      })
    
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}