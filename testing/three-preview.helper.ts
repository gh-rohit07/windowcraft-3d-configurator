// M0-HELPER-MARKER-THREE-PREVIEW

import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { vi } from 'vitest';
import {
  SCENE_ENVIRONMENT_FACTORY,
  SceneEnvironmentHandle,
  WEBGL_RENDERER_FACTORY,
  WindowPreview3dComponent,
} from '../src/app/window-preview-3d/window-preview-3d.component';
import { App } from '../src/app/app';
import { mockElementSize } from './browser-mocks.helper';

export interface FakeRendererHandle {
  renderer: THREE.WebGLRenderer;
  renderSpy: ReturnType<typeof vi.fn>;
  disposeSpy: ReturnType<typeof vi.fn>;
  forceContextLossSpy: ReturnType<typeof vi.fn>;
  setSizeSpy: ReturnType<typeof vi.fn>;
  setPixelRatioSpy: ReturnType<typeof vi.fn>;
}

export interface FakeEnvironmentHandle extends SceneEnvironmentHandle {
  disposeSpy: ReturnType<typeof vi.fn>;
}

export interface ApprovedPreviewInternals {
  scene: THREE.Scene | null;
  camera: THREE.PerspectiveCamera | null;
  controls: OrbitControls | null;
  windowGroup: THREE.Group | null;
  sashFrontGroup: THREE.Group | null;
  sashBackGroup: THREE.Group | null;
  closedSashOffsetX: number;
  maxSashTravelM: number;
  activeSashDrag: {
    readonly mode: 'plane' | 'screen';
    readonly sash: 'front' | 'back';
    readonly pointerId: number;
  } | null;
  unavailable: () => boolean;
  resetCameraFraming: () => void;
  resetSashPositions: () => void;
  intersectDragPlane: (event: PointerEvent, plane: THREE.Plane) => THREE.Vector3 | null;
  rebuildWindowGeometry: () => void;
  dispose: () => void;
}

export function createFakeRenderer(): FakeRendererHandle {
  const renderSpy = vi.fn();
  const disposeSpy = vi.fn();
  const forceContextLossSpy = vi.fn();
  const setSizeSpy = vi.fn();
  const setPixelRatioSpy = vi.fn();

  const renderer = {
    outputColorSpace: THREE.SRGBColorSpace,
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    setPixelRatio: setPixelRatioSpy,
    setSize: setSizeSpy,
    render: renderSpy,
    dispose: disposeSpy,
    forceContextLoss: forceContextLossSpy,
  } as unknown as THREE.WebGLRenderer;

  return {
    renderer,
    renderSpy,
    disposeSpy,
    forceContextLossSpy,
    setSizeSpy,
    setPixelRatioSpy,
  };
}

export function createFakeEnvironment(): FakeEnvironmentHandle {
  const texture = new THREE.Texture();
  const disposeSpy = vi.fn(() => texture.dispose());
  return {
    texture,
    dispose: disposeSpy,
    disposeSpy,
  };
}

export class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();

  static reset(): void {
    MockResizeObserver.instances = [];
  }

  constructor(readonly callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }

  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

export class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);
  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds = [0];

  static reset(): void {
    MockIntersectionObserver.instances = [];
  }

  constructor(readonly callback: IntersectionObserverCallback) {
    MockIntersectionObserver.instances.push(this);
  }

  trigger(isIntersecting: boolean): void {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

export interface AnimationFrameController {
  rafSpy: ReturnType<typeof vi.spyOn>;
  cancelRafSpy: ReturnType<typeof vi.spyOn>;
  callbacks: Map<number, FrameRequestCallback>;
  flushNext: () => boolean;
  flushAll: (maxFrames?: number) => number;
  callsFor: (callback: FrameRequestCallback) => FrameRequestCallback[];
}

export function mockAnimationFrames(): AnimationFrameController {
  const callbacks = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  });
  const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    callbacks.delete(id);
  });

  const flushNext = (): boolean => {
    const first = callbacks.entries().next();
    if (first.done) {
      return false;
    }
    const [id, cb] = first.value;
    callbacks.delete(id);
    cb(performance.now());
    return true;
  };

  const flushAll = (maxFrames = 200): number => {
    let count = 0;
    while (callbacks.size > 0 && count < maxFrames) {
      flushNext();
      count += 1;
    }
    return count;
  };

  const callsFor = (callback: FrameRequestCallback): FrameRequestCallback[] =>
    rafSpy.mock.calls.map(([cb]) => cb).filter((cb) => cb === callback);

  return { rafSpy, cancelRafSpy, callbacks, flushNext, flushAll, callsFor };
}

export function collectMeshes(group: THREE.Group): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshes.push(obj);
    }
  });
  return meshes;
}

