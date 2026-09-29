import { Component } from '@angular/core';
import { BaseBacklogList } from '../backlog-list/base-backlog-list';
import { GameCard } from '../game-card/game-card';

@Component({
  selector: 'app-ended',
  imports: [GameCard],
  templateUrl: './ended.html',
  styleUrl: './ended.scss',
})
export class Ended extends BaseBacklogList {}
