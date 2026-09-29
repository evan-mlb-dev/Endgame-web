import { Component } from '@angular/core';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { GameCard } from '../game-card/game-card';

@Component({
  selector: 'app-playing',
  imports: [GameCard],
  templateUrl: './playing.html',
  styleUrl: './playing.scss',
})
export class Playing extends BaseBacklogList {}
