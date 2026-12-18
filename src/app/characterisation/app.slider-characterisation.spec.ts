import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCanvasRect, mockPointerCapture } from '../../../testing/browser-mocks.helper';
import {
  PreviewObserverScope,
  installPreviewObservers,
  mockAnimationFrames,
  setupAppFixture,
} from '../../../testing/three-preview.helper';

describe('App slider and App-to-3D interaction characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it('U-05.10 exposes dynamic aria-valuetext on front and rear sliders', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const frontSlider = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
      const backSlider = el.querySelector<HTMLInputElement>('#backSashOpen')!;

      expect(frontSlider.getAttribute('aria-valuetext')).toBe('0% of track (max 100%)');
      expect(backSlider.getAttribute('aria-valuetext')).toBe('0% of track (max 100%)');

      frontSlider.value = '65';
      frontSlider.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(frontSlider.getAttribute('aria-valuetext')).toBe('65% of track (max 100%)');
      expect(backSlider.getAttribute('aria-valuetext')).toBe('0% of track (max 35%)');
    } finally {
      fixture.destroy();
    }
  });

  it('U-05.11 scopes aria-valuemin to sliders and inputmode to numeric dimension inputs', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const frontSlider = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
      const backSlider = el.querySelector<HTMLInputElement>('#backSashOpen')!;
      const widthInput = el.querySelector<HTMLInputElement>('#width')!;
      const heightInput = el.querySelector<HTMLInputElement>('#height')!;

      expect(frontSlider.getAttribute('aria-valuemin')).toBe('0');
      expect(backSlider.getAttribute('aria-valuemin')).toBe('0');
      expect(frontSlider.hasAttribute('inputmode')).toBe(false);
      expect(backSlider.hasAttribute('inputmode')).toBe(false);
      expect(widthInput.getAttribute('inputmode')).toBe('numeric');
      expect(heightInput.getAttribute('inputmode')).toBe('numeric');
    } finally {
      fixture.destroy();
    }
  });

  it('DIM-02 preserves sash openings, dynamic maxima and readouts across width edits and resets cleanly', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const frontSlider = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
      const backSlider = el.querySelector<HTMLInputElement>('#backSashOpen')!;
      const widthInput = el.querySelector<HTMLInputElement>('#width')!;
      const resetButton = el.querySelector<HTMLButtonElement>('#resetSashes')!;

      frontSlider.value = '45';
      frontSlider.dispatchEvent(new Event('input'));
      backSlider.value = '25';
      backSlider.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      widthInput.value = '2400';
      widthInput.dispatchEvent(new Event('input'));
      widthInput.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();

      const frontReadout = frontSlider.closest('.field')!.querySelector('.field__value')!;
      const backReadout = backSlider.closest('.field')!.querySelector('.field__value')!;

      expect(frontSlider.getAttribute('aria-valuenow')).toBe('45');
      expect(backSlider.getAttribute('aria-valuenow')).toBe('25');
      expect(frontSlider.max).toBe('75');
      expect(backSlider.max).toBe('55');
      expect(frontReadout.textContent?.trim()).toBe('45%');
      expect(backReadout.textContent?.trim()).toBe('25%');
      expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe('36000.00');

      resetButton.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(frontSlider.value).toBe('0');
      expect(backSlider.value).toBe('0');
    } finally {
      fixture.destroy();
    }
  });

  it('INT-01 propagates real-raycaster 3D front sash drag back to App slider and percent getter', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const canvas = el.querySelector<HTMLCanvasElement>('app-window-preview-3d canvas')!;
      mockCanvasRect(canvas, 600, 320);
      mockPointerCapture(canvas);

      const frontSlider = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
      const backSlider = el.querySelector<HTMLInputElement>('#backSashOpen')!;

      // Drag left on screen (400 -> 250 at y=160) to open the front sash toward -X.
      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 1,
          button: 0,
          clientX: 400,
          clientY: 160,
        }),
      );
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 1,
          clientX: 250,
          clientY: 160,
        }),
      );
      raf.flushAll();
      canvas.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId: 1,
          clientX: 250,
          clientY: 160,
        }),
      );

      fixture.detectChanges();
      await fixture.whenStable();

      expect(frontSlider.value).not.toBe('0');
      expect(Number(frontSlider.value)).toBeGreaterThan(0);
      expect(frontSlider.getAttribute('aria-valuenow')).toBe(frontSlider.value);
      expect(Number(frontSlider.value)).toBe(fixture.componentInstance.frontSashPercent);
      expect(backSlider.value).toBe('0');
      expect(fixture.componentInstance.backSashPercent).toBe(0);
    } finally {
      fixture.destroy();
    }
  });
});
