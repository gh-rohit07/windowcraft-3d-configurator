import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCanvasRect, mockPointerCapture } from '../../../testing/browser-mocks.helper';
import {
  PreviewObserverScope,
  getPreviewInternals,
  installPreviewObservers,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

describe('WindowPreview3dComponent pointer guard characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it('PTR-04 rejects middle button pointerdown without starting a drag or capturing pointer', async () => {
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      const capture = mockPointerCapture(canvas);

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 4,
          button: 1,
          clientX: 400,
          clientY: 160,
        }),
      );

      expect(state.activeSashDrag).toBeNull();
      expect(capture.setPointerCaptureSpy).not.toHaveBeenCalled();
      expect(state.controls!.enabled).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('PTR-05 lets right-click pointerdown pass through without preventDefault or stopPropagation', async () => {
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      mockPointerCapture(canvas);

      const event = new PointerEvent('pointerdown', {
        pointerId: 5,
        button: 2,
        clientX: 400,
        clientY: 160,
        cancelable: true,
        bubbles: true,
      });
      const stopPropagationSpy = vi.spyOn(event, 'stopPropagation');

      canvas.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
      expect(stopPropagationSpy).not.toHaveBeenCalled();
      expect(state.activeSashDrag).toBeNull();
    } finally {
      fixture.destroy();
    }
  });

  it('PTR-08 ignores foreign lostpointercapture while an owner drag is active', async () => {
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      const capture = mockPointerCapture(canvas);

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 11,
          button: 0,
          clientX: 400,
          clientY: 160,
        }),
      );
      expect(state.activeSashDrag).not.toBeNull();
      expect(state.controls!.enabled).toBe(false);

      canvas.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 99 }));

      expect(state.activeSashDrag).not.toBeNull();
      expect(state.activeSashDrag!.pointerId).toBe(11);
      expect(state.controls!.enabled).toBe(false);
      expect(capture.releasePointerCaptureSpy).not.toHaveBeenCalled();

      canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11 }));
    } finally {
      fixture.destroy();
    }
  });

  it('PTR-12 releases owner pointer capture exactly once and restores controls on pointercancel', async () => {
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      const capture = mockPointerCapture(canvas);

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 12,
          button: 0,
          clientX: 400,
          clientY: 160,
        }),
      );
      expect(state.activeSashDrag).not.toBeNull();
      expect(state.controls!.enabled).toBe(false);

      canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 12 }));

      expect(capture.releasePointerCaptureSpy).toHaveBeenCalledTimes(1);
      expect(capture.releasePointerCaptureSpy).toHaveBeenCalledWith(12);
      expect(state.controls!.enabled).toBe(true);
      expect(state.activeSashDrag).toBeNull();
    } finally {
      fixture.destroy();
    }
  });
});