export function expandWorldBoxes(obj: THREE.Object3D): THREE.Box3[] {
  if (obj instanceof THREE.InstancedMesh) {
    if (!obj.geometry.boundingBox) {
      obj.geometry.computeBoundingBox();
    }
    const localBox = obj.geometry.boundingBox!;
    const instanceMatrix = new THREE.Matrix4();
    const worldMatrix = new THREE.Matrix4();
    const boxes: THREE.Box3[] = [];
    for (let i = 0; i < obj.count; i += 1) {
      obj.getMatrixAt(i, instanceMatrix);
      worldMatrix.multiplyMatrices(obj.matrixWorld, instanceMatrix);
      boxes.push(localBox.clone().applyMatrix4(worldMatrix));
    }
    return boxes;
  }
  return [new THREE.Box3().setFromObject(obj)];
}

export function getPreviewInternals(
  fixture: ComponentFixture<WindowPreview3dComponent>,
): ApprovedPreviewInternals {
  return fixture.componentInstance as unknown as ApprovedPreviewInternals;
}

export interface PreviewObserverScope {
  restore: () => void;
}

export function installPreviewObservers(): PreviewObserverScope {
  MockResizeObserver.reset();
  MockIntersectionObserver.reset();
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalIntersectionObserver = globalThis.IntersectionObserver;
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;

  return {
    restore: () => {
      globalThis.ResizeObserver = originalResizeObserver;
      if (originalIntersectionObserver === undefined) {
        delete (globalThis as { IntersectionObserver?: typeof IntersectionObserver })
          .IntersectionObserver;
      } else {
        globalThis.IntersectionObserver = originalIntersectionObserver;
      }
    },
  };
}

export async function setupPreviewComponent(options?: {
  rendererFactory?: () => THREE.WebGLRenderer;
  environmentFactory?: () => SceneEnvironmentHandle;
  initialInputs?: Partial<{
    width: number;
    height: number;
    frameColor: string;
    glassType: string;
    frontSashOpen: number;
    backSashOpen: number;
  }>;
  containerSize?: { width: number; height: number };
}): Promise<{
  fixture: ComponentFixture<WindowPreview3dComponent>;
  fakeRenderer: FakeRendererHandle;
  fakeEnvironments: FakeEnvironmentHandle[];
}> {
  const fakeRenderer = createFakeRenderer();
  const fakeEnvironments: FakeEnvironmentHandle[] = [];
  const environmentFactory =
    options?.environmentFactory ??
    (() => {
      const handle = createFakeEnvironment();
      fakeEnvironments.push(handle);
      return handle;
    });
  const rendererFactory = options?.rendererFactory ?? (() => fakeRenderer.renderer);

  await TestBed.configureTestingModule({
    imports: [WindowPreview3dComponent],
    providers: [
      { provide: WEBGL_RENDERER_FACTORY, useValue: rendererFactory },
      { provide: SCENE_ENVIRONMENT_FACTORY, useValue: environmentFactory },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(WindowPreview3dComponent);
  const container = (fixture.nativeElement as HTMLElement).querySelector(
    '.preview-container',
  ) as HTMLDivElement;
  const size = options?.containerSize ?? { width: 600, height: 320 };
  mockElementSize(container, size.width, size.height);

  const inputs = options?.initialInputs;
  if (inputs?.width !== undefined) {
    fixture.componentRef.setInput('width', inputs.width);
  }
  if (inputs?.height !== undefined) {
    fixture.componentRef.setInput('height', inputs.height);
  }
  if (inputs?.frameColor !== undefined) {
    fixture.componentRef.setInput('frameColor', inputs.frameColor);
  }
  if (inputs?.glassType !== undefined) {
    fixture.componentRef.setInput('glassType', inputs.glassType);
  }
  if (inputs?.frontSashOpen !== undefined) {
    fixture.componentRef.setInput('frontSashOpen', inputs.frontSashOpen);
  }
  if (inputs?.backSashOpen !== undefined) {
    fixture.componentRef.setInput('backSashOpen', inputs.backSashOpen);
  }

  fixture.detectChanges();
  await fixture.whenStable();

  return { fixture, fakeRenderer, fakeEnvironments };
}

export async function setupAppFixture(options?: {
  rendererFactory?: () => THREE.WebGLRenderer;
  environmentFactory?: () => SceneEnvironmentHandle;
  containerSize?: { width: number; height: number };
}): Promise<{
  fixture: ComponentFixture<App>;
  fakeRenderer: FakeRendererHandle;
  fakeEnvironments: FakeEnvironmentHandle[];
}> {
  const fakeRenderer = createFakeRenderer();
  const fakeEnvironments: FakeEnvironmentHandle[] = [];
  const environmentFactory =
    options?.environmentFactory ??
    (() => {
      const handle = createFakeEnvironment();
      fakeEnvironments.push(handle);
      return handle;
    });
  const rendererFactory = options?.rendererFactory ?? (() => fakeRenderer.renderer);

  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      { provide: WEBGL_RENDERER_FACTORY, useValue: rendererFactory },
      { provide: SCENE_ENVIRONMENT_FACTORY, useValue: environmentFactory },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(App);
  const container = (fixture.nativeElement as HTMLElement).querySelector(
    '.preview-container',
  ) as HTMLDivElement;
  const size = options?.containerSize ?? { width: 600, height: 320 };
  mockElementSize(container, size.width, size.height);

  fixture.detectChanges();
  await fixture.whenStable();

  return { fixture, fakeRenderer, fakeEnvironments };
}
