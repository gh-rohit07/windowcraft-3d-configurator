import { Component } from '@angular/core';
import { WindowPreview3d } from './window-preview-3d/window-preview-3d.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [WindowPreview3d],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  width = 1200;
  height = 1000;

  frameColor = 'Anthracite';
  glassType = 'Double Glazing';

  get estimatedPrice(): number {
    return this.width * this.height * 0.015;
  }

}
