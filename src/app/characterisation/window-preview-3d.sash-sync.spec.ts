import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PreviewObserverScope,
  getPreviewInternals,
  installPreviewObservers,
  mockAnimationFrames,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

describe('WindowPreview3dComponent sash sync characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it('S-06 resolves simultaneous sum-violating inputs (1, 1) via the both-changed else branch', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);

      // Simultaneous change in one cycle hits syncSashOpenState's both-changed else branch:
      // nextFront = candidateFront (1), nextBack = min(candidateBack, max(0, 1 - nextFront)) (0).
      fixture.componentRef.setInput('frontSashOpen', 1);
      fixture.componentRef.setInput('backSashOpen', 1);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      expect(fixture.componentInstance.frontSashOpen()).toBe(1);
      expect(fixture.componentInstance.backSashOpen()).toBe(0);
      expect(state.sashFrontGroup!.position.x).toBeCloseTo(
        state.closedSashOffsetX - 1.0 * state.maxSashTravelM,
        5,
      );
      expect(state.sashBackGroup!.position.x).toBeCloseTo(-state.closedSashOffsetX, 5);
    } finally {
      fixture.destroy();
    }
  });

  it('SASH-02 normalizes non-finite sash inputs to 0 and makes resetSashPositions at 0/0 a no-op', async () => {
    const raf = mockAnimationFrames();
    const { fixture, fakeRenderer } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);

      fixture.componentRef.setInput('frontSashOpen', Number.NaN);
      fixture.componentRef.setInput('backSashOpen', Number.POSITIVE_INFINITY);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const front = fixture.componentInstance.frontSashOpen();
      const back = fixture.componentInstance.backSashOpen();
      expect(front).toBe(0);
      expect(back).toBe(0);
      expect(front + back).toBeLessThanOrEqual(1);
      expect(Number.isFinite(state.sashFrontGroup!.position.x)).toBe(true);
      expect(Number.isFinite(state.sashBackGroup!.position.x)).toBe(true);

      fakeRenderer.renderSpy.mockClear();
      raf.rafSpy.mockClear();
      state.resetSashPositions();
      raf.flushAll();

      expect(raf.callbacks.size).toBe(0);
      expect(fakeRenderer.renderSpy).not.toHaveBeenCalled();
    } finally {
      fixture.destroy();
    }
  });
});
