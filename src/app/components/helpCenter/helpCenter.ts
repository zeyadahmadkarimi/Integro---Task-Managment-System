import { Component, OnInit } from '@angular/core';
import { ThemeService } from '../../services/theme.service';

interface GuideItem {
  stepNumber: string;
  title: string;
  description: string;
}

interface ContactDetail {
  label: string;
  value: string;
  linkUrl?: string;
}

interface HelpSection {
  id: string;
  title: string;
  summary: string;
  guideItems?: GuideItem[];
  contactDetails?: ContactDetail[];
  mailChecklist?: string[];
}

@Component({
  selector: 'app-help-center',
  standalone: false,
  templateUrl: './helpCenter.html',
  styleUrl: './helpCenter.css'
})
export class HelpCenter implements OnInit {
  selectedSectionId = 'user-guide';

  helpSections: HelpSection[] = [
    {
      id: 'user-guide',
      title: 'User Guide',
      summary: 'How to navigate and work in Integro.',
      guideItems: [
        {
          stepNumber: '1.',
          title: 'Navigation',
          description: 'Use the top bar and left sidebar to switch between Home, Tasks, Pending Tasks, Completed Tasks, Task Reports, and Profile.'
        },
        {
          stepNumber: '2.',
          title: 'Task Workflow',
          description: 'Create and update tasks in Tasks, check open items in Pending Tasks, and review finished work in Completed Tasks.'
        },
        {
          stepNumber: '3.',
          title: 'Reports & Search',
          description: 'Filter tasks by date and status in Task Reports, or use the search input to find items quickly.'
        },
        {
          stepNumber: '4.',
          title: 'Profile Access',
          description: 'Open Profile from the sidebar or top-right user badge to manage account details.'
        }
      ]
    },
    {
      id: 'task-management',
      title: 'Task Management Help',
      summary: 'Create, edit, delete, assign, and complete tasks.',
      guideItems: [
        {
          stepNumber: '1.',
          title: 'Create Task',
          description: 'Fill title, status, due date, and description in Tasks to add a new task.'
        },
        {
          stepNumber: '2.',
          title: 'Edit & Assign',
          description: 'Edit an existing task to update its details, due date, status, or assigned person.'
        },
        {
          stepNumber: '3.',
          title: 'Complete Task',
          description: 'Change task status to Completed once the task is finished.'
        },
        {
          stepNumber: '4.',
          title: 'Delete Task',
          description: 'Delete tasks that are no longer required from the task list.'
        }
      ]
    },
    {
      id: 'account-profile',
      title: 'Account & Profile',
      summary: 'Profile details, password updates, and account settings.',
      guideItems: [
        {
          stepNumber: '1.',
          title: 'Profile Details',
          description: 'View and update user details in the Profile section.'
        },
        {
          stepNumber: '2.',
          title: 'Availability Status',
          description: 'Set your current availability status in Profile.'
        },
        {
          stepNumber: '3.',
          title: 'Password Change',
          description: 'Enter current password and new password to update your password.'
        },
        {
          stepNumber: '4.',
          title: 'Session Timer',
          description: 'Monitor remaining session time from the top navigation bar.'
        }
      ]
    },
    {
      id: 'notifications-help',
      title: 'Notifications Help',
      summary: 'Reminders, deadlines, and notification preferences.',
      guideItems: [
        {
          stepNumber: '1.',
          title: 'New Task Alerts',
          description: 'Enable or disable new task notifications in Profile.'
        },
        {
          stepNumber: '2.',
          title: 'Due Date Reminders',
          description: 'Keep due date alerts active to track upcoming deadlines.'
        },
        {
          stepNumber: '3.',
          title: 'Weekly Reports',
          description: 'Manage weekly report notification preferences in Profile.'
        },
        {
          stepNumber: '4.',
          title: 'Deadline Tracking',
          description: 'Check due dates regularly in Home and Pending Tasks.'
        }
      ]
    },
    {
      id: 'faqs',
      title: 'FAQs',
      summary: 'Common questions and answers.',
      guideItems: [
        {
          stepNumber: '1.',
          title: 'Pending vs. Completed Tasks',
          description: 'Pending Tasks lists unfinished items; Completed Tasks shows finished tasks.'
        },
        {
          stepNumber: '2.',
          title: 'Viewing Task Reports',
          description: 'Select start date, end date, and status in Task Reports to view records.'
        },
        {
          stepNumber: '3.',
          title: 'Data Not Updating',
          description: 'Refresh the page and verify that the backend service and session are active.'
        },
        {
          stepNumber: '4.',
          title: 'Sidebar Visibility',
          description: 'Click the menu toggle button in the top bar if the sidebar is hidden.'
        }
      ]
    },
    {
      id: 'contact-support',
      title: 'Contact Support',
      summary: 'Developer contact and software issue reporting details.',
      contactDetails: [
        { label: 'Developer', value: 'Zeyad Ahmad Karimi' },
        { label: 'Email', value: 'zeyad.a.karimi@gmail.com', linkUrl: 'mailto:zeyad.a.karimi@gmail.com' },
        { label: 'Mobile', value: '+91 9122614742', linkUrl: 'tel:+919122614742' }
      ],
      mailChecklist: [
        'Page or section name where the issue occurred.',
        'Action performed before the error appeared.',
        'Error message, status code, or screenshot.',
        'Browser name and active session state.'
      ]
    }
  ];

  constructor(private themeService: ThemeService) {}

  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
  }

  get activeSection(): HelpSection {
    return this.helpSections.find((section) => section.id === this.selectedSectionId) || this.helpSections[0];
  }

  selectSection(sectionId: string): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
    this.selectedSectionId = sectionId;
  }
}