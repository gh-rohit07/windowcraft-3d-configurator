import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SCENE_ENVIRONMENT_FACTORY,
  SceneEnvironmentHandle,
  WEBGL_RENDERER_FACTORY,
  WindowPreview3dComponent,
} from './window-preview-3d.component';

interface FakeRendererHandle {
  renderer: THREE.WebGLRenderer;
  renderSpy: ReturnType<typeof vi.fn>;
  disposeSpy: ReturnType<typeof vi.fn>;
  forceContextLossSpy: ReturnType<typeof vi.fn>;
  setSizeSpy: ReturnType<typeof vi.fn>;
}

interface FakeEnvironmentHandle extends SceneEnvironmentHandle {
  disposeSpy: ReturnType<typeof vi.fn>;
}

interface PreviewInternalState {
  scene: THREE.Scene | null;
  camera: THREE.PerspectiveCamera | null;
  controls: OrbitControls | null;
  environmentHandle: SceneEnvironmentHandle | null;
  windowGroup: THREE.Group | null;
  frameMaterial: THREE.MeshPhysicalMaterial | null;
  mullionMaterial: THREE.MeshPhysicalMaterial | null;
  glassMaterial: THREE.MeshPhysicalMaterial | null;
  handleMaterial: THREE.MeshStandardMaterial | null;
  hardwareAccentMaterial: THREE.MeshStandardMaterial | null;
  sealMaterial: THREE.MeshStandardMaterial | null;
  geometryDisposables: Set<THREE.BufferGeometry>;
  instancedMeshDisposables: Set<THREE.InstancedMesh>;
  materialDisposables: Set<THREE.Material>;
  staticGeometries: Record<string, THREE.BufferGeometry> | null;
  widthGeometryCache: Record<string, unknown> | null;
  heightGeometryCache: Record<string, unknown> | null;
  handleGeometryCache: Record<string, unknown> | null;
  lockGeometryCache: Record<string, unknown> | null;
  paneGeometryCache: Record<string, unknown> | null;
  animationFrameId: number | null;
  handleAnimationFrame: FrameRequestCallback;
  hasInitialFraming: boolean;
  hasCustomZoom: boolean;
  sashFrontGroup: THREE.Group | null;
  sashBackGroup: THREE.Group | null;
  closedSashOffsetX: number;
  maxSashTravelM: number;
  appliedFrontOpen: number;
  appliedBackOpen: number;
  raycaster: THREE.Raycaster;
  requestRender: () => void;
  resetCameraFraming: () => void;
  resetSashPositions: () => void;
  unavailable: () => boolean;
}

const EXPECTED_SHARED_GEOMETRY_COUNT = 32;
const EXPECTED_PERSISTENT_MATERIAL_COUNT = 6;
const EXPECTED_DRAW_CALL_MESH_COUNT = 49;
const EXPECTED_INSTANCED_MESH_COUNT = 34;
const EXPECTED_LOGICAL_INSTANCE_COUNT = 119;
const EXPECTED_SCENE_TRIANGLE_COUNT = 6424;

function createFakeRenderer(): FakeRendererHandle {
  const renderSpy = vi.fn();
  const disposeSpy = vi.fn();
  const forceContextLossSpy = vi.fn();
  const setSizeSpy = vi.fn();

  const renderer = {
    outputColorSpace: THREE.SRGBColorSpace,
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    setPixelRatio: vi.fn(),
    setSize: setSizeSpy,
    render: renderSpy,
    dispose: disposeSpy,
    forceContextLoss: forceContextLossSpy,
  } as unknown as THREE.WebGLRenderer;

  return { renderer, renderSpy, disposeSpy, forceContextLossSpy, setSizeSpy };
}

function createFakeEnvironment(): FakeEnvironmentHandle {
  const texture = new THREE.Texture();
  const disposeSpy = vi.fn(() => texture.dispose());
  return {
    texture,
    dispose: disposeSpy,
    disposeSpy,
  };
}

class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();

  constructor(readonly callback: ResizeObserverCallback) {
    MockResizeObserver.instances.push(this);
  }

  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);
  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds = [0];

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

