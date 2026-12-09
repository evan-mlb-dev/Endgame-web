import { UniverseSwitch } from '../universe-switch/universe-switch';
import { Component } from '@angular/core';
import { Dashboard } from '../dashboard/dashboard';
import { LoginAction } from '../login-action/login-action';
import { Logo } from '../logo/logo';
import { ThemeSwitch } from '../theme-switch/theme-switch';

@Component({
  selector: 'app-header',
  imports: [LoginAction, Logo, Dashboard, ThemeSwitch, UniverseSwitch],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  standalone: true,
})
export class Header {}
