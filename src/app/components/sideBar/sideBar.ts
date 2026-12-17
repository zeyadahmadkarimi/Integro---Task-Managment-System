
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sideBar.html',
  styleUrls: ['./sideBar.css']
})
export class SidebarComponent implements OnInit {

  @Input() isCollapsed = false;
  @Input() isMobileOpen = false;

  @Output() optionSelected = new EventEmitter<void>();

  expandedMenu: string | null = null;

  constructor(private themeService: ThemeService) {}

  ngOnInit(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }
  }

  // Open or close submenu on click
  toggleMenu(menuName: string): void {
    if (this.isCollapsed && !this.isMobileOpen) {
      return;
    }

    this.expandedMenu =
      this.expandedMenu === menuName ? null : menuName;
  }

  // Handle submenu option selection
  onOptionClick(): void {
    if (!this.themeService.isDarkMode()) {
      this.themeService.setLightMode();
    }

    this.expandedMenu = null;
    this.optionSelected.emit();
  }
}
