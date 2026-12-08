import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ActionBar } from './action-bar/action-bar';

@Component({
  imports: [RouterOutlet, ActionBar],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('angular-app');
}