describe('WindowPreview3dComponent', () => {
  let fake: FakeRendererHandle;
  let fakeEnvironments: FakeEnvironmentHandle[];
  let environmentFactorySpy: ReturnType<typeof vi.fn>;
  let originalResizeObserver: typeof ResizeObserver;
  let originalIntersectionObserver: typeof IntersectionObserver | undefined;

  beforeEach(() => {
    MockResizeObserver.instances = [];
    MockIntersectionObserver.instances = [];
    originalResizeObserver = globalThis.ResizeObserver;
    originalIntersectionObserver = globalThis.IntersectionObserver;
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;
    fake = createFakeRenderer();
    fakeEnvironments = [];
    environmentFactorySpy = vi.fn(() => {
      const handle = createFakeEnvironment();
      fakeEnvironments.push(handle);
      return handle;
    });
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    if (originalIntersectionObserver === undefined) {
      delete (globalThis as { IntersectionObserver?: typeof IntersectionObserver })
        .IntersectionObserver;
    } else {
      globalThis.IntersectionObserver = originalIntersectionObserver;
    }
    vi.restoreAllMocks();
  });

  async function setupComponent(
    initialInputs?: Partial<{
      width: number;
      height: number;
      frameColor: string;
      glassType: string;
    }>,
    containerSize: { width: number; height: number } = { width: 600, height: 320 },
  ): Promise<ComponentFixture<WindowPreview3dComponent>> {
    await TestBed.configureTestingModule({
      imports: [WindowPreview3dComponent],
      providers: [
        {
          provide: WEBGL_RENDERER_FACTORY,
          useValue: () => fake.renderer,
        },
        {
          provide: SCENE_ENVIRONMENT_FACTORY,
          useValue: environmentFactorySpy,
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(WindowPreview3dComponent);
    const container = fixture.nativeElement.querySelector('.preview-container') as HTMLDivElement;
    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: containerSize.width,
    });
    Object.defineProperty(container, 'clientHeight', {
      configurable: true,
      value: containerSize.height,
    });

    if (initialInputs?.width !== undefined) {
      fixture.componentRef.setInput('width', initialInputs.width);
    }
    if (initialInputs?.height !== undefined) {
      fixture.componentRef.setInput('height', initialInputs.height);
    }
    if (initialInputs?.frameColor !== undefined) {
      fixture.componentRef.setInput('frameColor', initialInputs.frameColor);
    }
    if (initialInputs?.glassType !== undefined) {
      fixture.componentRef.setInput('glassType', initialInputs.glassType);
    }

    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  function getSceneState(fixture: ComponentFixture<WindowPreview3dComponent>): PreviewInternalState {
    return fixture.componentInstance as unknown as PreviewInternalState;
  }

  function mockAnimationFrames() {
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

  function collectMeshes(group: THREE.Group): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshes.push(obj);
      }
    });
    return meshes;
  }

  function countLogicalInstances(group: THREE.Group): number {
    return collectMeshes(group).reduce(
      (sum, mesh) => sum + (mesh instanceof THREE.InstancedMesh ? mesh.count : 1),
      0,
    );
  }

  function countSceneTriangles(group: THREE.Group): number {
    return collectMeshes(group).reduce((sum, mesh) => {
      const trisPerInstance = mesh.geometry.index
        ? mesh.geometry.index.count / 3
        : mesh.geometry.attributes['position'].count / 3;
      const instances = mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
      return sum + trisPerInstance * instances;
    }, 0);
  }

  function expandWorldBoxes(obj: THREE.Object3D): THREE.Box3[] {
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

  function expectPositiveMeshGeometries(group: THREE.Group): void {
    const meshes = collectMeshes(group);
    expect(meshes).toHaveLength(EXPECTED_DRAW_CALL_MESH_COUNT);
    expect(countLogicalInstances(group)).toBe(EXPECTED_LOGICAL_INSTANCE_COUNT);
    for (const mesh of meshes) {
      if (mesh.geometry instanceof THREE.BoxGeometry) {
        const { width, height, depth } = mesh.geometry.parameters;
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
        expect(depth).toBeGreaterThan(0);
      }
      if (!mesh.geometry.boundingBox) {
        mesh.geometry.computeBoundingBox();
      }
      const bounds = mesh.geometry.boundingBox!;
      expect(bounds.max.x - bounds.min.x).toBeGreaterThan(0);
      expect(bounds.max.y - bounds.min.y).toBeGreaterThan(0);
      expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0);
    }
  }

  it('shows WebGL fallback UI when renderer creation fails', async () => {
    await TestBed.configureTestingModule({
      imports: [WindowPreview3dComponent],
      providers: [
        {
          provide: WEBGL_RENDERER_FACTORY,
          useValue: () => {
            throw new Error('No WebGL');
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(WindowPreview3dComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const fallback = (fixture.nativeElement as HTMLElement).querySelector('.preview-fallback');
    expect(fallback).not.toBeNull();
    expect(fallback?.textContent).toContain('WebGL is unavailable');
  });

  it('shows fallback UI and cleans up partially initialized resources when initialization throws after renderer creation', async () => {
    fake.renderSpy.mockImplementation(() => {
      throw new Error('Shader compilation error');
    });

    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    const fallback = (fixture.nativeElement as HTMLElement).querySelector('.preview-fallback');
    expect(state.unavailable()).toBe(true);
    expect(fallback).not.toBeNull();
    expect(state.scene).toBeNull();
    expect(state.controls).toBeNull();
    expect(state.environmentHandle).toBeNull();
    expect(state.windowGroup).toBeNull();
    expect(state.geometryDisposables.size).toBe(0);
    expect(state.materialDisposables.size).toBe(0);
    expect(state.frameMaterial).toBeNull();
    expect(state.mullionMaterial).toBeNull();
    expect(state.glassMaterial).toBeNull();
    expect(state.handleMaterial).toBeNull();
    expect(state.hardwareAccentMaterial).toBeNull();
    expect(state.sealMaterial).toBeNull();
    expect(fakeEnvironments[0].disposeSpy).toHaveBeenCalledTimes(1);
    expect(fake.disposeSpy).toHaveBeenCalledTimes(1);
    expect(fake.forceContextLossSpy).toHaveBeenCalledTimes(1);
  });

  it('configures ACESFilmicToneMapping, environment reflections and neutral studio lighting', async () => {
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    expect(fake.renderer.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect(fake.renderer.toneMappingExposure).toBe(1);
    expect(environmentFactorySpy).toHaveBeenCalledTimes(1);
    expect(state.scene!.environment).toBe(fakeEnvironments[0].texture);
    expect(state.scene!.environmentIntensity).toBeCloseTo(0.75, 3);

    const hemisphereLights = state.scene!.children.filter(
      (c): c is THREE.HemisphereLight => c instanceof THREE.HemisphereLight,
    );
    const directionalLights = state.scene!.children.filter(
      (c): c is THREE.DirectionalLight => c instanceof THREE.DirectionalLight,
    );

    expect(hemisphereLights).toHaveLength(1);
    expect(hemisphereLights[0].intensity).toBeCloseTo(0.45, 3);
    expect(directionalLights).toHaveLength(2);
  });

  it('default SCENE_ENVIRONMENT_FACTORY generates PMREM from RoomEnvironment and disposes generator and room scene', () => {
    const factory = TestBed.inject(SCENE_ENVIRONMENT_FACTORY);
    const renderTargetTexture = new THREE.Texture();
    const fakeRenderTarget = {
      texture: renderTargetTexture,
      dispose: vi.fn(),
    } as unknown as THREE.WebGLCubeRenderTarget;

    const fromSceneSpy = vi
      .spyOn(THREE.PMREMGenerator.prototype, 'fromScene')
      .mockReturnValue(fakeRenderTarget);
    const pmremDisposeSpy = vi
      .spyOn(THREE.PMREMGenerator.prototype, 'dispose')
      .mockImplementation(() => {});
    const roomDisposeSpy = vi.spyOn(RoomEnvironment.prototype, 'dispose');

    const handle = factory(fake.renderer);

    expect(fromSceneSpy).toHaveBeenCalledTimes(1);
    expect(fromSceneSpy.mock.calls[0][0]).toBeInstanceOf(RoomEnvironment);
    expect(fromSceneSpy.mock.calls[0][1]).toBeCloseTo(0.04, 3);
    expect(roomDisposeSpy).toHaveBeenCalledTimes(1);
    expect(pmremDisposeSpy).toHaveBeenCalledTimes(1);
    expect(handle.texture).toBe(renderTargetTexture);

    handle.dispose();
    expect(fakeRenderTarget.dispose).toHaveBeenCalledTimes(1);
    renderTargetTexture.dispose();
  });

  it('default SCENE_ENVIRONMENT_FACTORY still disposes RoomEnvironment and PMREMGenerator if generation throws', () => {
    const factory = TestBed.inject(SCENE_ENVIRONMENT_FACTORY);
    vi.spyOn(THREE.PMREMGenerator.prototype, 'fromScene').mockImplementation(() => {
      throw new Error('PMREM failed');
    });
    const pmremDisposeSpy = vi
      .spyOn(THREE.PMREMGenerator.prototype, 'dispose')
      .mockImplementation(() => {});
    const roomDisposeSpy = vi.spyOn(RoomEnvironment.prototype, 'dispose');

    expect(() => factory(fake.renderer)).toThrow('PMREM failed');
    expect(roomDisposeSpy).toHaveBeenCalledTimes(1);
    expect(pmremDisposeSpy).toHaveBeenCalledTimes(1);
  });

  it('builds complete sliding window assembly with instanced finishing/hardware, reduced triangles and preserved structure', async () => {
    const fixture = await setupComponent();
    const state = getSceneState(fixture);
    const group = state.windowGroup!;

    expectPositiveMeshGeometries(group);
    expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    expect(state.instancedMeshDisposables.size).toBe(EXPECTED_INSTANCED_MESH_COUNT);
    expect(state.materialDisposables.size).toBe(EXPECTED_PERSISTENT_MATERIAL_COUNT);
    expect(countSceneTriangles(group)).toBe(EXPECTED_SCENE_TRIANGLE_COUNT);

    // Outer frame + inner jamb reveals + bevelled perimeter trims & corner joints
    const horizontalMembers = group.children.filter(
      (c): c is THREE.InstancedMesh<THREE.BoxGeometry> => c.name === 'frame-horizontal',
    );
    const verticalMembers = group.children.filter(
      (c): c is THREE.InstancedMesh<THREE.BoxGeometry> => c.name === 'frame-vertical',
    );
    const jambReveals = group.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'frame-jamb-reveal',
    );
    const bevelHorizontal = group.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'frame-bevel-horizontal',
    );
    const bevelVertical = group.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'frame-bevel-vertical',
    );
    const frameCorners = group.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'frame-corner-joint',
    );
    const innerLips = group.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'frame-inner-lip',
    );
    expect(horizontalMembers).toHaveLength(1);
    expect(horizontalMembers[0]).toBeInstanceOf(THREE.InstancedMesh);
    expect(horizontalMembers[0].count).toBe(2);
    expect(verticalMembers).toHaveLength(1);
    expect(verticalMembers[0].count).toBe(2);
    expect(jambReveals).toHaveLength(1);
    expect(jambReveals[0].count).toBe(2);
    expect(bevelHorizontal).toHaveLength(1);
    expect(bevelHorizontal[0].count).toBe(4);
    expect(bevelVertical).toHaveLength(1);
    expect(bevelVertical[0].count).toBe(4);
    expect(frameCorners).toHaveLength(1);
    expect(frameCorners[0].count).toBe(8);
    expect(innerLips).toHaveLength(2);
    expect(innerLips.reduce((sum, im) => sum + im.count, 0)).toBe(8);
    expect(bevelHorizontal[0].geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(frameCorners[0].geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(frameCorners[0].geometry.attributes['position'].count / 3).toBe(92);
    expect(horizontalMembers[0].geometry.parameters.depth).toBeCloseTo(0.088, 5);

    // Top and bottom dual-channel tracks with metallic runner caps and sill drainage slots
    const trackBottom = group.getObjectByName('track-bottom') as THREE.Group;
    const trackTop = group.getObjectByName('track-top') as THREE.Group;
    expect(trackBottom).toBeInstanceOf(THREE.Group);
    expect(trackTop).toBeInstanceOf(THREE.Group);
    const bottomRibs = trackBottom.getObjectByName('track-bottom-rib') as THREE.InstancedMesh;
    const topRibs = trackTop.getObjectByName('track-top-rib') as THREE.InstancedMesh;
    const bottomRunners = trackBottom.getObjectByName('track-bottom-runner') as THREE.InstancedMesh;
    const topRunners = trackTop.getObjectByName('track-top-runner') as THREE.InstancedMesh;
    const drainSlots = trackBottom.getObjectByName('track-drain-slot') as THREE.InstancedMesh;
    expect(bottomRibs).toBeInstanceOf(THREE.InstancedMesh);
    expect(bottomRibs.count).toBe(3);
    expect(topRibs).toBeInstanceOf(THREE.InstancedMesh);
    expect(topRibs.count).toBe(3);
    expect(bottomRunners).toBeInstanceOf(THREE.InstancedMesh);
    expect(bottomRunners.count).toBe(2);
    expect(topRunners).toBeInstanceOf(THREE.InstancedMesh);
    expect(topRunners.count).toBe(2);
    expect(bottomRunners.material).toBe(state.handleMaterial);
    expect(drainSlots).toBeInstanceOf(THREE.InstancedMesh);
    expect(drainSlots.count).toBe(2);
    expect(drainSlots.material).toBe(state.sealMaterial);

    // Two distinct sliding sashes aligned on rear and front tracks with central overlap
    const sashBack = group.getObjectByName('sash-back') as THREE.Group;
    const sashFront = group.getObjectByName('sash-front') as THREE.Group;
    expect(sashBack).toBeInstanceOf(THREE.Group);
    expect(sashFront).toBeInstanceOf(THREE.Group);
    expect(sashBack.position.z).toBeLessThan(0);
    expect(sashFront.position.z).toBeGreaterThan(0);
    expect(sashBack.position.x).toBeLessThan(0);
    expect(sashFront.position.x).toBeGreaterThan(0);

    const backRail = sashBack.getObjectByName('sash-rail') as THREE.InstancedMesh<THREE.BoxGeometry>;
    const frontRail = sashFront.getObjectByName(
      'sash-rail',
    ) as THREE.InstancedMesh<THREE.BoxGeometry>;
    expect(backRail).toBeInstanceOf(THREE.InstancedMesh);
    expect(backRail.count).toBe(2);
    const sashHalfWidth = backRail.geometry.parameters.width / 2;
    const backRightEdge = sashBack.position.x + sashHalfWidth;
    const frontLeftEdge = sashFront.position.x - frontRail.geometry.parameters.width / 2;
    expect(backRightEdge - frontLeftEdge).toBeCloseTo(0.024, 5);

    // Sash corner joints, bevelled glazing beads and EPDM gaskets
    const frontCorners = sashFront.getObjectByName('sash-corner-joint') as THREE.InstancedMesh;
    expect(frontCorners).toBeInstanceOf(THREE.InstancedMesh);
    expect(frontCorners.count).toBe(8);
    const frontBeads = sashFront.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'sash-bevel-bead',
    );
    const frontGaskets = sashFront.children.filter(
      (c): c is THREE.InstancedMesh => c.name === 'glazing-gasket',
    );
    expect(frontBeads).toHaveLength(2);
    expect(frontBeads.reduce((sum, im) => sum + im.count, 0)).toBe(8);
    expect(frontBeads[0].geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(frontGaskets).toHaveLength(2);
    expect(frontGaskets.reduce((sum, im) => sum + im.count, 0)).toBe(4);
    expect(frontGaskets[0].material).toBe(state.sealMaterial);

    // Central meeting stile interlock, weatherseals and end caps attached to rear sash
    group.updateMatrixWorld(true);
    const meetingStile = sashBack.getObjectByName('meeting-stile') as THREE.Mesh<THREE.BoxGeometry>;
    expect(meetingStile).toBeInstanceOf(THREE.Mesh);
    const meetingWorldPos = new THREE.Vector3();
    meetingStile.getWorldPosition(meetingWorldPos);
    expect(meetingWorldPos.x).toBeCloseTo(0, 5);
    expect(meetingWorldPos.z).toBeCloseTo(-0.00025, 5);
    const meetingSeals = sashBack.getObjectByName('meeting-stile-seal') as THREE.InstancedMesh;
    const meetingCaps = sashBack.getObjectByName('meeting-stile-cap') as THREE.InstancedMesh;
    expect(meetingSeals).toBeInstanceOf(THREE.InstancedMesh);
    expect(meetingSeals.count).toBe(2);
    expect(meetingSeals.material).toBe(state.sealMaterial);
    expect(meetingCaps).toBeInstanceOf(THREE.InstancedMesh);
    expect(meetingCaps.count).toBe(2);
    expect(meetingCaps.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(meetingCaps.material).toBe(state.hardwareAccentMaterial);

    // Glass panes recessed inside each sash on separate Z tracks
    const backPane = sashBack.getObjectByName('glass-pane') as THREE.Mesh<THREE.BoxGeometry>;
    const frontPane = sashFront.getObjectByName('glass-pane') as THREE.Mesh<THREE.BoxGeometry>;
    expect(backPane.material).toBe(state.glassMaterial);
    expect(frontPane.material).toBe(state.glassMaterial);
    expect(backPane.geometry).toBe(frontPane.geometry);
    expect(backPane.position.z).toBe(0);
    expect(frontPane.position.z).toBe(0);

    // Detailed bevelled handles with mounting fasteners, cylindrical standoffs and accent inlays
    const backHandle = sashBack.getObjectByName('sash-handle') as THREE.Group;
    const frontHandle = sashFront.getObjectByName('sash-handle') as THREE.Group;
    expect(backHandle).toBeInstanceOf(THREE.Group);
    expect(frontHandle).toBeInstanceOf(THREE.Group);
    expect(backHandle.position.x).toBeLessThan(0);
    expect(frontHandle.position.x).toBeGreaterThan(0);
    const frontPlate = frontHandle.getObjectByName('handle-plate') as THREE.Mesh;
    const frontGrip = frontHandle.getObjectByName('handle-grip') as THREE.Mesh;
    const frontInlay = frontHandle.getObjectByName('handle-inlay') as THREE.Mesh;
    const frontStandoffs = frontHandle.getObjectByName('handle-standoff') as THREE.InstancedMesh;
    const frontFasteners = frontHandle.getObjectByName('handle-fastener') as THREE.InstancedMesh;
    expect(frontPlate.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(frontGrip.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(frontGrip.material).toBe(state.handleMaterial);
    expect(frontInlay.material).toBe(state.hardwareAccentMaterial);
    expect(frontStandoffs).toBeInstanceOf(THREE.InstancedMesh);
    expect(frontStandoffs.count).toBe(2);
    expect(frontStandoffs.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect(frontFasteners).toBeInstanceOf(THREE.InstancedMesh);
    expect(frontFasteners.count).toBe(2);
    expect(frontFasteners.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect(frontFasteners.material).toBe(state.hardwareAccentMaterial);
    expect(state.handleMaterial!.metalness).toBeGreaterThanOrEqual(0.9);
    expect(state.handleMaterial!.roughness).toBeLessThanOrEqual(0.2);

    // Central sash lock mechanism on front meeting stile + keeper strike on back sash
    const sashLock = sashFront.getObjectByName('sash-lock') as THREE.Group;
    const lockKeeper = sashBack.getObjectByName('lock-keeper') as THREE.Mesh;
    expect(sashLock).toBeInstanceOf(THREE.Group);
    expect(sashLock.position.x).toBeLessThan(0);
    expect(lockKeeper).toBeInstanceOf(THREE.Mesh);
    expect(lockKeeper.position.x).toBeGreaterThan(0);
    expect(lockKeeper.material).toBe(state.hardwareAccentMaterial);

    const lockPlate = sashLock.getObjectByName('lock-plate') as THREE.Mesh;
    const lockCylinder = sashLock.getObjectByName('lock-cylinder') as THREE.Mesh;
    const lockLever = sashLock.getObjectByName('lock-lever') as THREE.Mesh;
    const lockFasteners = sashLock.getObjectByName('lock-fastener') as THREE.InstancedMesh;
    expect(lockPlate.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(lockPlate.material).toBe(state.handleMaterial);
    expect(lockCylinder.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect(lockCylinder.material).toBe(state.hardwareAccentMaterial);
    expect(lockLever.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);
    expect(lockLever.material).toBe(state.handleMaterial);
    expect(lockLever.rotation.z).not.toBe(0);
    expect(lockFasteners).toBeInstanceOf(THREE.InstancedMesh);
    expect(lockFasteners.count).toBe(2);
  });

  it.each([
    { width: 300, height: 300 },
    { width: 1200, height: 1000 },
    { width: 4000, height: 3000 },
    { width: 4000, height: 300 },
    { width: 300, height: 3000 },
  ])(
    'positions frame inner lips visibly without corner or frame overlap and preserves track, sash and meeting-stile geometry at $width x $height mm',
    async ({ width, height }) => {
      const fixture = await setupComponent({ width, height });
      const state = getSceneState(fixture);
      const group = state.windowGroup!;
      group.updateWorldMatrix(true, true);

      const widthM = width / 1000;
      const heightM = height / 1000;
      const innerWidth = widthM - 0.06 * 2;
      const innerHeight = heightM - 0.06 * 2;
      const innerHalfW = innerWidth / 2;
      const innerHalfH = innerHeight / 2;
      const expectedSashHeight = innerHeight - 0.005 * 2;
      const eps = 1e-5;

      const intersectsVolume = (a: THREE.Box3, b: THREE.Box3): boolean =>
        Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > eps &&
        Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) > eps &&
        Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > eps;

      const frameHorizontals = group.children
        .filter((c) => c.name === 'frame-horizontal')
        .flatMap(expandWorldBoxes);
      const frameVerticals = group.children
        .filter((c) => c.name === 'frame-vertical')
        .flatMap(expandWorldBoxes);
      const innerLips = group.children.filter((c) => c.name === 'frame-inner-lip');
      const lipBoxes = innerLips.flatMap(expandWorldBoxes);
      expect(lipBoxes).toHaveLength(8);

      const horizontalLips = lipBoxes.filter((b) => b.max.y - b.min.y < 0.01);
      const verticalLips = lipBoxes.filter((b) => b.max.x - b.min.x < 0.01);
      expect(horizontalLips).toHaveLength(4);
      expect(verticalLips).toHaveLength(4);

      for (const lipBox of lipBoxes) {
        // Every inner lip lies inside the frame opening rather than buried inside outer frame members.
        expect(lipBox.min.x).toBeGreaterThanOrEqual(-innerHalfW - eps);
        expect(lipBox.max.x).toBeLessThanOrEqual(innerHalfW + eps);
        expect(lipBox.min.y).toBeGreaterThanOrEqual(-innerHalfH - eps);
        expect(lipBox.max.y).toBeLessThanOrEqual(innerHalfH + eps);
        for (const frameBox of [...frameHorizontals, ...frameVerticals]) {
          expect(intersectsVolume(lipBox, frameBox)).toBe(false);
        }
      }

      for (const hLip of horizontalLips) {
        expect(hLip.max.x - hLip.min.x).toBeCloseTo(innerWidth - 0.005 * 2, 5);
        expect(
          Math.abs(hLip.max.y - innerHalfH) < eps || Math.abs(hLip.min.y + innerHalfH) < eps,
        ).toBe(true);
      }

      // No two inner lips overlap at the corners or share coplanar corner faces.
      for (let i = 0; i < lipBoxes.length; i += 1) {
        for (let j = i + 1; j < lipBoxes.length; j += 1) {
          expect(intersectsVolume(lipBoxes[i], lipBoxes[j])).toBe(false);
        }
      }

      // Sill drainage slots remain clear of the front bottom inner lip.
      const drainBoxes = group
        .getObjectByName('track-bottom')!
        .children.filter((c) => c.name === 'track-drain-slot')
        .flatMap(expandWorldBoxes);
      const frontBottomLip = horizontalLips.find((b) => b.min.z > 0 && b.min.y < 0)!;
      for (const drainBox of drainBoxes) {
        expect(drainBox.max.z).toBeLessThan(frontBottomLip.min.z - 1e-4);
      }

      // Track runners sit flush on track bases along the front/back sash track lines.
      for (const trackName of ['track-bottom', 'track-top'] as const) {
        const track = group.getObjectByName(trackName) as THREE.Group;
        const baseBox = new THREE.Box3().setFromObject(track.getObjectByName(`${trackName}-base`)!);
        const runnerBoxes = track.children
          .filter((c) => c.name === `${trackName}-runner`)
          .flatMap(expandWorldBoxes);
        expect(runnerBoxes).toHaveLength(2);
        expect(runnerBoxes.map((b) => (b.min.z + b.max.z) / 2).sort()).toEqual([
          expect.closeTo(-0.0145, 5),
          expect.closeTo(0.0145, 5),
        ]);
        for (const runnerBox of runnerBoxes) {
          if (trackName === 'track-bottom') {
            expect(runnerBox.min.y).toBeCloseTo(baseBox.max.y, 5);
            expect(runnerBox.max.y).toBeCloseTo(baseBox.max.y + 0.0015, 5);
          } else {
            expect(runnerBox.max.y).toBeCloseTo(baseBox.min.y, 5);
            expect(runnerBox.min.y).toBeCloseTo(baseBox.min.y - 0.0015, 5);
          }
        }
      }

      // Sash rails stay seated inside the track channels with preserved 24 mm overlap.
      const sashBack = group.getObjectByName('sash-back') as THREE.Group;
      const sashFront = group.getObjectByName('sash-front') as THREE.Group;
      const backBox = new THREE.Box3().setFromObject(sashBack);
      const frontBox = new THREE.Box3().setFromObject(sashFront);
      expect(sashBack.position.z).toBeCloseTo(-0.0145, 5);
      expect(sashFront.position.z).toBeCloseTo(0.0145, 5);
      expect(backBox.max.x - frontBox.min.x).toBeCloseTo(0.024, 5);
      for (const railBox of [
        ...sashBack.children.filter((c) => c.name === 'sash-rail').flatMap(expandWorldBoxes),
        ...sashFront.children.filter((c) => c.name === 'sash-rail').flatMap(expandWorldBoxes),
      ]) {
        expect(railBox.min.y).toBeGreaterThanOrEqual(-expectedSashHeight / 2 - eps);
        expect(railBox.max.y).toBeLessThanOrEqual(expectedSashHeight / 2 + eps);
      }

      // Meeting stile and caps stay centered on the interlock channel and clear track ribs + front sash.
      const expectedInterlockHeight = expectedSashHeight - (0.009 + 0.001) * 2;
      const meetingStileBox = new THREE.Box3().setFromObject(sashBack.getObjectByName('meeting-stile')!);
      expect((meetingStileBox.min.x + meetingStileBox.max.x) / 2).toBeCloseTo(0, 5);
      expect((meetingStileBox.min.z + meetingStileBox.max.z) / 2).toBeCloseTo(-0.00025, 5);
      expect(meetingStileBox.max.z).toBeLessThan(0.0035);
      expect(meetingStileBox.max.y - meetingStileBox.min.y).toBeCloseTo(expectedInterlockHeight, 5);

      const capBoxes = sashBack.children
        .filter((c) => c.name === 'meeting-stile-cap')
        .flatMap(expandWorldBoxes)
        .sort((a, b) => a.min.y - b.min.y);
      expect(capBoxes).toHaveLength(2);
      expect(capBoxes[0].min.y).toBeCloseTo(-expectedInterlockHeight / 2, 5);
      expect(capBoxes[1].max.y).toBeCloseTo(expectedInterlockHeight / 2, 5);
    },
  );

  it('keeps pull handles and lock hardware proportional across minimum and large window heights', async () => {
    const fixture = await setupComponent({ width: 300, height: 300 });
    const state = getSceneState(fixture);

    const getHardwareMetrics = () => {
      const sashFront = state.windowGroup!.getObjectByName('sash-front') as THREE.Group;
      const sashRail = sashFront.getObjectByName('sash-rail') as THREE.Mesh<THREE.BoxGeometry>;
      const pane = sashFront.getObjectByName('glass-pane') as THREE.Mesh<THREE.BoxGeometry>;
      const handlePlate = sashFront
        .getObjectByName('sash-handle')!
        .getObjectByName('handle-plate') as THREE.Mesh;
      const lockPlate = sashFront
        .getObjectByName('sash-lock')!
        .getObjectByName('lock-plate') as THREE.Mesh;

      if (!handlePlate.geometry.boundingBox) {
        handlePlate.geometry.computeBoundingBox();
      }
      if (!lockPlate.geometry.boundingBox) {
        lockPlate.geometry.computeBoundingBox();
      }
      const handleBounds = handlePlate.geometry.boundingBox!;
      const lockBounds = lockPlate.geometry.boundingBox!;

      return {
        sashInnerHeight: pane.geometry.parameters.height,
        handleHeight: handleBounds.max.y - handleBounds.min.y,
        lockHeight: lockBounds.max.y - lockBounds.min.y,
        sashWidth: sashRail.geometry.parameters.width,
      };
    };

    const minMetrics = getHardwareMetrics();
    expect(minMetrics.handleHeight).toBeCloseTo(0.055, 3);
    expect(minMetrics.lockHeight).toBeCloseTo(0.036, 3);
    expect(minMetrics.handleHeight).toBeLessThan(minMetrics.sashInnerHeight);
    expect(minMetrics.lockHeight).toBeLessThan(minMetrics.sashInnerHeight);

    fixture.componentRef.setInput('width', 2400);
    fixture.componentRef.setInput('height', 1600);
    fixture.detectChanges();
    await fixture.whenStable();

    const largeMetrics = getHardwareMetrics();
    expect(largeMetrics.handleHeight).toBeGreaterThan(minMetrics.handleHeight);
    expect(largeMetrics.lockHeight).toBeGreaterThan(minMetrics.lockHeight);
    expect(largeMetrics.handleHeight).toBeCloseTo(0.15, 3);
    expect(largeMetrics.lockHeight).toBeCloseTo(0.068, 3);
    expect(largeMetrics.handleHeight).toBeLessThan(largeMetrics.sashInnerHeight);
  });

  it('positions camera at an angled perspective and configures OrbitControls with damping and safe bounds', async () => {
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    expect(state.camera!.position.x).toBeGreaterThan(0);
    expect(state.camera!.position.y).toBeGreaterThan(0);
    expect(state.camera!.position.z).toBeGreaterThan(0);

    expect(state.controls).not.toBeNull();
    expect(state.controls!.target.toArray()).toEqual([0, 0, 0]);
    expect(state.controls!.enableRotate).toBe(true);
    expect(state.controls!.enableZoom).toBe(true);
    expect(state.controls!.enablePan).toBe(true);
    expect(state.controls!.enableDamping).toBe(true);
    expect(state.controls!.dampingFactor).toBeGreaterThan(0);
    expect(state.controls!.minDistance).toBeGreaterThan(0);
    expect(state.controls!.maxDistance).toBeGreaterThan(state.controls!.minDistance);
    expect(state.controls!.minPolarAngle).toBeGreaterThan(0);
    expect(state.controls!.maxPolarAngle).toBeLessThan(Math.PI);
  });

  it('applies non-default initial inputs on Three.js initialization without duplicate creation or rendering', async () => {
    const fixture = await setupComponent({
      width: 2400,
      height: 1500,
      frameColor: 'Golden Oak',
      glassType: 'Tinted Solar Glass',
    });
    const state = getSceneState(fixture);

    expectPositiveMeshGeometries(state.windowGroup!);
    const horizontal = state.windowGroup!.children.find(
      (c) => c.name === 'frame-horizontal',
    ) as THREE.Mesh<THREE.BoxGeometry>;
    const vertical = state.windowGroup!.children.find(
      (c) => c.name === 'frame-vertical',
    ) as THREE.Mesh<THREE.BoxGeometry>;

    expect(horizontal.geometry.parameters.width).toBeCloseTo(2.4, 5);
    expect(vertical.geometry.parameters.height).toBeCloseTo(1.5 - 0.12, 5);
    expect(state.frameMaterial!.color.getHex()).toBe(0xa9743f);
    expect(state.glassMaterial!.color.getHex()).toBe(0x3b5859);
    expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    expect(state.materialDisposables.size).toBe(EXPECTED_PERSISTENT_MATERIAL_COUNT);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    expect(MockResizeObserver.instances).toHaveLength(1);
  });

  it('updates controls in animation loop without creating duplicate loops and stops once damping settles', async () => {
    const raf = mockAnimationFrames();

    const fixture = await setupComponent();
    const state = getSceneState(fixture);
    const controls = state.controls!;
    const updateSpy = vi.spyOn(controls, 'update');

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    raf.callbacks.clear();

    // Simulate pointer drag / orbit interaction while damping is enabled (`rotateLeft` calls `update()`).
    controls.rotateLeft(0.35);

    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.rafSpy).toHaveBeenCalledTimes(1);
    expect(state.animationFrameId).not.toBeNull();

    // Additional change events while a frame is already queued do not schedule duplicate loops.
    controls.rotateUp(0.1);
    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.rafSpy).toHaveBeenCalledTimes(1);

    // First animation frame renders once; subsequent frames continue damping until settled.
    expect(raf.flushNext()).toBe(true);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    updateSpy.mockClear();
    const remainingFrames = raf.flushAll();

    expect(updateSpy).toHaveBeenCalled();
    expect(remainingFrames).toBeGreaterThan(1);
    expect(remainingFrames).toBeLessThan(200);
    expect(state.animationFrameId).toBeNull();
  });

  it('updates camera projection and controls on container resize without rendering synchronously', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent(undefined, { width: 600, height: 320 });
    const state = getSceneState(fixture);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;

    const projectionSpy = vi.spyOn(state.camera!, 'updateProjectionMatrix');
    const controlsUpdateSpy = vi.spyOn(state.controls!, 'update');
    fake.renderSpy.mockClear();
    fake.setSizeSpy.mockClear();
    raf.rafSpy.mockClear();

    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 400 });
    MockResizeObserver.instances[0].trigger();

    expect(fake.setSizeSpy).toHaveBeenCalledWith(400, 400, false);
    expect(state.camera!.aspect).toBeCloseTo(1, 5);
    expect(projectionSpy).toHaveBeenCalledTimes(1);
    expect(controlsUpdateSpy).toHaveBeenCalledTimes(1);
    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.rafSpy).toHaveBeenCalledTimes(1);

    // A second resize before the frame runs coalesces into the same scheduled render.
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 500 });
    MockResizeObserver.instances[0].trigger();
    expect(raf.rafSpy).toHaveBeenCalledTimes(1);
    expect(fake.renderSpy).not.toHaveBeenCalled();

    raf.flushNext();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    // Identical container dimensions and DPR skip redundant setSize/render work.
    fake.setSizeSpy.mockClear();
    raf.rafSpy.mockClear();
    MockResizeObserver.instances[0].trigger();
    expect(fake.setSizeSpy).not.toHaveBeenCalled();
    expect(raf.rafSpy).not.toHaveBeenCalled();
  });

  it('preserves custom user zoom on ordinary container resize while framing unzoomed small/mobile containers without clipping', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 4000, height: 300 }, { width: 600, height: 320 });
    const state = getSceneState(fixture);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;

    // Unzoomed mobile resize pulls camera back to fit extreme wide window inside narrow container.
    const desktopDistance = state.camera!.position.length();
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 280 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    const mobileDistance = state.camera!.position.length();
    expect(mobileDistance).toBeGreaterThan(desktopDistance);

    // User zooms in (`dollyIn(0.6)` shrinks camera radius), then resizes container: custom zoom distance is preserved.
    state.controls!.dollyIn(0.6);
    state.controls!.update();
    const zoomedDistance = state.camera!.position.length();
    expect(zoomedDistance).toBeLessThan(mobileDistance);

    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 500 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    expect(state.camera!.position.length()).toBeCloseTo(zoomedDistance, 4);

    // Deliberate reset restores auto-fitted framing.
    state.resetCameraFraming();
    raf.flushAll();
    expect(state.camera!.position.length()).not.toBeCloseTo(zoomedDistance, 2);
  });

  it('tracks custom user zoom explicitly across resizes whose fit distance matches the zoomed distance without snapping on return', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 1200, height: 1000 }, { width: 400, height: 400 });
    const state = getSceneState(fixture);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;

    const fit400 = state.camera!.position.length();
    expect(state.hasCustomZoom).toBe(false);

    // Resize unzoomed to 600x320 to obtain its baseline fit distance.
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    const fit600 = state.camera!.position.length();
    expect(fit600).not.toBeCloseTo(fit400, 2);
    expect(state.hasCustomZoom).toBe(false);

    // Pure camera rotation must not mark the view as custom-zoomed.
    state.controls!.rotateLeft(0.35);
    state.controls!.update();
    raf.flushAll();
    expect(state.hasCustomZoom).toBe(false);
    expect(state.camera!.position.length()).toBeCloseTo(fit600, 4);

    // User zooms deliberately to match the 400x400 viewport's fit distance.
    state.controls!.dollyIn(fit400 / fit600);
    state.controls!.update();
    raf.flushAll();

    const zoomedDistance = state.camera!.position.length();
    const originalZoomRatio = zoomedDistance / fit600;
    expect(zoomedDistance).toBeCloseTo(fit400, 4);
    expect(state.hasCustomZoom).toBe(true);

    // Resize to 400x400 (whose fit distance equals zoomedDistance), then back to 600x320.
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 400 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    expect(state.hasCustomZoom).toBe(true);
    expect(state.camera!.position.length()).toBeCloseTo(zoomedDistance, 4);

    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    expect(state.hasCustomZoom).toBe(true);
    expect(state.camera!.position.length()).toBeCloseTo(zoomedDistance, 4);
    expect(state.camera!.position.length() / fit600).toBeCloseTo(originalZoomRatio, 4);
    expect(state.camera!.position.length()).not.toBeCloseTo(fit600, 2);

    // Deliberate reset clears custom zoom and restores 600x320 auto-fit framing.
    state.resetCameraFraming();
    raf.flushAll();
    expect(state.hasCustomZoom).toBe(false);
    expect(state.camera!.position.length()).toBeCloseTo(fit600, 4);
  });

  it('pauses pending rendering and damping when tab or viewport is hidden and resumes when visible again', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    raf.cancelRafSpy.mockClear();

    // Hide browser tab while OrbitControls damping is active.
    state.controls!.rotateLeft(0.3);
    const pendingId = state.animationFrameId;
    expect(pendingId).not.toBeNull();
    expect(fake.renderSpy).not.toHaveBeenCalled();

    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(raf.cancelRafSpy).toHaveBeenCalledWith(pendingId);
    expect(state.animationFrameId).toBeNull();

    // Signal changes while tab is hidden defer rendering without queuing rAF frames.
    raf.rafSpy.mockClear();
    fixture.componentRef.setInput('frameColor', 'White');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(0);
    expect(fake.renderSpy).not.toHaveBeenCalled();

    // Restore tab visibility: deferred render and remaining damping resume.
    hiddenSpy.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalled();

    // Off-screen via IntersectionObserver also defers renders until re-entering viewport.
    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    MockIntersectionObserver.instances[0].trigger(false);
    fixture.componentRef.setInput('glassType', 'Triple Glazing');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(0);
    expect(fake.renderSpy).not.toHaveBeenCalled();

    MockIntersectionObserver.instances[0].trigger(true);
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
  });

  it('requires both visible tab and intersecting viewport before resuming deferred renders', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();

    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    MockIntersectionObserver.instances[0].trigger(false);

    fixture.componentRef.setInput('frameColor', 'Jet Black');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(0);
    expect(fake.renderSpy).not.toHaveBeenCalled();

    // Tab becomes visible while container is still off-screen: keep rendering paused.
    hiddenSpy.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(0);
    expect(fake.renderSpy).not.toHaveBeenCalled();

    // Container enters viewport while tab is already visible: resume deferred render once.
    MockIntersectionObserver.instances[0].trigger(true);
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
  });

  it('applies initial camera framing when a zero-sized container first gains non-zero dimensions', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent(undefined, { width: 0, height: 0 });
    const state = getSceneState(fixture);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;

    expect(fake.renderSpy).not.toHaveBeenCalled();

    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 360 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 240 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    expect(state.camera!.position.x).toBeGreaterThan(0);
    expect(state.camera!.position.y).toBeGreaterThan(0);
    expect(state.camera!.position.z).toBeGreaterThan(0);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps initial framing pending across dimension changes at 0x0 and saves valid baseline on first non-zero resize', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent(undefined, { width: 0, height: 0 });
    const state = getSceneState(fixture);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;
    const saveStateSpy = vi.spyOn(state.controls!, 'saveState');

    expect(state.hasInitialFraming).toBe(false);
    expect(saveStateSpy).not.toHaveBeenCalled();

    // Dimension updates while still 0x0 must not mark initial framing complete or save invalid state.
    fixture.componentRef.setInput('width', 2400);
    fixture.componentRef.setInput('height', 1500);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    expect(state.hasInitialFraming).toBe(false);
    expect(saveStateSpy).not.toHaveBeenCalled();
    expect(fake.renderSpy).not.toHaveBeenCalled();

    // First valid ResizeObserver layout performs full initial framing and saves OrbitControls baseline.
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });
    MockResizeObserver.instances[0].trigger();
    raf.flushAll();

    expect(state.hasInitialFraming).toBe(true);
    expect(saveStateSpy).toHaveBeenCalledTimes(1);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    expect(state.camera!.position.x).toBeGreaterThan(0);
    expect(state.camera!.position.y).toBeGreaterThan(0);
    expect(state.camera!.position.z).toBeGreaterThan(0);
    expect(state.controls!.position0.distanceTo(state.camera!.position)).toBeLessThan(1e-4);
  });

  it('coalesces multiple requestRender() calls before a frame into one render and renders separate frames independently', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();

    state.requestRender();
    state.requestRender();
    state.requestRender();

    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.rafSpy).toHaveBeenCalledTimes(1);
    expect(state.animationFrameId).not.toBeNull();

    expect(raf.flushNext()).toBe(true);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    expect(state.animationFrameId).toBeNull();

    // A later frame schedules and renders independently.
    state.requestRender();
    expect(raf.rafSpy).toHaveBeenCalledTimes(2);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    expect(raf.flushNext()).toBe(true);
    expect(fake.renderSpy).toHaveBeenCalledTimes(2);
    expect(state.animationFrameId).toBeNull();
  });

  it('cancels a pending requestRender() on destroy and ignores any late callback execution', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    raf.cancelRafSpy.mockClear();

    state.requestRender();
    const pendingId = state.animationFrameId;
    const pendingCallback = raf.callbacks.get(pendingId!)!;

    expect(pendingId).not.toBeNull();
    expect(pendingCallback).toBeTypeOf('function');

    fixture.destroy();

    expect(raf.cancelRafSpy).toHaveBeenCalledWith(pendingId);
    expect(state.animationFrameId).toBeNull();

    pendingCallback(performance.now());
    state.requestRender();
    expect(fake.renderSpy).not.toHaveBeenCalled();
  });

  it('coalesces multiple signal updates within one cycle and avoids rendering unchanged effective values', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();

    fixture.componentRef.setInput('width', 2000);
    fixture.componentRef.setInput('height', 1400);
    fixture.componentRef.setInput('frameColor', 'White');
    fixture.componentRef.setInput('glassType', 'Triple Glazing');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
    expect(state.frameMaterial!.color.getHex()).toBe(0xeef1f5);
    expect(state.glassMaterial!.color.getHex()).toBe(0x8cb8cc);

    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    // Clamped-identical dimensions and fallback-identical presets do not schedule redundant renders.
    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();

    fixture.componentRef.setInput('width', 150);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    fixture.componentRef.setInput('width', 100);
    fixture.componentRef.setInput('frameColor', 'Unknown Frame');
    fixture.componentRef.setInput('glassType', 'Unknown Glass');
    fixture.detectChanges();
    await fixture.whenStable();
    // Width 100 clamps to 300 mm (unchanged from 150 -> 300 mm), while Unknown presets fall back to defaults (changed from White/Triple).
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    // Repeating an unknown fallback preset that resolves to the already-applied preset triggers no render.
    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    fixture.componentRef.setInput('frameColor', 'Another Unknown Frame');
    fixture.componentRef.setInput('glassType', 'Another Unknown Glass');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(0);
    raf.flushAll();
    expect(fake.renderSpy).not.toHaveBeenCalled();
  });

  it('rebuilds affected sliding assembly geometries, reuses cached buckets, disposes replaced geometries once and keeps materials and controls functional on dimension changes', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    const initialControlsRef = state.controls;
    const initialDistance = state.camera!.position.length();
    const oldGeometries = [...state.geometryDisposables];
    const oldInstancedMeshes = [...state.instancedMeshDisposables];
    const oldGeometrySpies = oldGeometries.map((g) => vi.spyOn(g, 'dispose'));
    const oldInstancedSpies = oldInstancedMeshes.map((im) => vi.spyOn(im, 'dispose'));
    const materialSpies = [...state.materialDisposables].map((m) => vi.spyOn(m, 'dispose'));

    expect(oldGeometries).toHaveLength(EXPECTED_SHARED_GEOMETRY_COUNT);
    expect(oldInstancedMeshes).toHaveLength(EXPECTED_INSTANCED_MESH_COUNT);

    fake.renderSpy.mockClear();
    raf.rafSpy.mockClear();
    fixture.componentRef.setInput('width', 2400);
    fixture.componentRef.setInput('height', 1600);
    fixture.detectChanges();
    await fixture.whenStable();

    const disposedCount = oldGeometrySpies.filter((spy) => spy.mock.calls.length === 1).length;
    const reusedCount = oldGeometrySpies.filter((spy) => spy.mock.calls.length === 0).length;
    expect(disposedCount).toBe(19);
    expect(reusedCount).toBe(13);
    for (const spy of oldGeometrySpies) {
      expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
    }
    for (const spy of oldInstancedSpies) {
      expect(spy).toHaveBeenCalledTimes(1);
    }
    for (const spy of materialSpies) {
      expect(spy).not.toHaveBeenCalled();
    }

    expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    for (let i = 0; i < oldGeometries.length; i += 1) {
      const wasDisposed = oldGeometrySpies[i].mock.calls.length === 1;
      expect(state.geometryDisposables.has(oldGeometries[i])).toBe(!wasDisposed);
    }

    expectPositiveMeshGeometries(state.windowGroup!);
    const horizontal = state.windowGroup!.children.find(
      (c) => c.name === 'frame-horizontal',
    ) as THREE.Mesh<THREE.BoxGeometry>;
    const vertical = state.windowGroup!.children.find(
      (c) => c.name === 'frame-vertical',
    ) as THREE.Mesh<THREE.BoxGeometry>;
    const trackBase = state.windowGroup!.getObjectByName(
      'track-bottom-base',
    ) as THREE.Mesh<THREE.BoxGeometry>;
    const sashFront = state.windowGroup!.getObjectByName('sash-front') as THREE.Group;
    const pane = sashFront.getObjectByName('glass-pane') as THREE.Mesh<THREE.BoxGeometry>;
    const meetingStile = state.windowGroup!.getObjectByName(
      'meeting-stile',
    ) as THREE.Mesh<THREE.BoxGeometry>;

    const expectedInnerWidth = 2.4 - 0.12;
    const expectedInnerHeight = 1.6 - 0.12;
    const expectedTrackSpan = expectedInnerWidth - 0.008 * 2;
    const expectedSashWidth = (expectedTrackSpan + 0.024) / 2;
    const expectedSashHeight = expectedInnerHeight - 0.005 * 2;

    expect(horizontal.geometry.parameters.width).toBeCloseTo(2.4, 5);
    expect(vertical.geometry.parameters.height).toBeCloseTo(expectedInnerHeight, 5);
    expect(trackBase.geometry.parameters.width).toBeCloseTo(expectedTrackSpan, 5);
    expect(meetingStile.geometry.parameters.height).toBeCloseTo(expectedSashHeight - 0.02, 5);
    expect(pane.geometry.parameters.width).toBeCloseTo(expectedSashWidth - 0.026 * 2, 5);
    expect(pane.geometry.parameters.height).toBeCloseTo(expectedSashHeight - 0.026 * 2, 5);
    expect(state.camera!.position.length()).toBeGreaterThan(initialDistance);
    expect(state.controls).toBe(initialControlsRef);
    expect(state.controls!.enabled).toBe(true);
    expect(fake.renderSpy).not.toHaveBeenCalled();
    expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);

    raf.flushAll();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    // Controls continue orbiting cleanly after geometry rebuild.
    const beforeAngle = state.controls!.getAzimuthalAngle();
    state.controls!.rotateLeft(0.25);
    state.controls!.update();
    expect(state.controls!.getAzimuthalAngle()).not.toBeCloseTo(beforeAngle, 5);
  });

  it('populates all six bounded geometry cache slots with 32 unique geometries on initial build', async () => {
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    expect(Object.keys(state.staticGeometries!)).toHaveLength(7);
    expect(Object.keys(state.widthGeometryCache!).filter((k) => k !== 'widthM')).toHaveLength(9);
    expect(Object.keys(state.heightGeometryCache!).filter((k) => k !== 'heightM')).toHaveLength(9);
    expect(Object.keys(state.handleGeometryCache!).filter((k) => k !== 'height')).toHaveLength(3);
    expect(Object.keys(state.lockGeometryCache!).filter((k) => k !== 'height')).toHaveLength(3);
    expect(
      Object.keys(state.paneGeometryCache!).filter((k) => k !== 'widthM' && k !== 'heightM'),
    ).toHaveLength(1);
  });

  it.each([
    {
      label: 'width-only change',
      nextWidth: 2400,
      nextHeight: 1000,
      expectedReplaced: 10,
      expectedReused: 22,
    },
    {
      label: 'height-only change above hardware clamp (> 623 mm)',
      nextWidth: 1200,
      nextHeight: 1800,
      expectedReplaced: 10,
      expectedReused: 22,
    },
    {
      label: 'height change in 492-623 mm range (handle varies, lock clamped)',
      nextWidth: 1200,
      nextHeight: 550,
      expectedReplaced: 13,
      expectedReused: 19,
    },
    {
      label: 'height change below 492 mm (handle and lock both vary from 1000 mm)',
      nextWidth: 1200,
      nextHeight: 400,
      expectedReplaced: 16,
      expectedReused: 16,
    },
    {
      label: 'simultaneous width and height change above hardware clamps',
      nextWidth: 2400,
      nextHeight: 1600,
      expectedReplaced: 19,
      expectedReused: 13,
    },
  ])(
    'reuses unaffected geometry buckets for $label ($expectedReplaced replaced, $expectedReused reused)',
    async ({ nextWidth, nextHeight, expectedReplaced, expectedReused }) => {
      const raf = mockAnimationFrames();
      const fixture = await setupComponent({ width: 1200, height: 1000 });
      const state = getSceneState(fixture);

      const initialSet = new Set(state.geometryDisposables);
      const initialList = [...initialSet];
      const disposeSpies = initialList.map((g) => vi.spyOn(g, 'dispose'));

      const staticCornerBefore = state.staticGeometries!['frameCornerJoint'];
      const widthRailBefore = state.widthGeometryCache!['sashRail'];
      const heightStileBefore = state.heightGeometryCache!['sashStile'];
      const handlePlateBefore = state.handleGeometryCache!['plate'];
      const lockPlateBefore = state.lockGeometryCache!['plate'];

      fixture.componentRef.setInput('width', nextWidth);
      fixture.componentRef.setInput('height', nextHeight);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const disposedIndices = disposeSpies
        .map((spy, idx) => (spy.mock.calls.length > 0 ? idx : -1))
        .filter((idx) => idx !== -1);
      const reusedGeometries = initialList.filter((_, idx) => disposeSpies[idx].mock.calls.length === 0);

      expect(disposedIndices).toHaveLength(expectedReplaced);
      expect(reusedGeometries).toHaveLength(expectedReused);
      for (const idx of disposedIndices) {
        expect(disposeSpies[idx]).toHaveBeenCalledTimes(1);
        expect(state.geometryDisposables.has(initialList[idx])).toBe(false);
      }
      for (const reused of reusedGeometries) {
        expect(state.geometryDisposables.has(reused)).toBe(true);
      }

      expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
      expect(state.staticGeometries!['frameCornerJoint']).toBe(staticCornerBefore);

      if (nextWidth === 1200) {
        expect(state.widthGeometryCache!['sashRail']).toBe(widthRailBefore);
      } else {
        expect(state.widthGeometryCache!['sashRail']).not.toBe(widthRailBefore);
      }

      if (nextHeight === 1000) {
        expect(state.heightGeometryCache!['sashStile']).toBe(heightStileBefore);
      } else {
        expect(state.heightGeometryCache!['sashStile']).not.toBe(heightStileBefore);
      }

      if (nextHeight >= 624) {
        expect(state.handleGeometryCache!['plate']).toBe(handlePlateBefore);
      } else {
        expect(state.handleGeometryCache!['plate']).not.toBe(handlePlateBefore);
      }

      if (nextHeight >= 492) {
        expect(state.lockGeometryCache!['plate']).toBe(lockPlateBefore);
      } else {
        expect(state.lockGeometryCache!['plate']).not.toBe(lockPlateBefore);
      }
    },
  );

  it.each([
    {
      label: '300 mm -> 340 mm (both handle and lock stay at lower clamp)',
      startHeight: 300,
      nextHeight: 340,
      expectHandleRebuild: false,
      expectLockRebuild: false,
    },
    {
      label: '343 mm -> 344 mm (handle leaves lower clamp, lock stays clamped)',
      startHeight: 343,
      nextHeight: 344,
      expectHandleRebuild: true,
      expectLockRebuild: false,
    },
    {
      label: '345 mm -> 346 mm (both handle varies and lock leaves lower clamp)',
      startHeight: 345,
      nextHeight: 346,
      expectHandleRebuild: true,
      expectLockRebuild: true,
    },
    {
      label: '491 mm -> 492 mm (handle varies, lock reaches upper clamp)',
      startHeight: 491,
      nextHeight: 492,
      expectHandleRebuild: true,
      expectLockRebuild: true,
    },
    {
      label: '623 mm -> 624 mm (handle reaches upper clamp, lock stays clamped)',
      startHeight: 623,
      nextHeight: 624,
      expectHandleRebuild: true,
      expectLockRebuild: false,
    },
    {
      label: '624 mm -> 700 mm (both handle and lock stay at upper clamp)',
      startHeight: 624,
      nextHeight: 700,
      expectHandleRebuild: false,
      expectLockRebuild: false,
    },
  ])(
    'enforces exact hardware clamp boundary at $label',
    async ({ startHeight, nextHeight, expectHandleRebuild, expectLockRebuild }) => {
      const raf = mockAnimationFrames();
      const fixture = await setupComponent({ width: 1200, height: startHeight });
      const state = getSceneState(fixture);

      const handlePlateBefore = state.handleGeometryCache!['plate'];
      const lockPlateBefore = state.lockGeometryCache!['plate'];

      fixture.componentRef.setInput('height', nextHeight);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      if (expectHandleRebuild) {
        expect(state.handleGeometryCache!['plate']).not.toBe(handlePlateBefore);
      } else {
        expect(state.handleGeometryCache!['plate']).toBe(handlePlateBefore);
      }

      if (expectLockRebuild) {
        expect(state.lockGeometryCache!['plate']).not.toBe(lockPlateBefore);
      } else {
        expect(state.lockGeometryCache!['plate']).toBe(lockPlateBefore);
      }

      expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    },
  );

  it('keeps live geometry count bounded at 32 across repeated dimension toggles and disposes all remaining geometries once on destroy', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent();
    const state = getSceneState(fixture);

    const allCreatedSpies = new Map<THREE.BufferGeometry, ReturnType<typeof vi.spyOn>>();
    const trackCurrentSpies = () => {
      for (const geometry of state.geometryDisposables) {
        if (!allCreatedSpies.has(geometry)) {
          allCreatedSpies.set(geometry, vi.spyOn(geometry, 'dispose'));
        }
      }
    };

    trackCurrentSpies();

    const dimensionSequence: ReadonlyArray<readonly [number, number]> = [
      [2400, 1000],
      [2400, 550],
      [300, 300],
      [4000, 3000],
      [1800, 400],
      [1200, 1000],
    ];

    for (const [w, h] of dimensionSequence) {
      fixture.componentRef.setInput('width', w);
      fixture.componentRef.setInput('height', h);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
      expectPositiveMeshGeometries(state.windowGroup!);
      trackCurrentSpies();
    }

    const liveBeforeDestroy = [...state.geometryDisposables];
    expect(liveBeforeDestroy).toHaveLength(EXPECTED_SHARED_GEOMETRY_COUNT);
    for (const liveGeo of liveBeforeDestroy) {
      expect(allCreatedSpies.get(liveGeo)!).not.toHaveBeenCalled();
    }

    fixture.destroy();

    expect(state.geometryDisposables.size).toBe(0);
    expect(state.staticGeometries).toBeNull();
    expect(state.widthGeometryCache).toBeNull();
    expect(state.heightGeometryCache).toBeNull();
    expect(state.handleGeometryCache).toBeNull();
    expect(state.lockGeometryCache).toBeNull();
    expect(state.paneGeometryCache).toBeNull();

    for (const spy of allCreatedSpies.values()) {
      expect(spy).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    { label: 'NaN', rawWidth: Number.NaN, rawHeight: Number.NaN, expectedWidthM: 1.2, expectedHeightM: 1.0 },
    { label: 'zero', rawWidth: 0, rawHeight: 0, expectedWidthM: 0.3, expectedHeightM: 0.3 },
    { label: 'negative', rawWidth: -500, rawHeight: -200, expectedWidthM: 0.3, expectedHeightM: 0.3 },
    { label: 'below minimum', rawWidth: 150, rawHeight: 250, expectedWidthM: 0.3, expectedHeightM: 0.3 },
    { label: 'above maximum', rawWidth: 5000, rawHeight: 4500, expectedWidthM: 4.0, expectedHeightM: 3.0 },
    { label: 'extreme wide 4000x300', rawWidth: 4000, rawHeight: 300, expectedWidthM: 4.0, expectedHeightM: 0.3 },
    { label: 'extreme tall 300x3000', rawWidth: 300, rawHeight: 3000, expectedWidthM: 0.3, expectedHeightM: 3.0 },
  ])(
    'sanitizes $label dimensions and produces strictly positive BoxGeometries',
    async ({ rawWidth, rawHeight, expectedWidthM, expectedHeightM }) => {
      const fixture = await setupComponent();
      const state = getSceneState(fixture);

      fixture.componentRef.setInput('width', rawWidth);
      fixture.componentRef.setInput('height', rawHeight);
      fixture.detectChanges();
      await fixture.whenStable();

      expectPositiveMeshGeometries(state.windowGroup!);
      const horizontal = state.windowGroup!.children.find(
        (c) => c.name === 'frame-horizontal',
      ) as THREE.Mesh<THREE.BoxGeometry>;
      const vertical = state.windowGroup!.children.find(
        (c) => c.name === 'frame-vertical',
      ) as THREE.Mesh<THREE.BoxGeometry>;

      expect(horizontal.geometry.parameters.width).toBeCloseTo(expectedWidthM, 5);
      expect(vertical.geometry.parameters.height).toBeCloseTo(expectedHeightM - 0.12, 5);
    },
  );

  it.each([
    {
      name: 'Anthracite',
      color: 0x3b4148,
      metalness: 0.25,
      roughness: 0.48,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.85,
      mullionColor: 0x474e56,
      mullionMetalness: 0.35,
      mullionRoughness: 0.42,
      mullionClearcoat: 0.2,
      mullionClearcoatRoughness: 0.32,
      mullionEnvMapIntensity: 0.9,
    },
    {
      name: 'White',
      color: 0xeef1f5,
      metalness: 0.04,
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.65,
      mullionColor: 0xe2e6ec,
      mullionMetalness: 0.06,
      mullionRoughness: 0.34,
      mullionClearcoat: 0.24,
      mullionClearcoatRoughness: 0.26,
      mullionEnvMapIntensity: 0.7,
    },
    {
      name: 'Jet Black',
      color: 0x16181d,
      metalness: 0.22,
      roughness: 0.42,
      clearcoat: 0.2,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.9,
      mullionColor: 0x22262e,
      mullionMetalness: 0.3,
      mullionRoughness: 0.38,
      mullionClearcoat: 0.22,
      mullionClearcoatRoughness: 0.3,
      mullionEnvMapIntensity: 0.95,
    },
    {
      name: 'Aluminium Grey',
      color: 0x98a1a8,
      metalness: 0.78,
      roughness: 0.28,
      clearcoat: 0.16,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.1,
      mullionColor: 0xa6afb6,
      mullionMetalness: 0.82,
      mullionRoughness: 0.26,
      mullionClearcoat: 0.18,
      mullionClearcoatRoughness: 0.2,
      mullionEnvMapIntensity: 1.15,
    },
    {
      name: 'Golden Oak',
      color: 0xa9743f,
      metalness: 0.02,
      roughness: 0.62,
      clearcoat: 0.08,
      clearcoatRoughness: 0.52,
      envMapIntensity: 0.55,
      mullionColor: 0x996736,
      mullionMetalness: 0.03,
      mullionRoughness: 0.58,
      mullionClearcoat: 0.08,
      mullionClearcoatRoughness: 0.5,
      mullionEnvMapIntensity: 0.55,
    },
  ])(
    'updates existing frame and mullion materials in place for $name without rebuilding geometry',
    async ({
      name,
      color,
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      envMapIntensity,
      mullionColor,
      mullionMetalness,
      mullionRoughness,
      mullionClearcoat,
      mullionClearcoatRoughness,
      mullionEnvMapIntensity,
    }) => {
      const raf = mockAnimationFrames();
      const fixture = await setupComponent();
      const state = getSceneState(fixture);

      fixture.componentRef.setInput('frameColor', name === 'Anthracite' ? 'White' : 'Anthracite');
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const frameMatRef = state.frameMaterial;
      const mullionMatRef = state.mullionMaterial;
      const existingGeometries = [...state.geometryDisposables];
      const geometryDisposeSpies = existingGeometries.map((g) => vi.spyOn(g, 'dispose'));

      fake.renderSpy.mockClear();
      raf.rafSpy.mockClear();
      fixture.componentRef.setInput('frameColor', name);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(state.frameMaterial).toBe(frameMatRef);
      expect(state.mullionMaterial).toBe(mullionMatRef);
      expect(state.frameMaterial!.color.getHex()).toBe(color);
      expect(state.frameMaterial!.metalness).toBeCloseTo(metalness, 3);
      expect(state.frameMaterial!.roughness).toBeCloseTo(roughness, 3);
      expect(state.frameMaterial!.clearcoat).toBeCloseTo(clearcoat, 3);
      expect(state.frameMaterial!.clearcoatRoughness).toBeCloseTo(clearcoatRoughness, 3);
      expect(state.frameMaterial!.envMapIntensity).toBeCloseTo(envMapIntensity, 3);

      expect(state.mullionMaterial!.color.getHex()).toBe(mullionColor);
      expect(state.mullionMaterial!.metalness).toBeCloseTo(mullionMetalness, 3);
      expect(state.mullionMaterial!.roughness).toBeCloseTo(mullionRoughness, 3);
      expect(state.mullionMaterial!.clearcoat).toBeCloseTo(mullionClearcoat, 3);
      expect(state.mullionMaterial!.clearcoatRoughness).toBeCloseTo(mullionClearcoatRoughness, 3);
      expect(state.mullionMaterial!.envMapIntensity).toBeCloseTo(mullionEnvMapIntensity, 3);

      expect([...state.geometryDisposables]).toEqual(existingGeometries);
      for (const spy of geometryDisposeSpies) {
        expect(spy).not.toHaveBeenCalled();
      }
      expect(fake.renderSpy).not.toHaveBeenCalled();
      expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
      raf.flushAll();
      expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    {
      name: 'Double Glazing',
      color: 0xc2dce8,
      opacity: 0.24,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 0.85,
      envMapIntensity: 1.4,
    },
    {
      name: 'Triple Glazing',
      color: 0x8cb8cc,
      opacity: 0.36,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      reflectivity: 0.95,
      envMapIntensity: 1.65,
    },
    {
      name: 'Laminated Safety Glass',
      color: 0xe3edf2,
      opacity: 0.46,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      reflectivity: 0.65,
      envMapIntensity: 1,
    },
    {
      name: 'Tinted Solar Glass',
      color: 0x3b5859,
      opacity: 0.62,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 0.95,
      envMapIntensity: 1.7,
    },
  ])(
    'updates existing glass material properties in place for $name without rebuilding geometry',
    async ({
      name,
      color,
      opacity,
      roughness,
      clearcoat,
      clearcoatRoughness,
      reflectivity,
      envMapIntensity,
    }) => {
      const raf = mockAnimationFrames();
      const fixture = await setupComponent();
      const state = getSceneState(fixture);

      fixture.componentRef.setInput(
        'glassType',
        name === 'Double Glazing' ? 'Tinted Solar Glass' : 'Double Glazing',
      );
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      const glassMatRef = state.glassMaterial;
      const existingGeometries = [...state.geometryDisposables];
      const geometryDisposeSpies = existingGeometries.map((g) => vi.spyOn(g, 'dispose'));

      fake.renderSpy.mockClear();
      raf.rafSpy.mockClear();
      fixture.componentRef.setInput('glassType', name);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(state.glassMaterial).toBe(glassMatRef);
      expect(state.glassMaterial!.color.getHex()).toBe(color);
      expect(state.glassMaterial!.opacity).toBeCloseTo(opacity, 3);
      expect(state.glassMaterial!.roughness).toBeCloseTo(roughness, 3);
      expect(state.glassMaterial!.clearcoat).toBeCloseTo(clearcoat, 3);
      expect(state.glassMaterial!.clearcoatRoughness).toBeCloseTo(clearcoatRoughness, 3);
      expect(state.glassMaterial!.reflectivity).toBeCloseTo(reflectivity, 3);
      expect(state.glassMaterial!.envMapIntensity).toBeCloseTo(envMapIntensity, 3);

      expect([...state.geometryDisposables]).toEqual(existingGeometries);
      for (const spy of geometryDisposeSpies) {
        expect(spy).not.toHaveBeenCalled();
      }
      expect(fake.renderSpy).not.toHaveBeenCalled();
      expect(raf.callsFor(state.handleAnimationFrame)).toHaveLength(1);
      raf.flushAll();
      expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    },
  );

  it('moves front and rear sashes independently on their groups with all attached hardware and zero geometry rebuilds', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 1200, height: 1000 });
    const state = getSceneState(fixture);
    const group = state.windowGroup!;

    const frontSash = state.sashFrontGroup!;
    const backSash = state.sashBackGroup!;
    const frontPane = frontSash.getObjectByName('glass-pane')!;
    const frontHandle = frontSash.getObjectByName('sash-handle')!;
    const frontLock = frontSash.getObjectByName('sash-lock')!;
    const backHandle = backSash.getObjectByName('sash-handle')!;
    const lockKeeper = backSash.getObjectByName('lock-keeper')!;
    const meetingStile = backSash.getObjectByName('meeting-stile')!;

    const initialFrontX = frontSash.position.x;
    const initialBackX = backSash.position.x;
    const frontPaneStartWorld = new THREE.Vector3();
    const frontHandleStartWorld = new THREE.Vector3();
    const frontLockStartWorld = new THREE.Vector3();
    const backHandleStartWorld = new THREE.Vector3();
    const keeperStartWorld = new THREE.Vector3();
    const meetingStartWorld = new THREE.Vector3();
    frontPane.getWorldPosition(frontPaneStartWorld);
    frontHandle.getWorldPosition(frontHandleStartWorld);
    frontLock.getWorldPosition(frontLockStartWorld);
    backHandle.getWorldPosition(backHandleStartWorld);
    lockKeeper.getWorldPosition(keeperStartWorld);
    meetingStile.getWorldPosition(meetingStartWorld);

    const staticCornerBefore = state.staticGeometries!['frameCornerJoint'];
    const widthRailBefore = state.widthGeometryCache!['sashRail'];
    const heightStileBefore = state.heightGeometryCache!['sashStile'];
    const geomSpies = [...state.geometryDisposables].map((g) => vi.spyOn(g, 'dispose'));

    fake.renderSpy.mockClear();

    // Open front sash to 50% (slides left, -X); rear sash stays still.
    fixture.componentRef.setInput('frontSashOpen', 0.5);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    const expectedFrontDelta = -0.5 * state.maxSashTravelM;
    expect(frontSash.position.x).toBeCloseTo(initialFrontX + expectedFrontDelta, 5);
    expect(backSash.position.x).toBeCloseTo(initialBackX, 5);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    const movedPos = new THREE.Vector3();
    frontPane.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(frontPaneStartWorld.x + expectedFrontDelta, 5);
    frontHandle.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(frontHandleStartWorld.x + expectedFrontDelta, 5);
    frontLock.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(frontLockStartWorld.x + expectedFrontDelta, 5);

    // Close front, open rear sash to 40% (slides right, +X); front stays at 0.
    fixture.componentRef.setInput('frontSashOpen', 0);
    fixture.componentRef.setInput('backSashOpen', 0.4);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    const expectedBackDelta = 0.4 * state.maxSashTravelM;
    expect(frontSash.position.x).toBeCloseTo(initialFrontX, 5);
    expect(backSash.position.x).toBeCloseTo(initialBackX + expectedBackDelta, 5);
    backHandle.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(backHandleStartWorld.x + expectedBackDelta, 5);
    lockKeeper.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(keeperStartWorld.x + expectedBackDelta, 5);
    meetingStile.getWorldPosition(movedPos);
    expect(movedPos.x).toBeCloseTo(meetingStartWorld.x + expectedBackDelta, 5);

    // Reset returns both sashes seamlessly.
    state.resetSashPositions();
    raf.flushAll();
    expect(fixture.componentInstance.frontSashOpen()).toBe(0);
    expect(fixture.componentInstance.backSashOpen()).toBe(0);
    expect(frontSash.position.x).toBeCloseTo(initialFrontX, 5);
    expect(backSash.position.x).toBeCloseTo(initialBackX, 5);

    for (const spy of geomSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    expect(state.geometryDisposables.size).toBe(EXPECTED_SHARED_GEOMETRY_COUNT);
    expect(state.instancedMeshDisposables.size).toBe(EXPECTED_INSTANCED_MESH_COUNT);
    expect(collectMeshes(group)).toHaveLength(EXPECTED_DRAW_CALL_MESH_COUNT);
    expect(state.staticGeometries!['frameCornerJoint']).toBe(staticCornerBefore);
    expect(state.widthGeometryCache!['sashRail']).toBe(widthRailBefore);
    expect(state.heightGeometryCache!['sashStile']).toBe(heightStileBefore);
  });

  it.each([
    { widthMm: 300, expectedLmaxM: 0.049 },
    { widthMm: 1200, expectedLmaxM: 0.499 },
    { widthMm: 4000, expectedLmaxM: 1.899 },
  ])(
    'enforces coupled handle-clearance and jamb limits at $widthMm mm width and clears tracks/meeting stile',
    async ({ widthMm, expectedLmaxM }) => {
      const raf = mockAnimationFrames();
      const fixture = await setupComponent({ width: widthMm, height: 1000 });
      const state = getSceneState(fixture);
      const group = state.windowGroup!;

      expect(state.maxSashTravelM).toBeCloseTo(expectedLmaxM, 5);
      const trackSpanHalf = (widthMm / 1000 - 0.136) / 2;

      // Open front sash 60%, then ask rear sash for 80%: rear clamps to 40% without moving front.
      fixture.componentRef.setInput('frontSashOpen', 0.6);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      fixture.componentRef.setInput('backSashOpen', 0.8);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();

      expect(fixture.componentInstance.frontSashOpen()).toBeCloseTo(0.6, 5);
      expect(fixture.componentInstance.backSashOpen()).toBeCloseTo(0.4, 5);

      const frontSash = state.sashFrontGroup!;
      const backSash = state.sashBackGroup!;
      const meetingStile = backSash.getObjectByName('meeting-stile') as THREE.Mesh;
      const meetingSeals = backSash.getObjectByName('meeting-stile-seal') as THREE.InstancedMesh;
      const meetingCaps = backSash.getObjectByName('meeting-stile-cap') as THREE.InstancedMesh;
      const bottomRibs = group.getObjectByName('track-bottom-rib') as THREE.InstancedMesh;
      const topRibs = group.getObjectByName('track-top-rib') as THREE.InstancedMesh;
      const backHandle = backSash.getObjectByName('sash-handle')!;
      const backGrip = backHandle.getObjectByName('handle-grip')!;
      const backStandoffs = backHandle.getObjectByName('handle-standoff') as THREE.InstancedMesh;
      const lockKeeper = backSash.getObjectByName('lock-keeper') as THREE.Mesh;

      const assertNoIntersectionsAndInBounds = () => {
        group.updateMatrixWorld(true);
        const frontBox = new THREE.Box3().setFromObject(frontSash.getObjectByName('sash-rail')!);
        const frontStileBox = new THREE.Box3().setFromObject(
          frontSash.getObjectByName('sash-stile')!,
        );
        const backBox = new THREE.Box3().setFromObject(backSash.getObjectByName('sash-rail')!);
        expect(backBox.min.x).toBeGreaterThanOrEqual(-trackSpanHalf - 1e-5);
        expect(backBox.max.x).toBeLessThanOrEqual(trackSpanHalf + 1e-5);
        expect(frontBox.min.x).toBeGreaterThanOrEqual(-trackSpanHalf - 1e-5);
        expect(frontBox.max.x).toBeLessThanOrEqual(trackSpanHalf + 1e-5);

        const backGripBox = new THREE.Box3().setFromObject(backGrip);
        expect(backGripBox.intersectsBox(frontStileBox)).toBe(false);
        expect(backGripBox.intersectsBox(frontBox)).toBe(false);
        for (const standoffBox of expandWorldBoxes(backStandoffs)) {
          expect(standoffBox.intersectsBox(frontStileBox)).toBe(false);
          expect(standoffBox.intersectsBox(frontBox)).toBe(false);
        }

        const keeperBox = new THREE.Box3().setFromObject(lockKeeper);
        expect(keeperBox.intersectsBox(frontStileBox)).toBe(false);
        expect(keeperBox.intersectsBox(frontBox)).toBe(false);

        const stileBox = new THREE.Box3().setFromObject(meetingStile);
        const sealBoxes = expandWorldBoxes(meetingSeals);
        const capBoxes = expandWorldBoxes(meetingCaps);
        const ribBoxes = [...expandWorldBoxes(bottomRibs), ...expandWorldBoxes(topRibs)];

        for (const box of [stileBox, ...sealBoxes, ...capBoxes]) {
          expect(box.intersectsBox(frontStileBox)).toBe(false);
          expect(box.intersectsBox(frontBox)).toBe(false);
          for (const ribBox of ribBoxes) {
            expect(box.intersectsBox(ribBox)).toBe(false);
          }
        }
      };

      assertNoIntersectionsAndInBounds();

      // Also test (1, 0) and (0, 1) extremes and invalid negative/NaN clamp.
      fixture.componentRef.setInput('backSashOpen', -0.3);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.componentRef.setInput('frontSashOpen', 1.4);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();
      expect(fixture.componentInstance.frontSashOpen()).toBe(1);
      expect(fixture.componentInstance.backSashOpen()).toBe(0);
      assertNoIntersectionsAndInBounds();

      fixture.componentRef.setInput('frontSashOpen', 0);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.componentRef.setInput('backSashOpen', 1.2);
      fixture.detectChanges();
      await fixture.whenStable();
      raf.flushAll();
      expect(fixture.componentInstance.frontSashOpen()).toBe(0);
      expect(fixture.componentInstance.backSashOpen()).toBe(1);
      assertNoIntersectionsAndInBounds();
    },
  );

  it('preserves normalized sash openings across width resizes and keeps sashes inside updated jamb bounds', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 1200, height: 1000 });
    const state = getSceneState(fixture);

    fixture.componentRef.setInput('frontSashOpen', 0.45);
    fixture.componentRef.setInput('backSashOpen', 0.25);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    // Shrink width dramatically while sashes remain open: normalized openings stay intact, X rescales inside frame.
    fixture.componentRef.setInput('width', 300);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    expect(fixture.componentInstance.frontSashOpen()).toBeCloseTo(0.45, 5);
    expect(fixture.componentInstance.backSashOpen()).toBeCloseTo(0.25, 5);
    expect(state.sashFrontGroup!.position.x).toBeCloseTo(
      state.closedSashOffsetX - 0.45 * state.maxSashTravelM,
      5,
    );
    expect(state.sashBackGroup!.position.x).toBeCloseTo(
      -state.closedSashOffsetX + 0.25 * state.maxSashTravelM,
      5,
    );
    const minWidthTrackHalf = (0.3 - 0.136) / 2;
    const minFrontRailBox = new THREE.Box3().setFromObject(
      state.sashFrontGroup!.getObjectByName('sash-rail')!,
    );
    const minBackRailBox = new THREE.Box3().setFromObject(
      state.sashBackGroup!.getObjectByName('sash-rail')!,
    );
    expect(minFrontRailBox.min.x).toBeGreaterThanOrEqual(-minWidthTrackHalf - 1e-5);
    expect(minBackRailBox.max.x).toBeLessThanOrEqual(minWidthTrackHalf + 1e-5);

    // Grow width to 4000 mm: normalized openings remain preserved.
    fixture.componentRef.setInput('width', 4000);
    fixture.detectChanges();
    await fixture.whenStable();
    raf.flushAll();

    expect(state.sashFrontGroup!.position.x).toBeCloseTo(
      state.closedSashOffsetX - 0.45 * state.maxSashTravelM,
      5,
    );
    expect(state.sashBackGroup!.position.x).toBeCloseTo(
      -state.closedSashOffsetX + 0.25 * state.maxSashTravelM,
      5,
    );
  });

  it('drags hit sash via pointer raycast while locking OrbitControls and restores controls on cancel or background pointer', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 1200, height: 1000 });
    const state = getSceneState(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    Object.defineProperty(canvas, 'setPointerCapture', {
      configurable: true,
      value: vi.fn(),
    });
    Object.defineProperty(canvas, 'releasePointerCapture', {
      configurable: true,
      value: vi.fn(),
    });
    Object.defineProperty(canvas, 'hasPointerCapture', {
      configurable: true,
      value: vi.fn(() => true),
    });

    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 320,
      right: 600,
      bottom: 320,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const frontPane = state.sashFrontGroup!.getObjectByName('glass-pane')!;
    const intersectSpy = vi.spyOn(state.raycaster, 'intersectObjects');

    // Mock background miss: OrbitControls stays enabled.
    intersectSpy.mockReturnValue([]);
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        button: 0,
        clientX: 30,
        clientY: 30,
      }),
    );
    expect(state.controls!.enabled).toBe(true);
    canvas.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: 30, clientY: 30 }),
    );

    // Mock hit on front sash: pointerdown disables OrbitControls, pointermove opens sash left (-X).
    intersectSpy.mockReturnValue([
      {
        distance: 1.5,
        point: new THREE.Vector3(0.25, 0, 0.0145),
        object: frontPane,
      } as THREE.Intersection,
    ]);

    fake.renderSpy.mockClear();
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        button: 0,
        clientX: 400,
        clientY: 160,
      }),
    );
    expect(state.controls!.enabled).toBe(false);

    // Drag left on screen -> front sash opens cleanly without OrbitControls moving camera.
    const camPosBeforeDrag = state.camera!.position.clone();
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 2,
        clientX: 250,
        clientY: 160,
      }),
    );
    raf.flushAll();

    expect(fixture.componentInstance.frontSashOpen()).toBeGreaterThan(0);
    expect(state.camera!.position.distanceTo(camPosBeforeDrag)).toBeLessThan(1e-6);
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);

    // Pointerup restores OrbitControls and clears grabbing cursor.
    canvas.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 2,
        clientX: 250,
        clientY: 160,
      }),
    );
    expect(state.controls!.enabled).toBe(true);
    expect(canvas.style.cursor).toBe('');

    // Pointercancel during an active drag also cleanly restores OrbitControls.
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 3,
        button: 0,
        clientX: 250,
        clientY: 160,
      }),
    );
    expect(state.controls!.enabled).toBe(false);
    canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 3 }));
    expect(state.controls!.enabled).toBe(true);
  });

  it('drags rear sash using real un-mocked raycaster hit-testing, rejects non-primary buttons, isolates multi-pointer conflicts, handles lostpointercapture and drags smoothly near edge-on angles', async () => {
    const raf = mockAnimationFrames();
    const fixture = await setupComponent({ width: 1200, height: 1000 });
    const state = getSceneState(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    const setCaptureSpy = vi.fn();
    const releaseCaptureSpy = vi.fn();
    const hasCaptureSpy = vi.fn(() => true);
    Object.defineProperty(canvas, 'setPointerCapture', {
      configurable: true,
      value: setCaptureSpy,
    });
    Object.defineProperty(canvas, 'releasePointerCapture', {
      configurable: true,
      value: releaseCaptureSpy,
    });
    Object.defineProperty(canvas, 'hasPointerCapture', {
      configurable: true,
      value: hasCaptureSpy,
    });
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(canvas, 'clientHeight', { configurable: true, value: 320 });
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 320,
      right: 600,
      bottom: 320,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const projectToClient = (worldPoint: THREE.Vector3) => {
      state.camera!.updateMatrixWorld(true);
      const projected = worldPoint.clone().project(state.camera!);
      return {
        clientX: ((projected.x + 1) * 0.5) * 600,
        clientY: ((1 - projected.y) * 0.5) * 320,
      };
    };

    // 1. Right-click over rear sash passes through to OrbitControls (must not start sash drag or disable controls).
    const backPaneWorld = new THREE.Vector3();
    state.sashBackGroup!.getObjectByName('glass-pane')!.getWorldPosition(backPaneWorld);
    const backClient = projectToClient(backPaneWorld);
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 10,
        button: 2,
        clientX: backClient.clientX,
        clientY: backClient.clientY,
      }),
    );
    expect(state.controls!.enabled).toBe(true);
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        pointerId: 10,
        clientX: backClient.clientX + 80,
        clientY: backClient.clientY,
      }),
    );
    raf.flushAll();
    expect(fixture.componentInstance.backSashOpen()).toBe(0);
    canvas.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        pointerId: 10,
        clientX: backClient.clientX + 80,
        clientY: backClient.clientY,
      }),
    );
    setCaptureSpy.mockClear();
    releaseCaptureSpy.mockClear();

    // 2. Left-press over rear sash using real raycaster (no spy/mock on raycaster) drags rear sash right (+X).
    state.sashBackGroup!.getObjectByName('glass-pane')!.getWorldPosition(backPaneWorld);
    const activeBackClient = projectToClient(backPaneWorld);
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 11,
        button: 0,
        clientX: activeBackClient.clientX,
        clientY: activeBackClient.clientY,
      }),
    );
    expect(state.controls!.enabled).toBe(false);
    expect(setCaptureSpy).toHaveBeenCalledWith(11);

    // 3. Second pointer pressed over front sash while pointer 11 is active must be ignored without stealing capture or drag state.
    const frontPaneWorld = new THREE.Vector3();
    state.sashFrontGroup!.getObjectByName('glass-pane')!.getWorldPosition(frontPaneWorld);
    const frontClient = projectToClient(frontPaneWorld);
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 12,
        button: 0,
        clientX: frontClient.clientX,
        clientY: frontClient.clientY,
      }),
    );
    expect(setCaptureSpy).toHaveBeenCalledTimes(1);
    expect(releaseCaptureSpy).not.toHaveBeenCalled();
    expect(state.controls!.enabled).toBe(false);

    // Secondary pointer movement must not move either sash.
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 12,
        clientX: frontClient.clientX - 120,
        clientY: frontClient.clientY,
      }),
    );
    raf.flushAll();
    expect(fixture.componentInstance.frontSashOpen()).toBe(0);
    expect(fixture.componentInstance.backSashOpen()).toBe(0);

    // Primary pointer moves right (+X) -> rear sash opens cleanly.
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 11,
        clientX: activeBackClient.clientX + 80,
        clientY: activeBackClient.clientY,
      }),
    );
    raf.flushAll();
    const openedBack = fixture.componentInstance.backSashOpen();
    expect(openedBack).toBeGreaterThan(0.1);
    expect(fixture.componentInstance.frontSashOpen()).toBe(0);

    // Secondary pointerup must not unlock or finish pointer 11's drag.
    canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 12 }));
    expect(state.controls!.enabled).toBe(false);

    // lostpointercapture on active pointer 11 cleanly releases and re-enables OrbitControls.
    canvas.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 11 }));
    expect(state.controls!.enabled).toBe(true);
    expect(releaseCaptureSpy).toHaveBeenCalledWith(11);

    // 4. Near edge-on horizontal orbit (~88.5 deg, eye level): dragging front sash stays smooth without jump or freeze.
    state.controls!.target.set(0, 0, 0);
    state.camera!.position.set(2.05, 0.01, 0.055);
    state.camera!.lookAt(0, 0, 0);
    state.camera!.updateMatrixWorld(true);
    state.controls!.update();
    raf.flushAll();

    fixture.componentRef.setInput('backSashOpen', 0);
    fixture.detectChanges();
    await fixture.whenStable();

    state.sashFrontGroup!.getObjectByName('glass-pane')!.getWorldPosition(frontPaneWorld);
    const edgeFrontClient = projectToClient(frontPaneWorld);
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 13,
        button: 0,
        clientX: edgeFrontClient.clientX,
        clientY: edgeFrontClient.clientY,
      }),
    );
    expect(state.controls!.enabled).toBe(false);

    // Drag along projected screen -X direction of the window track.
    const leftRefWorld = frontPaneWorld.clone().add(new THREE.Vector3(-0.2, 0, 0));
    const leftRefClient = projectToClient(leftRefWorld);
    const stepDx = Math.sign(leftRefClient.clientX - edgeFrontClient.clientX) * 40;
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 13,
        clientX: edgeFrontClient.clientX + (stepDx !== 0 ? stepDx : -40),
        clientY: edgeFrontClient.clientY,
      }),
    );
    raf.flushAll();

    const edgeOpenedFront = fixture.componentInstance.frontSashOpen();
    expect(Number.isFinite(edgeOpenedFront)).toBe(true);
    expect(edgeOpenedFront).toBeGreaterThan(0);
    expect(edgeOpenedFront).toBeLessThanOrEqual(1);

    canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 13 }));
    expect(state.controls!.enabled).toBe(true);
  });

  it('handles webglcontextlost and webglcontextrestored without duplicating controls, listeners or leaking environment targets', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const fixture = await setupComponent();
    const state = getSceneState(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    const addListenerSpy = vi.spyOn(canvas, 'addEventListener');
    const controlsRef = state.controls;
    const geometryCountBefore = state.geometryDisposables.size;
    const materialCountBefore = state.materialDisposables.size;

    // Queue an animation frame before context loss to verify cancellation.
    state.controls!.rotateLeft(0.2);
    expect(state.animationFrameId).toBe(42);

    const lostEvent = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lostEvent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(lostEvent.defaultPrevented).toBe(true);
    expect(state.unavailable()).toBe(true);
    expect(state.controls!.enabled).toBe(false);
    expect(state.animationFrameId).toBeNull();
    expect(cancelRafSpy).toHaveBeenCalledWith(42);
    expect((fixture.nativeElement as HTMLElement).querySelector('.preview-fallback')).not.toBeNull();

    fake.renderSpy.mockClear();
    fixture.componentRef.setInput('frameColor', 'White');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fake.renderSpy).not.toHaveBeenCalled();

    canvas.dispatchEvent(new Event('webglcontextrestored'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(state.unavailable()).toBe(false);
    expect(state.controls).toBe(controlsRef);
    expect(state.controls!.enabled).toBe(true);
    expect(fakeEnvironments).toHaveLength(2);
    expect(fakeEnvironments[0].disposeSpy).toHaveBeenCalledTimes(1);
    expect(state.scene!.environment).toBe(fakeEnvironments[1].texture);
    expect((fixture.nativeElement as HTMLElement).querySelector('.preview-fallback')).toBeNull();
    expect(fake.renderSpy).toHaveBeenCalledTimes(1);
    expect(addListenerSpy).not.toHaveBeenCalled();
    expect(state.geometryDisposables.size).toBe(geometryCountBefore);
    expect(state.materialDisposables.size).toBe(materialCountBefore);
    expect(MockResizeObserver.instances).toHaveLength(1);
  });

  it('disposes environment map, OrbitControls, animation loop, geometries, materials, observers, listeners and renderer on destroy', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(99);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const fixture = await setupComponent();
    const state = getSceneState(fixture);
    const canvas = (fixture.nativeElement as HTMLElement).querySelector('canvas')!;
    const removeListenerSpy = vi.spyOn(canvas, 'removeEventListener');
    const removeDocListenerSpy = vi.spyOn(document, 'removeEventListener');
    const controlsDisposeSpy = vi.spyOn(state.controls!, 'dispose');

    state.controls!.rotateLeft(0.2);

    const geometrySpies = [...state.geometryDisposables].map((g) => vi.spyOn(g, 'dispose'));
    const instancedSpies = [...state.instancedMeshDisposables].map((im) => vi.spyOn(im, 'dispose'));
    const materialSpies = [...state.materialDisposables].map((m) => vi.spyOn(m, 'dispose'));

    fixture.destroy();

    expect(cancelRafSpy).toHaveBeenCalledWith(99);
    expect(state.animationFrameId).toBeNull();
    expect(controlsDisposeSpy).toHaveBeenCalledTimes(1);
    expect(state.controls).toBeNull();
    expect(state.environmentHandle).toBeNull();
    expect(fakeEnvironments[0].disposeSpy).toHaveBeenCalledTimes(1);
    for (const spy of [...geometrySpies, ...instancedSpies, ...materialSpies]) {
      expect(spy).toHaveBeenCalledTimes(1);
    }
    expect(state.geometryDisposables.size).toBe(0);
    expect(state.instancedMeshDisposables.size).toBe(0);
    expect(state.materialDisposables.size).toBe(0);
    expect(state.frameMaterial).toBeNull();
    expect(state.mullionMaterial).toBeNull();
    expect(state.glassMaterial).toBeNull();
    expect(state.handleMaterial).toBeNull();
    expect(state.hardwareAccentMaterial).toBeNull();
    expect(state.sealMaterial).toBeNull();
    expect(MockResizeObserver.instances[0].disconnect).toHaveBeenCalledTimes(1);
    expect(MockIntersectionObserver.instances[0].disconnect).toHaveBeenCalledTimes(1);
    expect(removeDocListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(removeListenerSpy).toHaveBeenCalledWith('webglcontextlost', expect.any(Function));
    expect(removeListenerSpy).toHaveBeenCalledWith('webglcontextrestored', expect.any(Function));
    expect(removeListenerSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
    expect(removeListenerSpy).toHaveBeenCalledWith('pointermove', expect.any(Function), true);
    expect(removeListenerSpy).toHaveBeenCalledWith('pointerup', expect.any(Function), true);
    expect(removeListenerSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), true);
    expect(removeListenerSpy).toHaveBeenCalledWith('lostpointercapture', expect.any(Function));
    expect(fake.disposeSpy).toHaveBeenCalledTimes(1);
    expect(fake.forceContextLossSpy).toHaveBeenCalledTimes(1);
  });
});
