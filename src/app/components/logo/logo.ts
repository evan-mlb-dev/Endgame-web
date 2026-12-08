import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AVAILABLE_UNIVERSES,
  UniverseService,
} from '../../services/universeService';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  templateUrl: './logo.html',
  styleUrl: './logo.scss',
})
export class Logo {
  public universe = inject(UniverseService);
  public sizer = AVAILABLE_UNIVERSES[0].config;
}
