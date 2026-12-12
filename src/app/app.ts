import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Weather } from './weather/weather';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet,Weather],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App {
  protected readonly title = signal('Weather-app');
  public name : string = 'Get live weather updates and search for any city worldwide';
}
