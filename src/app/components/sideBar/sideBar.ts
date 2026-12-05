import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sideBar.html',
  styleUrls: ['./sideBar.css']
})
export class SidebarComponent {
  @Input() isCollapsed = false;
  @Input() isMobileOpen = false;
  @Output() optionSelected = new EventEmitter<void>();

  onOptionClick(): void {
    this.optionSelected.emit();
  }
}