import { Component } from '@angular/core';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { GameCard } from '../game-card/game-card';

@Component({
  selector: 'app-to-play',
  imports: [GameCard],
  templateUrl: './to-play.html',
  styleUrl: './to-play.scss',
})
export class ToPlay extends BaseBacklogList {}
