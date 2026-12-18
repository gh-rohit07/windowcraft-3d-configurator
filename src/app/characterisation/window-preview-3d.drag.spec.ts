import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCanvasRect, mockPointerCapture } from '../../../testing/browser-mocks.helper';
import {
  PreviewObserverScope,
  getPreviewInternals,
  installPreviewObservers,
  mockAnimationFrames,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

describe('WindowPreview3dComponent drag mode and clamp characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it.each([
    { label: 'front-facing camera selects plane mode', edgeOn: false, expectedMode: 'plane' as const },
    { label: 'near-edge-on camera selects screen mode', edgeOn: true, expectedMode: 'screen' as const },
  ])('PTR-10 $label', async ({ edgeOn, expectedMode }) => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent({
      initialInputs: { width: 1200, height: 1000 },
    });
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      mockPointerCapture(canvas);

      if (edgeOn) {
        state.controls!.target.set(0, 0, 0);
        state.camera!.position.set(2.05, 0.01, 0.055);
        state.camera!.lookAt(0, 0, 0);
        state.camera!.updateMatrixWorld(true);
        state.controls!.update();
        raf.flushAll();
      }

      const frontPaneWorld = new THREE.Vector3();
      state.sashFrontGroup!.getObjectByName('glass-pane')!.getWorldPosition(frontPaneWorld);
      const ndc = frontPaneWorld.clone().project(state.camera!);
      const clientX = ((ndc.x + 1) / 2) * 600;
      const clientY = ((1 - ndc.y) / 2) * 320;

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 1,
          button: 0,
          clientX,
          clientY,
        }),
      );

      expect(state.activeSashDrag).not.toBeNull();
      expect(state.activeSashDrag!.mode).toBe(expectedMode);

      canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX, clientY }));
    } finally {
      fixture.destroy();
    }
  });

  it('PTR-11 intersectDragPlane returns null when |ray · normal| < 0.1', async () => {
    const { fixture } = await setupPreviewComponent({
      initialInputs: { width: 1200, height: 1000 },
    });
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);

      // Position camera along +Z looking at origin; center pointer ray direction is (0, 0, -1).
      state.camera!.position.set(0, 0, 3);
      state.camera!.lookAt(0, 0, 0);
      state.camera!.updateMatrixWorld(true);

      // Plane normal along +X gives |ray · normal| = 0 < 0.1.
      const grazingPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
      const result = state.intersectDragPlane(
        new PointerEvent('pointermove', { clientX: 300, clientY: 160 }),
        grazingPlane,
      );

      expect(result).toBeNull();
    } finally {
      fixture.destroy();
    }
  });

  it('SASH-01 pointer-path drag clamps front sash at 0 when rear sash is 1.0', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent({
      initialInputs: { width: 1200, height: 1000, backSashOpen: 1 },
    });
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      mockPointerCapture(canvas);
      raf.flushAll();

      expect(state.controls!.enabled).toBe(true);
      expect(fixture.componentInstance.backSashOpen()).toBe(1);

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 5,
          button: 0,
          clientX: 400,
          clientY: 160,
        }),
      );
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 5,
          clientX: 320,
          clientY: 160,
        }),
      );
      raf.flushAll();
      canvas.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId: 5,
          clientX: 320,
          clientY: 160,
        }),
      );

      expect(fixture.componentInstance.frontSashOpen()).toBe(0);
      expect(fixture.componentInstance.backSashOpen()).toBe(1);
      expect(state.controls!.enabled).toBe(true);
    } finally {
      fixture.destroy();
    }
  });
});
