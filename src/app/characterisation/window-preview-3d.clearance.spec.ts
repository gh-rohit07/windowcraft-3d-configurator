import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PreviewObserverScope,
  expandWorldBoxes,
  getPreviewInternals,
  installPreviewObservers,
  mockAnimationFrames,
  setupPreviewComponent,
} from '../../../testing/three-preview.helper';

const S03_CASES = [300, 4000].flatMap((widthMm) =>
  [
    { front: 0, rear: 0 },
    { front: 1, rear: 0 },
    { front: 0, rear: 1 },
    { front: 0.6, rear: 0.4 },
  ].map((sashes) => ({ widthMm, ...sashes })),
);

describe('WindowPreview3dComponent opening-combination clearance sweep', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it.each(S03_CASES)(
    'S-03 keeps sashes inside track bounds, clears hardware/meeting stile, and tracks position at $widthMm mm ($front, $rear)',
    async ({ widthMm, front, rear }) => {
      const raf = mockAnimationFrames();
      const { fixture } = await setupPreviewComponent({
        initialInputs: {
          width: widthMm,
          height: 1000,
          frontSashOpen: front,
          backSashOpen: rear,
        },
      });
      try {
        raf.flushAll();
        const state = getPreviewInternals(fixture);
        const group = state.windowGroup!;
        const frontSash = state.sashFrontGroup!;
        const backSash = state.sashBackGroup!;

        expect(frontSash.position.x).toBeCloseTo(
          state.closedSashOffsetX - front * state.maxSashTravelM,
          5,
        );
        expect(backSash.position.x).toBeCloseTo(
          -state.closedSashOffsetX + rear * state.maxSashTravelM,
          5,
        );

        group.updateMatrixWorld(true);
        const trackSpanHalf = (widthMm / 1000 - 0.136) / 2;
        const frontRailBox = new THREE.Box3().setFromObject(
          frontSash.getObjectByName('sash-rail')!,
        );
        const frontStileBox = new THREE.Box3().setFromObject(
          frontSash.getObjectByName('sash-stile')!,
        );
        const backRailBox = new THREE.Box3().setFromObject(
          backSash.getObjectByName('sash-rail')!,
        );
        const backStileBox = new THREE.Box3().setFromObject(
          backSash.getObjectByName('sash-stile')!,
        );

        expect(frontRailBox.min.x).toBeGreaterThanOrEqual(-trackSpanHalf - 1e-5);
        expect(frontRailBox.max.x).toBeLessThanOrEqual(trackSpanHalf + 1e-5);
        expect(backRailBox.min.x).toBeGreaterThanOrEqual(-trackSpanHalf - 1e-5);
        expect(backRailBox.max.x).toBeLessThanOrEqual(trackSpanHalf + 1e-5);

        const backHandle = backSash.getObjectByName('sash-handle')!;
        const backGripBox = new THREE.Box3().setFromObject(
          backHandle.getObjectByName('handle-grip')!,
        );
        expect(backGripBox.intersectsBox(frontStileBox)).toBe(false);
        expect(backGripBox.intersectsBox(frontRailBox)).toBe(false);

        const backStandoffs = backHandle.getObjectByName(
          'handle-standoff',
        ) as THREE.InstancedMesh;
        for (const standoffBox of expandWorldBoxes(backStandoffs)) {
          expect(standoffBox.intersectsBox(frontStileBox)).toBe(false);
          expect(standoffBox.intersectsBox(frontRailBox)).toBe(false);
        }

        const lockKeeperBox = new THREE.Box3().setFromObject(
          backSash.getObjectByName('lock-keeper')!,
        );
        expect(lockKeeperBox.intersectsBox(frontStileBox)).toBe(false);
        expect(lockKeeperBox.intersectsBox(frontRailBox)).toBe(false);

        const frontHandle = frontSash.getObjectByName('sash-handle')!;
        const frontGripBox = new THREE.Box3().setFromObject(
          frontHandle.getObjectByName('handle-grip')!,
        );
        expect(frontGripBox.intersectsBox(backStileBox)).toBe(false);
        expect(frontGripBox.intersectsBox(backRailBox)).toBe(false);

        const meetingStile = backSash.getObjectByName('meeting-stile') as THREE.Mesh;
        const meetingSeals = backSash.getObjectByName(
          'meeting-stile-seal',
        ) as THREE.InstancedMesh;
        const meetingCaps = backSash.getObjectByName(
          'meeting-stile-cap',
        ) as THREE.InstancedMesh;

        for (const box of [
          new THREE.Box3().setFromObject(meetingStile),
          ...expandWorldBoxes(meetingSeals),
          ...expandWorldBoxes(meetingCaps),
        ]) {
          expect(box.intersectsBox(frontStileBox)).toBe(false);
          expect(box.intersectsBox(frontRailBox)).toBe(false);
        }
      } finally {
        fixture.destroy();
      }
    },
  );
});
