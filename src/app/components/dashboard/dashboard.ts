import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { GameStatusCounts } from '@app/models/game-status.enum';
import { AuthService } from '@app/services/authService';
import { UniverseService } from '@app/services/universeService';
import { UserGameService } from '@app/services/userGameService';
import { filter, map, Subscription } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  standalone: true,
})
export class Dashboard implements OnInit, OnDestroy {
  // services
  private userGameService = inject(UserGameService);
  private authService = inject(AuthService);
  private router = inject(Router);
  public universe = inject(UniverseService);

  //route
  private route = inject(ActivatedRoute);

  // vars
  gameCounts: GameStatusCounts | null = null;
  animatedStatus = signal<string | null>(null);

  // subs
  private subCounts?: Subscription;
  private subAnimation?: Subscription;

  public status = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('status'))),
    { requireSync: true },
  );

  private path = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: this.router.url.split(/[?#]/)[0] },
  );

  public isExplore = computed(
    () => this.path() === this.universe.config().explorePath,
  );

  navigateToExplore(): void {
    this.router.navigate([this.universe.config().explorePath]);
  }

  navigateToStatus(status: string): void {
    this.triggerAnimation(status);
    setTimeout(() => {
      this.router.navigate([this.universe.config().backlogPath], {
        queryParams: { status },
      });
    }, 100);
  }

  ngOnInit(): void {
    this.subCounts = this.userGameService.gameCounts$.subscribe((counts) => {
      this.gameCounts = counts;
    });

    if (this.authService.isSessionValid()) {
      this.userGameService.refreshGameCounts();
      this.userGameService.refreshUserGames();
    }

    this.subAnimation = this.userGameService.animatedStatus$.subscribe(
      (status) => {
        this.triggerAnimation(status);
      },
    );
  }

  private triggerAnimation(statusKey: string | null): void {
    this.animatedStatus.set(statusKey);
    setTimeout(() => {
      this.animatedStatus.set('none');
    }, 600);
  }

  ngOnDestroy(): void {
    this.subCounts?.unsubscribe();
    this.subAnimation?.unsubscribe();
  }
}
