import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PreviewObserverScope,
  getPreviewInternals,
  installPreviewObservers,
  mockAnimationFrames,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

describe('WindowPreview3dComponent option transitions with open sash', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  async function assertMaterialTransitionPreservesOpenSash(
    inputName: 'frameColor' | 'glassType',
    preset: string,
  ): Promise<void> {
    const raf = mockAnimationFrames();
    const { fixture, fakeRenderer } = await setupPreviewComponent();
    try {
      const state = getPreviewInternals(fixture);
      fixture.componentRef.setInput('frontSashOpen', 0.6);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const sashFrontRef = state.sashFrontGroup!;
      const frontXBefore = sashFrontRef.position.x;

      fakeRenderer.renderSpy.mockClear();
      const geometryDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
      const materialDisposeSpy = vi.spyOn(THREE.Material.prototype, 'dispose');
      const instancedDisposeSpy = vi.spyOn(THREE.InstancedMesh.prototype, 'dispose');

      fixture.componentRef.setInput(inputName, preset);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      expect(fakeRenderer.renderSpy).toHaveBeenCalledTimes(1);
      expect(geometryDisposeSpy).not.toHaveBeenCalled();
      expect(materialDisposeSpy).not.toHaveBeenCalled();
      expect(instancedDisposeSpy).not.toHaveBeenCalled();
      expect(state.sashFrontGroup).toBe(sashFrontRef);
      expect(state.sashFrontGroup!.position.x).toBe(frontXBefore);
    } finally {
      fixture.destroy();
    }
  }

  it.each(['White', 'Jet Black', 'Aluminium Grey', 'Golden Oak'])(
    'OPT-02 frame colour transition to %s updates in place without rebuild while sash is open',
    async (frameColor) => {
      await assertMaterialTransitionPreservesOpenSash('frameColor', frameColor);
    },
  );

  it.each(['Triple Glazing', 'Laminated Safety Glass', 'Tinted Solar Glass'])(
    'OPT-02 glass type transition to %s updates in place without rebuild while sash is open',
    async (glassType) => {
      await assertMaterialTransitionPreservesOpenSash('glassType', glassType);
    },
  );
});
