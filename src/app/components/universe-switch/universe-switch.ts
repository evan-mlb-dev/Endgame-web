import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  AVAILABLE_UNIVERSES,
  UniverseConfig,
  UniverseService,
} from '@app/services/universeService';

@Component({
  selector: 'app-universe-switch',
  standalone: true,
  templateUrl: './universe-switch.html',
  styleUrl: './universe-switch.scss',
})
export class UniverseSwitch {
  private router = inject(Router);
  public universeService = inject(UniverseService);
  public universes = AVAILABLE_UNIVERSES;

  select(config: UniverseConfig, enabled: boolean): void {
    if (!enabled || config.key === this.universeService.universe()) return;
    const onBacklog = this.router.url.split('?')[0].endsWith('backlog');
    if (onBacklog) {
      const status = this.router.parseUrl(this.router.url).queryParams[
        'status'
      ];
      this.router.navigate([config.backlogPath], {
        queryParams: { status: status ?? 'PLAYING' },
      });
    } else {
      this.router.navigate([config.explorePath]);
    }
  }
}
