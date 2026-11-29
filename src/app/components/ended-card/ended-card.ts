import { Component, computed, input, output, signal } from '@angular/core';
import { Game } from '@app/models/game';

@Component({
  selector: 'app-ended-card',
  standalone: true,
  templateUrl: './ended-card.html',
  styleUrl: './ended-card.scss',
})
export class EndedCard {
  game = input.required<Game>();
  completedAt = input<string | null>(null);
  busy = input<boolean>(false);
  dropped = input<boolean>(false);

  completedAtChange = output<string>();
  replay = output<void>();
  remove = output<void>();

  public imageLoaded = signal(false);
  public today = new Date().toLocaleDateString('sv-SE');

  public formattedDate = computed(() => {
    const value = this.completedAt();
    if (!value) return null;
    return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  });

  openPicker(picker: HTMLInputElement): void {
    if (this.busy()) return;
    if (typeof picker.showPicker === 'function') {
      picker.showPicker();
    } else {
      picker.focus();
      picker.click();
    }
  }

  onDatePicked(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value && value !== this.completedAt()) {
      this.completedAtChange.emit(value);
    }
  }
}
