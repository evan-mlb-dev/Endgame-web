import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UniverseService } from '@app/services/universeService';
import { fromEvent } from 'rxjs';

@Component({
  selector: 'app-main-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './main-nav.html',
  styleUrl: './main-nav.scss',
  standalone: true,
})
export class MainNav implements AfterViewInit {
  private destroyRef = inject(DestroyRef);
  public universe = inject(UniverseService);

  private hovered = signal<HTMLElement | null>(null);
  private active = signal<HTMLElement | null>(null);
  private layout = signal(0);
  public ready = signal(false);

  public indicator = computed(() => {
    this.layout();
    const active = this.active();
    const target = this.hovered() ?? active;
    if (!target) return null;
    return {
      left: target.offsetLeft,
      width: target.offsetWidth,
      hover: target !== active,
    };
  });

  ngAfterViewInit(): void {
    fromEvent(window, 'resize')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refreshLayout());

    document.fonts?.ready.then(() => this.refreshLayout());

    requestAnimationFrame(() => {
      this.refreshLayout();
      requestAnimationFrame(() => this.ready.set(true));
    });
  }

  onHover(link: HTMLElement | null): void {
    this.hovered.set(link);
  }

  onActiveChange(link: HTMLElement, isActive: boolean): void {
    if (isActive) {
      this.active.set(link);
    } else if (this.active() === link) {
      this.active.set(null);
    }
  }

  private refreshLayout(): void {
    this.layout.update((value) => value + 1);
  }
}
