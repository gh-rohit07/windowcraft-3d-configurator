import { Component, signal } from '@angular/core';
import { WindowPreview3dComponent } from './window-preview-3d/window-preview-3d.component';

const DEFAULT_WIDTH_MM = 1200;
const DEFAULT_HEIGHT_MM = 1000;
const MIN_WIDTH_MM = 300;
const MAX_WIDTH_MM = 4000;
const MIN_HEIGHT_MM = 300;
const MAX_HEIGHT_MM = 3000;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [WindowPreview3dComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly _width = signal(DEFAULT_WIDTH_MM);
  private readonly _height = signal(DEFAULT_HEIGHT_MM);
  private readonly _widthInput = signal(String(DEFAULT_WIDTH_MM));
  private readonly _heightInput = signal(String(DEFAULT_HEIGHT_MM));
  private readonly _frameColor = signal('Anthracite');
  private readonly _glassType = signal('Double Glazing');

  get width(): number {
    return this._width();
  }
  set width(value: number) {
    const validated = this.clampFinite(value, MIN_WIDTH_MM, MAX_WIDTH_MM, DEFAULT_WIDTH_MM);
    this._width.set(validated);
    this._widthInput.set(String(validated));
  }

  get height(): number {
    return this._height();
  }
  set height(value: number) {
    const validated = this.clampFinite(value, MIN_HEIGHT_MM, MAX_HEIGHT_MM, DEFAULT_HEIGHT_MM);
    this._height.set(validated);
    this._heightInput.set(String(validated));
  }

  get widthInput(): string {
    return this._widthInput();
  }
  set widthInput(value: string) {
    this._widthInput.set(value);
  }

  get heightInput(): string {
    return this._heightInput();
  }
  set heightInput(value: string) {
    this._heightInput.set(value);
  }

  get frameColor(): string {
    return this._frameColor();
  }
  set frameColor(value: string) {
    this._frameColor.set(value);
  }

  get glassType(): string {
    return this._glassType();
  }
  set glassType(value: string) {
    this._glassType.set(value);
  }

  get estimatedPrice(): number {
    return this._width() * this._height() * 0.015;
  }

  onWidthInput(rawValue: string): void {
    this._widthInput.set(rawValue);
    this._width.set(this.validateDimension(rawValue, MIN_WIDTH_MM, MAX_WIDTH_MM, DEFAULT_WIDTH_MM));
  }

  commitWidthInput(): void {
    const validated = this.validateDimension(
      this._widthInput(),
      MIN_WIDTH_MM,
      MAX_WIDTH_MM,
      DEFAULT_WIDTH_MM,
    );
    this._width.set(validated);
    this._widthInput.set(String(validated));
  }

  onHeightInput(rawValue: string): void {
    this._heightInput.set(rawValue);
    this._height.set(
      this.validateDimension(rawValue, MIN_HEIGHT_MM, MAX_HEIGHT_MM, DEFAULT_HEIGHT_MM),
    );
  }

  commitHeightInput(): void {
    const validated = this.validateDimension(
      this._heightInput(),
      MIN_HEIGHT_MM,
      MAX_HEIGHT_MM,
      DEFAULT_HEIGHT_MM,
    );
    this._height.set(validated);
    this._heightInput.set(String(validated));
  }

  private validateDimension(
    rawValue: string,
    min: number,
    max: number,
    fallback: number,
  ): number {
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      return fallback;
    }

    return this.clampFinite(Number(trimmed), min, max, fallback);
  }

  private clampFinite(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) {
      return fallback;
    }

    return Math.min(max, Math.max(min, value));
  }
}
