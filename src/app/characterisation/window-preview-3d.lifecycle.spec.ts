import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  installConsoleSpies,
  mockCanvasRect,
  mockElementSize,
  mockPointerCapture,
  overrideDevicePixelRatio,
} from '../../../testing/browser-mocks.helper';
import {
  MockResizeObserver,
  PreviewObserverScope,
  createFakeEnvironment,
  getPreviewInternals,
  installPreviewObservers,
  mockAnimationFrames,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

describe('WindowPreview3dComponent lifecycle and session characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it('U-13 runs mount, dimension/material/sash updates, drag, resize and destroy without console errors or warnings', async () => {
    const consoleSpies = installConsoleSpies();
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      const container = (fixture.nativeElement as HTMLElement).querySelector(
        '.preview-container',
      ) as HTMLDivElement;
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      mockPointerCapture(canvas);
      raf.flushAll();

      fixture.componentRef.setInput('width', 2400);
      fixture.componentRef.setInput('height', 1500);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      fixture.componentRef.setInput('frameColor', 'White');
      fixture.componentRef.setInput('glassType', 'Triple Glazing');
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      fixture.componentRef.setInput('frontSashOpen', 0.4);
      fixture.componentRef.setInput('backSashOpen', 0.2);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const frontPaneWorld = new THREE.Vector3();
      state.sashFrontGroup!.getObjectByName('glass-pane')!.getWorldPosition(frontPaneWorld);
      const ndc = frontPaneWorld.clone().project(state.camera!);
      const hitX = ((ndc.x + 1) / 2) * 600;
      const hitY = ((1 - ndc.y) / 2) * 320;

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 1,
          button: 0,
          clientX: hitX,
          clientY: hitY,
        }),
      );
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 1,
          clientX: hitX - 40,
          clientY: hitY,
        }),
      );
      raf.flushAll();
      canvas.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId: 1,
          clientX: hitX - 40,
          clientY: hitY,
        }),
      );

      mockElementSize(container, 720, 400);
      mockCanvasRect(canvas, 720, 400);
      MockResizeObserver.instances[0].trigger();
      raf.flushAll();
    } finally {
      fixture.destroy();
    }

    expect(consoleSpies.errorSpy).not.toHaveBeenCalled();
    expect(consoleSpies.warnSpy).not.toHaveBeenCalled();
  });

  it('L-10 changes camera position via OrbitControls API without altering sash openings', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent({
      initialInputs: { frontSashOpen: 0.4, backSashOpen: 0.25 },
    });
    try {
      raf.flushAll();
      const state = getPreviewInternals(fixture);
      const camPosBefore = state.camera!.position.clone();

      state.controls!.rotateLeft(0.35);
      state.controls!.update();
      raf.flushAll();

      expect(state.camera!.position.distanceTo(camPosBefore)).toBeGreaterThan(1e-3);
      expect(fixture.componentInstance.frontSashOpen()).toBe(0.4);
      expect(fixture.componentInstance.backSashOpen()).toBe(0.25);
    } finally {
      fixture.destroy();
    }
  });

  it('SES-01 preserves custom zoom ratio and angle across width rebuild with exactly one rebuild', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent({
      initialInputs: { width: 1200, height: 1000 },
    });
    try {
      const state = getPreviewInternals(fixture);
      state.resetCameraFraming();
      raf.flushAll();

      const target = state.controls!.target;
      const dFit1200 = state.camera!.position.distanceTo(target);

      state.controls!.dollyIn(0.6);
      state.controls!.update();
      raf.flushAll();

      const dZoom = state.camera!.position.distanceTo(target);
      const preRatio = dZoom / dFit1200;
      const preSpherical = new THREE.Spherical().setFromVector3(
        state.camera!.position.clone().sub(target),
      );
      expect(preRatio).toBeCloseTo(0.6, 3);

      const rebuildSpy = vi.spyOn(state, 'rebuildWindowGeometry');
      fixture.componentRef.setInput('width', 2400);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const dPost = state.camera!.position.distanceTo(target);
      const postSpherical = new THREE.Spherical().setFromVector3(
        state.camera!.position.clone().sub(target),
      );

      state.resetCameraFraming();
      raf.flushAll();
      const dFit2400 = state.camera!.position.distanceTo(target);

      expect(dPost / dFit2400).toBeCloseTo(preRatio, 3);
      expect(postSpherical.theta).toBeCloseTo(preSpherical.theta, 4);
      expect(postSpherical.phi).toBeCloseTo(preSpherical.phi, 4);
      expect(rebuildSpy).toHaveBeenCalledTimes(1);
    } finally {
      fixture.destroy();
    }
  });

  it('SES-02 cancels active sash drag cleanly when width changes mid-drag without later jump', async () => {
    const raf = mockAnimationFrames();
    const { fixture } = await setupPreviewComponent({
      initialInputs: { width: 1200, height: 1000 },
    });
    try {
      const state = getPreviewInternals(fixture);
      const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
      mockCanvasRect(canvas, 600, 320);
      const capture = mockPointerCapture(canvas);
      raf.flushAll();

      canvas.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: 7,
          button: 0,
          clientX: 400,
          clientY: 160,
        }),
      );
      expect(state.activeSashDrag).not.toBeNull();
      expect(state.controls!.enabled).toBe(false);

      fixture.componentRef.setInput('width', 2400);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      expect(state.activeSashDrag).toBeNull();
      expect(capture.releasePointerCaptureSpy).toHaveBeenCalledWith(7);
      expect(state.controls!.enabled).toBe(true);

      const frontBeforeNextMove = fixture.componentInstance.frontSashOpen();
      const posBeforeNextMove = state.sashFrontGroup!.position.x;

      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId: 7,
          clientX: 200,
          clientY: 160,
        }),
      );
      raf.flushAll();

      expect(fixture.componentInstance.frontSashOpen()).toBe(frontBeforeNextMove);
      expect(state.sashFrontGroup!.position.x).toBe(posBeforeNextMove);
    } finally {
      fixture.destroy();
    }
  });

  it.each([
    {
      row: 1,
      description: 'clamps initial devicePixelRatio 3 to setPixelRatio(2) on init',
      initialDpr: 3,
      transitionDpr: null as number | null,
      expectedPixelRatio: 2,
      expectResizeRender: true,
    },
    {
      row: 2,
      description: 'applies setPixelRatio(2) once when DPR transitions 1 -> 3 via ResizeObserver',
      initialDpr: 1,
      transitionDpr: 3 as number | null,
      expectedPixelRatio: 2,
      expectResizeRender: true,
    },
    {
      row: 3,
      description: 'skips setPixelRatio and render when DPR and size are unchanged on ResizeObserver',
      initialDpr: 2,
      transitionDpr: null as number | null,
      expectedPixelRatio: null as number | null,
      expectResizeRender: false,
    },
  ])(
    'SES-03 row $row $description',
    async ({ row, initialDpr, transitionDpr, expectedPixelRatio, expectResizeRender }) => {
      const restoreDpr = overrideDevicePixelRatio(initialDpr);
      try {
        const raf = mockAnimationFrames();
        const { fixture, fakeRenderer } = await setupPreviewComponent();
        try {
          raf.flushAll();
          if (row === 1) {
            expect(fakeRenderer.setPixelRatioSpy).toHaveBeenCalledWith(expectedPixelRatio);
            return;
          }

          fakeRenderer.setPixelRatioSpy.mockClear();
          fakeRenderer.renderSpy.mockClear();

          if (transitionDpr !== null) {
            Object.defineProperty(window, 'devicePixelRatio', {
              configurable: true,
              writable: true,
              value: transitionDpr,
            });
          }
          MockResizeObserver.instances[0].trigger();
          raf.flushAll();

          if (expectedPixelRatio !== null) {
            expect(fakeRenderer.setPixelRatioSpy).toHaveBeenCalledTimes(1);
            expect(fakeRenderer.setPixelRatioSpy).toHaveBeenCalledWith(expectedPixelRatio);
          } else {
            expect(fakeRenderer.setPixelRatioSpy).not.toHaveBeenCalled();
          }
          if (!expectResizeRender) {
            expect(fakeRenderer.renderSpy).not.toHaveBeenCalled();
          }
        } finally {
          fixture.destroy();
        }
      } finally {
        restoreDpr();
      }
    },
  );

  it('SES-04 enters unavailable fallback and disposes renderer once when context restore fails', async () => {
    let envCalls = 0;
    const { fixture, fakeRenderer } = await setupPreviewComponent({
      environmentFactory: () => {
        envCalls += 1;
        if (envCalls === 1) {
          return createFakeEnvironment();
        }
        throw new Error('Environment restore failed');
      },
    });
    try {
      const state = getPreviewInternals(fixture);
      const el = fixture.nativeElement as HTMLElement;
      const canvas = el.querySelector('canvas')!;

      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(state.unavailable()).toBe(true);
      const fallback = el.querySelector('.preview-fallback');
      expect(fallback).not.toBeNull();
      expect(fallback!.textContent?.trim().length).toBeGreaterThan(0);
      expect(fakeRenderer.disposeSpy).toHaveBeenCalledTimes(1);

      // Listeners were removed by dispose(), so a second restore event does not re-invoke environmentFactory.
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      expect(envCalls).toBe(2);
    } finally {
      fixture.destroy();
    }
  });

  it('SES-05 releases drag on teardown, preserves controls.enabled, clears scene and keeps second dispose idempotent', async () => {
    const { fixture } = await setupPreviewComponent();
    const state = getPreviewInternals(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    mockCanvasRect(canvas, 600, 320);
    const capture = mockPointerCapture(canvas);

    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 15,
        button: 0,
        clientX: 400,
        clientY: 160,
      }),
    );
    expect(state.activeSashDrag).not.toBeNull();
    const controlsRef = state.controls!;

    fixture.destroy();

    expect(capture.releasePointerCaptureSpy).toHaveBeenCalledWith(15);
    expect(controlsRef.enabled).toBe(true);
    expect(state.scene).toBeNull();

    const geomDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    expect(() => state.dispose()).not.toThrow();
    expect(geomDisposeSpy).not.toHaveBeenCalled();
  });
});
