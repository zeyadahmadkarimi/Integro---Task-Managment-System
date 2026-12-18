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
import { Trash } from './components/trash/trash';
import { DeleteConfirmationModal } from './components/delete-confirmation-modal/delete-confirmation-modal';
import { Calendar } from './components/calendar/calendar';
import { KanbanBoard } from './components/kanban-board/kanban-board';
import { Favorites } from './components/favorites/favorites';
import { AllProjects } from './components/allProjects/allProjects';
import { CreateProject } from './components/createProject/createProject';
import { ProjectOverview } from './components/projectOverview/projectOverview';
import { TeamsMembers } from './components/teams-members/teams-members';
import { TaskAssignment } from './components/task-assignment/task-assignment';
import { CommentsDiscussions } from './components/commentsDiscussions/commentsDiscussions';
import { FileAttachments } from './components/fileAttachments/fileAttachments';
import { ActivityLog } from './components/activityLog/activityLog';
import { Analytics } from './components/analytics/analytics';
import { WorkloadManagement } from './components/workload-management/workload-management';
import { Achievements } from './components/achievements/achievements';
import { Notifications } from './components/notifications/notifications';
import { AiAssistant } from './components/aiAssistant/aiAssistant';
import { DescriptionGenerator } from './components/descriptionGenerator/descriptionGenerator';
import { TaskBreakdown } from './components/task-breakdown/task-breakdown';
import { SmartScheduling } from './components/smartScheduling/smartScheduling';
import { Settings } from './components/settings/settings';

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
    HelpCenter,
    Trash,
    DeleteConfirmationModal,
    Calendar,
    KanbanBoard,
    Favorites,
    AllProjects,
    CreateProject,
    ProjectOverview,
    TeamsMembers,
    TaskAssignment,
    CommentsDiscussions,
    FileAttachments,
    ActivityLog,
    Analytics,
    WorkloadManagement,
    Achievements,
    Notifications,
    AiAssistant,
    DescriptionGenerator,
    TaskBreakdown,
    SmartScheduling,
    Settings,
  ],
  imports: [
    BrowserModule,
    FormsModule,
    AppRoutingModule,

    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Register the ServiceWorker as soon as the application is stable
      // or after 30 seconds (whichever comes first).
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
