import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { UniverseService } from '../../services/universeService';

export type EmptyStateKind = 'to-play' | 'playing' | 'ended';

@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
  standalone: true,
  host: { '[class]': 'kind()' },
})
export class EmptyState {
  private router = inject(Router);
  private universe = inject(UniverseService);

  kind = input.required<EmptyStateKind>();

  icon = computed(() => {
    const config = this.universe.config();
    switch (this.kind()) {
      case 'to-play':
        return 'calendar_add_on';
      case 'playing':
        return config.playingIcon;
      default:
        return 'check_box';
    }
  });

  title = computed(() => {
    const config = this.universe.config();
    switch (this.kind()) {
      case 'to-play':
        return `Your ${config.toPlay.toLowerCase()} list is empty`;
      case 'playing':
        return `Nothing in ${config.playing.toLowerCase()} yet`;
      default:
        return `Nothing ${config.ended.toLowerCase()} yet`;
    }
  });

  message = computed(() => {
    const config = this.universe.config();
    switch (this.kind()) {
      case 'to-play':
        return `Browse the catalogue and line up the ${config.itemPlural} you want next.`;
      case 'playing':
        return `Pick something from your ${config.toPlay.toLowerCase()} list or explore new ${config.itemPlural}.`;
      default:
        return `Finished ${config.itemPlural} will show up here.`;
    }
  });

  explore(): void {
    this.router.navigate([this.universe.config().explorePath]);
  }
}
