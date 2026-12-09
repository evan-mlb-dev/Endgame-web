import { UniverseSwitch } from '../universe-switch/universe-switch';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { Dashboard } from '../dashboard/dashboard';
import { LoginAction } from '../login-action/login-action';
import { Logo } from '../logo/logo';
import { ThemeSwitch } from '../theme-switch/theme-switch';

const SWITCH_MARGIN = 16;

@Component({
  selector: 'app-header',
  imports: [LoginAction, Logo, Dashboard, ThemeSwitch, UniverseSwitch],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  standalone: true,
})
export class Header implements AfterViewInit {
  private destroyRef = inject(DestroyRef);
  private labeledWidth = 0;

  iconsOnly = signal(false);

  @ViewChild('header') header?: ElementRef<HTMLElement>;
  @ViewChild('compact', { read: ElementRef }) compact?: ElementRef<HTMLElement>;
  @ViewChild('logo', { read: ElementRef }) logo?: ElementRef<HTMLElement>;
  @ViewChild('theme', { read: ElementRef }) theme?: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    const element = this.header?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty(
        '--header-height',
        `${Math.round(element.getBoundingClientRect().height)}px`,
      );
      this.fitSwitch();
    });
    observer.observe(element);
    if (this.logo) observer.observe(this.logo.nativeElement);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private fitSwitch(): void {
    const header = this.header?.nativeElement;
    const compact = this.compact?.nativeElement;
    const logo = this.logo?.nativeElement;
    const theme = this.theme?.nativeElement;
    if (!header || !compact || !logo || !theme) return;
    const inner = compact.querySelector('.universe-switch');
    if (!inner) return;
    const switchRect = inner.getBoundingClientRect();
    if (switchRect.width === 0) return;
    if (!this.iconsOnly()) this.labeledWidth = switchRect.width;
    if (this.labeledWidth === 0) return;
    const headerRect = header.getBoundingClientRect();
    const half = this.labeledWidth / 2 + SWITCH_MARGIN;
    let fits: boolean;
    if (getComputedStyle(compact).position === 'static') {
      fits = headerRect.width >= this.labeledWidth + SWITCH_MARGIN * 2;
    } else {
      const center = headerRect.left + headerRect.width / 2;
      fits =
        center - half >= logo.getBoundingClientRect().right &&
        center + half <= theme.getBoundingClientRect().left;
    }
    this.iconsOnly.set(!fits);
  }
}
