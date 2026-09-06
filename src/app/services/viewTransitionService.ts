import { ApplicationRef, inject, Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ViewTransitionService {
  private appRef = inject(ApplicationRef);
  private isRunning = false;

  run(update: () => void): void {
    if (!document.startViewTransition || document.hidden || this.isRunning) {
      update();
      return;
    }

    this.isRunning = true;
    const transition = document.startViewTransition(() => {
      update();
      this.appRef.tick();
    });

    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => (this.isRunning = false));
  }
}
