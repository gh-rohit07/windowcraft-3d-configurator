import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  afterNextRender,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type WebGLRendererFactory = (canvas: HTMLCanvasElement) => THREE.WebGLRenderer;

export interface SceneEnvironmentHandle {
  readonly texture: THREE.Texture;
  dispose(): void;
}

export type SceneEnvironmentFactory = (renderer: THREE.WebGLRenderer) => SceneEnvironmentHandle;

export const WEBGL_RENDERER_FACTORY = new InjectionToken<WebGLRendererFactory>(
  'WEBGL_RENDERER_FACTORY',
  {
    providedIn: 'root',
    factory: () => (canvas) => new THREE.WebGLRenderer({ canvas, antialias: true }),
  },
);

export const SCENE_ENVIRONMENT_FACTORY = new InjectionToken<SceneEnvironmentFactory>(
  'SCENE_ENVIRONMENT_FACTORY',
  {
    providedIn: 'root',
    factory: () => (renderer) => {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnvironment = new RoomEnvironment();
      try {
        const renderTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
        return {
          texture: renderTarget.texture,
          dispose: () => renderTarget.dispose(),
        };
      } finally {
        roomEnvironment.dispose();
        pmremGenerator.dispose();
      }
    },
  },
);

interface FrameMaterialPreset {
  readonly color: number;
  readonly mullionColor: number;
  readonly metalness: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly envMapIntensity: number;
  readonly mullionMetalness: number;
  readonly mullionRoughness: number;
  readonly mullionClearcoat: number;
  readonly mullionClearcoatRoughness: number;
  readonly mullionEnvMapIntensity: number;
}

interface GlassMaterialPreset {
  readonly color: number;
  readonly opacity: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
  readonly reflectivity: number;
  readonly envMapIntensity: number;
}

/** Default and safe physical dimension bounds in millimetres. */
const DEFAULT_WIDTH_MM = 1200;
const DEFAULT_HEIGHT_MM = 1000;
const MIN_WIDTH_MM = 300;
const MAX_WIDTH_MM = 4000;
const MIN_HEIGHT_MM = 300;
const MAX_HEIGHT_MM = 3000;

/** Outer frame: 60 mm face profile, 88 mm deep, with bevelled face trims and corner joints. */
const FRAME_PROFILE = 0.06;
const FRAME_DEPTH = 0.088;
const JAMB_REVEAL_WIDTH = 0.008;
const JAMB_REVEAL_DEPTH = 0.072;
const FRAME_BEVEL_FACE = 0.044;
const FRAME_BEVEL_DEPTH = 0.004;
const FRAME_BEVEL_CHAMFER = 0.001;
const FRAME_BEVEL_OFFSET_Z = FRAME_DEPTH / 2 + 0.0018;
const FRAME_CORNER_INSET = 0.0535;
const FRAME_CORNER_SIZE = 0.044;
const FRAME_CORNER_DEPTH = 0.0045;
const FRAME_CORNER_CHAMFER = 0.0012;
const FRAME_CORNER_OFFSET_Z = FRAME_DEPTH / 2 + 0.002;
const FRAME_INNER_LIP_SIZE = 0.005;
const FRAME_INNER_LIP_DEPTH = 0.006;
const FRAME_INNER_LIP_OFFSET_Z = 0.039;

/** Top and bottom dual-channel sliding tracks with steel wear caps and weep slots. */
const TRACK_BASE_HEIGHT = 0.005;
const TRACK_BASE_DEPTH = 0.064;
const TRACK_RIB_HEIGHT = 0.009;
const TRACK_RIB_THICKNESS = 0.005;
const TRACK_RIB_OUTER_Z = 0.029;
const TRACK_OFFSET_Z = 0.0145;
const TRACK_RUNNER_HEIGHT = 0.0015;
const TRACK_RUNNER_THICKNESS = 0.0042;
const TRACK_DRAIN_WIDTH = 0.014;
const TRACK_DRAIN_HEIGHT = 0.003;
const TRACK_DRAIN_DEPTH = 0.0025;
const TRACK_DRAIN_Z = 0.034;

/** Sliding sashes: 26 mm face profile, bevelled glazing beads, EPDM gaskets and corner joints. */
const SASH_PROFILE = 0.026;
const SASH_DEPTH = 0.022;
const SASH_CORNER_SIZE = 0.022;
const SASH_CORNER_DEPTH = 0.0016;
const SASH_CORNER_CHAMFER = 0.0005;
const SASH_CORNER_OFFSET_Z = SASH_DEPTH / 2 + 0.0003;
const SASH_BEAD_SIZE = 0.006;
const SASH_BEAD_DEPTH = 0.005;
const SASH_BEAD_CHAMFER = 0.0012;
const SASH_BEAD_OFFSET_Z = 0.008;
const GASKET_THICKNESS = 0.002;
const GASKET_DEPTH = 0.011;
const MEETING_STILE_OVERLAP = 0.024;
const INTERLOCK_WIDTH = 0.012;
const INTERLOCK_DEPTH = 0.006;
const INTERLOCK_WORLD_Z = -0.00025;
const INTERLOCK_RIB_CLEARANCE = 0.001;
const INTERLOCK_SEAL_WIDTH = 0.003;
const INTERLOCK_SEAL_DEPTH = 0.0055;
const INTERLOCK_CAP_WIDTH = 0.015;
const INTERLOCK_CAP_HEIGHT = 0.007;
const INTERLOCK_CAP_DEPTH = 0.006;

/** Glass: 10 mm thick architectural glass seated inside each sash frame. */
const GLASS_THICKNESS = 0.01;

/** Architectural pull handles and central cam-lock hardware. */
const HANDLE_PLATE_WIDTH = 0.016;
const SASH_HANDLE_CLEARANCE = SASH_PROFILE / 2 + HANDLE_PLATE_WIDTH / 2;
const HANDLE_PLATE_DEPTH = 0.004;
const HANDLE_PLATE_BEVEL = 0.001;
const HANDLE_STAND_RADIUS_TOP = 0.0042;
const HANDLE_STAND_RADIUS_BASE = 0.0052;
const HANDLE_STAND_DEPTH = 0.008;
const HANDLE_GRIP_WIDTH = 0.01;
const HANDLE_GRIP_DEPTH = 0.01;
const HANDLE_GRIP_BEVEL = 0.002;
const HANDLE_INLAY_WIDTH = 0.003;
const HANDLE_INLAY_DEPTH = 0.0012;
const FASTENER_RADIUS = 0.0018;
const FASTENER_DEPTH = 0.0014;

const LOCK_PLATE_WIDTH = 0.016;
const LOCK_PLATE_DEPTH = 0.0045;
const LOCK_PLATE_BEVEL = 0.001;
const LOCK_CYLINDER_RADIUS = 0.0055;
const LOCK_CYLINDER_DEPTH = 0.005;
const LOCK_LEVER_WIDTH = 0.007;
const LOCK_LEVER_DEPTH = 0.006;
const LOCK_LEVER_BEVEL = 0.0012;
const LOCK_KEEPER_WIDTH = 0.005;
const LOCK_KEEPER_DEPTH = 0.0065;
const LOCK_KEEPER_BEVEL = 0.0008;

const HANDLE_COLOR = 0xd6dde7;
const HARDWARE_ACCENT_COLOR = 0x2a3038;
const SEAL_COLOR = 0x1b1e23;

const BACKGROUND_COLOR = 0xeef1f6;
const ENVIRONMENT_INTENSITY = 0.75;

const CAMERA_FOV = 40;
const CAMERA_NEAR = 0.05;
const CAMERA_FAR = 50;
const CAMERA_MARGIN = 0.08;

/** Angled three-quarter view showing front face, frame depth and side profile. */
const CAMERA_AZIMUTH_RAD = THREE.MathUtils.degToRad(22);
const CAMERA_ELEVATION_RAD = THREE.MathUtils.degToRad(10);
const CAMERA_DEFAULT_DIRECTION = new THREE.Vector3(
  Math.sin(CAMERA_AZIMUTH_RAD) * Math.cos(CAMERA_ELEVATION_RAD),
  Math.sin(CAMERA_ELEVATION_RAD),
  Math.cos(CAMERA_AZIMUTH_RAD) * Math.cos(CAMERA_ELEVATION_RAD),
).normalize();

const CAMERA_MIN_POLAR_RAD = THREE.MathUtils.degToRad(15);
const CAMERA_MAX_POLAR_RAD = THREE.MathUtils.degToRad(165);
const CONTROLS_DAMPING_FACTOR = 0.08;

const DEFAULT_FRAME_COLOR = 'Anthracite';
const DEFAULT_GLASS_TYPE = 'Double Glazing';

const FRAME_PRESETS: ReadonlyMap<string, FrameMaterialPreset> = new Map([
  [
    'Anthracite',
    {
      color: 0x3b4148,
      mullionColor: 0x474e56,
      metalness: 0.25,
      roughness: 0.48,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.85,
      mullionMetalness: 0.35,
      mullionRoughness: 0.42,
      mullionClearcoat: 0.2,
      mullionClearcoatRoughness: 0.32,
      mullionEnvMapIntensity: 0.9,
    },
  ],
  [
    'White',
    {
      color: 0xeef1f5,
      mullionColor: 0xe2e6ec,
      metalness: 0.04,
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.65,
      mullionMetalness: 0.06,
      mullionRoughness: 0.34,
      mullionClearcoat: 0.24,
      mullionClearcoatRoughness: 0.26,
      mullionEnvMapIntensity: 0.7,
    },
  ],
  [
    'Jet Black',
    {
      color: 0x16181d,
      mullionColor: 0x22262e,
      metalness: 0.22,
      roughness: 0.42,
      clearcoat: 0.2,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.9,
      mullionMetalness: 0.3,
      mullionRoughness: 0.38,
      mullionClearcoat: 0.22,
      mullionClearcoatRoughness: 0.3,
      mullionEnvMapIntensity: 0.95,
    },
  ],
  [
    'Aluminium Grey',
    {
      color: 0x98a1a8,
      mullionColor: 0xa6afb6,
      metalness: 0.78,
      roughness: 0.28,
      clearcoat: 0.16,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.1,
      mullionMetalness: 0.82,
      mullionRoughness: 0.26,
      mullionClearcoat: 0.18,
      mullionClearcoatRoughness: 0.2,
      mullionEnvMapIntensity: 1.15,
    },
  ],
  [
    'Golden Oak',
    {
      color: 0xa9743f,
      mullionColor: 0x996736,
      metalness: 0.02,
      roughness: 0.62,
      clearcoat: 0.08,
      clearcoatRoughness: 0.52,
      envMapIntensity: 0.55,
      mullionMetalness: 0.03,
      mullionRoughness: 0.58,
      mullionClearcoat: 0.08,
      mullionClearcoatRoughness: 0.5,
      mullionEnvMapIntensity: 0.55,
    },
  ],
]);

const GLASS_PRESETS: ReadonlyMap<string, GlassMaterialPreset> = new Map([
  [
    'Double Glazing',
    {
      color: 0xc2dce8,
      opacity: 0.24,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 0.85,
      envMapIntensity: 1.4,
    },
  ],
  [
    'Triple Glazing',
    {
      color: 0x8cb8cc,
      opacity: 0.36,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      reflectivity: 0.95,
      envMapIntensity: 1.65,
    },
  ],
  [
    'Laminated Safety Glass',
    {
      color: 0xe3edf2,
      opacity: 0.46,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      reflectivity: 0.65,
      envMapIntensity: 1,
    },
  ],
  [
    'Tinted Solar Glass',
    {
      color: 0x3b5859,
      opacity: 0.62,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 0.95,
      envMapIntensity: 1.7,
    },
  ],
]);

interface StaticGeometries {
  readonly frameCornerJoint: THREE.ExtrudeGeometry;
  readonly trackDrainSlot: THREE.BoxGeometry;
  readonly meetingStileCap: THREE.ExtrudeGeometry;
  readonly sashCornerJoint: THREE.ExtrudeGeometry;
  readonly fastener: THREE.CylinderGeometry;
  readonly handleStandoff: THREE.CylinderGeometry;
  readonly lockCylinder: THREE.CylinderGeometry;
}

interface WidthGeometries {
  readonly widthM: number;
  readonly frameHorizontal: THREE.BoxGeometry;
  readonly frameBevelHorizontal: THREE.ExtrudeGeometry;
  readonly frameInnerLipHorizontal: THREE.BoxGeometry;
  readonly trackBase: THREE.BoxGeometry;
  readonly trackRib: THREE.BoxGeometry;
  readonly trackRunner: THREE.BoxGeometry;
  readonly sashRail: THREE.BoxGeometry;
  readonly sashBeadHorizontal: THREE.ExtrudeGeometry;
  readonly sashGasketHorizontal: THREE.BoxGeometry;
}

interface HeightGeometries {
  readonly heightM: number;
  readonly frameVertical: THREE.BoxGeometry;
  readonly frameJambReveal: THREE.BoxGeometry;
  readonly frameBevelVertical: THREE.ExtrudeGeometry;
  readonly frameInnerLipVertical: THREE.BoxGeometry;
  readonly meetingStile: THREE.BoxGeometry;
  readonly meetingStileSeal: THREE.BoxGeometry;
  readonly sashStile: THREE.BoxGeometry;
  readonly sashBeadVertical: THREE.ExtrudeGeometry;
  readonly sashGasketVertical: THREE.BoxGeometry;
}

interface HandleProfileGeometries {
  readonly height: number;
  readonly plate: THREE.ExtrudeGeometry;
  readonly grip: THREE.ExtrudeGeometry;
  readonly inlay: THREE.BoxGeometry;
}

interface LockProfileGeometries {
  readonly height: number;
  readonly plate: THREE.ExtrudeGeometry;
  readonly lever: THREE.ExtrudeGeometry;
  readonly keeper: THREE.ExtrudeGeometry;
}

interface PaneGeometryCache {
  readonly widthM: number;
  readonly heightM: number;
  readonly pane: THREE.BoxGeometry;
}

interface SashGeometries {
  readonly rail: THREE.BoxGeometry;
  readonly stile: THREE.BoxGeometry;
  readonly cornerJoint: THREE.ExtrudeGeometry;
  readonly beadHorizontal: THREE.ExtrudeGeometry;
  readonly beadVertical: THREE.ExtrudeGeometry;
  readonly gasketHorizontal: THREE.BoxGeometry;
  readonly gasketVertical: THREE.BoxGeometry;
  readonly pane: THREE.BoxGeometry;
}

interface HandleGeometries {
  readonly plate: THREE.ExtrudeGeometry;
  readonly standoff: THREE.CylinderGeometry;
  readonly grip: THREE.ExtrudeGeometry;
  readonly inlay: THREE.BoxGeometry;
  readonly fastener: THREE.CylinderGeometry;
  readonly height: number;
}

interface LockGeometries {
  readonly plate: THREE.ExtrudeGeometry;
  readonly cylinder: THREE.CylinderGeometry;
  readonly lever: THREE.ExtrudeGeometry;
  readonly fastener: THREE.CylinderGeometry;
  readonly height: number;
}

@Component({
  selector: 'app-window-preview-3d',
  standalone: true,
  templateUrl: './window-preview-3d.component.html',
  styleUrl: './window-preview-3d.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WindowPreview3dComponent {
  readonly width = input<number>(DEFAULT_WIDTH_MM);
  readonly height = input<number>(DEFAULT_HEIGHT_MM);
  readonly frameColor = input<string>(DEFAULT_FRAME_COLOR);
  readonly glassType = input<string>(DEFAULT_GLASS_TYPE);
  readonly frontSashOpen = model<number>(0);
  readonly backSashOpen = model<number>(0);

  private readonly containerRef = viewChild.required<ElementRef<HTMLDivElement>>('container');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);
  private readonly rendererFactory = inject(WEBGL_RENDERER_FACTORY);
  private readonly environmentFactory = inject(SCENE_ENVIRONMENT_FACTORY);

  protected readonly unavailable = signal(false);

  private container: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private environmentHandle: SceneEnvironmentHandle | null = null;
  private windowGroup: THREE.Group | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  private frameMaterial: THREE.MeshPhysicalMaterial | null = null;
  private mullionMaterial: THREE.MeshPhysicalMaterial | null = null;
  private glassMaterial: THREE.MeshPhysicalMaterial | null = null;
  private handleMaterial: THREE.MeshStandardMaterial | null = null;
  private hardwareAccentMaterial: THREE.MeshStandardMaterial | null = null;
  private sealMaterial: THREE.MeshStandardMaterial | null = null;

  private initialized = false;
  private hasInitialFraming = false;
  private hasCustomZoom = false;
  private isUpdatingControls = false;
  private isFramingCamera = false;
  private renderPending = false;
  private controlsDamping = false;
  private isPageVisible = true;
  private isInViewport = true;
  private deferredRenderOnVisible = false;
  private animationFrameId: number | null = null;
  private lastViewportWidth = 0;
  private lastViewportHeight = 0;
  private lastDevicePixelRatio = 0;
  private baselineFitDistance: number | null = null;
  private lastKnownCameraDistance: number | null = null;
  private currentWidthM = DEFAULT_WIDTH_MM / 1000;
  private currentHeightM = DEFAULT_HEIGHT_MM / 1000;
  private appliedFramePreset: FrameMaterialPreset | null = null;
  private appliedGlassPreset: GlassMaterialPreset | null = null;

  private sashBackGroup: THREE.Group | null = null;
  private sashFrontGroup: THREE.Group | null = null;
  private closedSashOffsetX = 0;
  private maxSashTravelM = 0;
  private appliedFrontOpen = 0;
  private appliedBackOpen = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly dragPointScratch = new THREE.Vector3();
  private activeSashDrag:
    | {
        readonly mode: 'plane';
        readonly sash: 'front' | 'back';
        readonly pointerId: number;
        readonly plane: THREE.Plane;
        readonly startWorldX: number;
        readonly startOpen: number;
      }
    | {
        readonly mode: 'screen';
        readonly sash: 'front' | 'back';
        readonly pointerId: number;
        readonly startClientX: number;
        readonly startClientY: number;
        readonly axisUnitX: number;
        readonly axisUnitY: number;
        readonly pxPerMetre: number;
        readonly startOpen: number;
      }
    | null = null;

  /** Separate geometry vs persistent material tracking so dimension rebuilds never leak or dispose live materials. */
  private readonly geometryDisposables = new Set<THREE.BufferGeometry>();
  private readonly instancedMeshDisposables = new Set<THREE.InstancedMesh>();
  private readonly materialDisposables = new Set<THREE.Material>();
  private readonly instanceMatrixScratch = new THREE.Matrix4();
  private staticGeometries: StaticGeometries | null = null;
  private widthGeometryCache: WidthGeometries | null = null;
  private heightGeometryCache: HeightGeometries | null = null;
  private handleGeometryCache: HandleProfileGeometries | null = null;
  private lockGeometryCache: LockProfileGeometries | null = null;
  private paneGeometryCache: PaneGeometryCache | null = null;

  private readonly handleControlsChange = (): void => {
    if (this.isUpdatingControls || this.isFramingCamera || untracked(this.unavailable)) {
      return;
    }

    this.updateCustomZoomState();
    this.controlsDamping = true;
    this.requestRender();
  };

  private readonly handleAnimationFrame = (): void => {
    this.animationFrameId = null;

    if (!this.renderer || !this.scene || !this.camera || untracked(this.unavailable)) {
      this.renderPending = false;
      this.controlsDamping = false;
      this.deferredRenderOnVisible = false;
      return;
    }

    if (!this.isPreviewVisible()) {
      if (this.renderPending || this.controlsDamping) {
        this.deferredRenderOnVisible = true;
      }
      return;
    }

    const shouldRender = this.renderPending;
    this.renderPending = false;

    let moved = false;
    if (this.controls && this.controls.enabled && this.controlsDamping) {
      this.isUpdatingControls = true;
      try {
        moved = this.controls.update();
      } finally {
        this.isUpdatingControls = false;
      }
      if (moved) {
        this.updateCustomZoomState();
      }
      this.controlsDamping = moved;
    }

    if (shouldRender || moved) {
      this.render();
    }

    if (moved || this.renderPending) {
      this.scheduleAnimationFrame();
    }
  };

  private readonly handleVisibilityChange = (): void => {
    this.isPageVisible = typeof document === 'undefined' ? true : !document.hidden;
    if (!this.isPageVisible) {
      this.pauseForVisibility();
    } else {
      this.resumeIfVisible();
    }
  };

  private readonly handleIntersection = (entries: IntersectionObserverEntry[]): void => {
    const latestEntry = entries[entries.length - 1];
    if (!latestEntry) {
      return;
    }

    const wasInViewport = this.isInViewport;
    this.isInViewport = latestEntry.isIntersecting;

    if (!this.isInViewport) {
      this.pauseForVisibility();
    } else if (!wasInViewport) {
      this.resumeIfVisible();
    }
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.activeSashDrag !== null) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (
      event.button !== 0 ||
      untracked(this.unavailable) ||
      !this.canvas ||
      !this.camera ||
      !this.sashFrontGroup ||
      !this.sashBackGroup ||
      !this.controls
    ) {
      return;
    }

    const hit = this.raycastSashTarget(event);
    if (!hit) {
      return;
    }

    const dragSession = this.createSashDragSession(event, hit);
    if (!dragSession) {
      return;
    }

    this.activeSashDrag = dragSession;
    this.controls.enabled = false;
    event.preventDefault();
    event.stopPropagation();
    this.canvas.setPointerCapture?.(event.pointerId);
    this.updateCanvasCursor(true, true);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (untracked(this.unavailable) || !this.canvas || !this.camera) {
      return;
    }

    const drag = this.activeSashDrag;
    if (drag) {
      if (event.pointerId !== drag.pointerId) {
        event.stopPropagation();
        return;
      }

      event.stopPropagation();
      if (this.maxSashTravelM <= 0) {
        return;
      }

      const deltaX = this.computeDragDeltaX(event, drag);
      if (deltaX === null) {
        return;
      }

      const rawOpen =
        drag.sash === 'front'
          ? drag.startOpen - deltaX / this.maxSashTravelM
          : drag.startOpen + deltaX / this.maxSashTravelM;
      this.setInteractiveSashOpen(drag.sash, rawOpen);
      return;
    }

    if (event.buttons !== 0) {
      this.updateCanvasCursor(false, false);
      return;
    }

    const hovered = this.raycastSashTarget(event) !== null;
    this.updateCanvasCursor(hovered, false);
  };

  private readonly handlePointerEnd = (event: PointerEvent): void => {
    if (!this.activeSashDrag) {
      return;
    }

    event.stopPropagation();
    if (event.pointerId !== this.activeSashDrag.pointerId) {
      return;
    }

    this.cancelActiveSashDrag();
    this.updateCanvasCursor(false, false);
  };

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.unavailable.set(true);
    this.cancelActiveSashDrag();
    this.updateCanvasCursor(false, false);
    this.stopAnimationLoop();
    if (this.controls) {
      this.controls.enabled = false;
    }
  };

  private readonly handleContextRestored = (): void => {
    this.unavailable.set(false);
    try {
      this.initEnvironment();
    } catch {
      this.unavailable.set(true);
      this.dispose();
      return;
    }

    if (this.controls) {
      this.controls.enabled = true;
    }
    if (!this.handleResize(true)) {
      this.render();
    }
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.dispose());
    afterNextRender(() => this.initThree());

    effect(() => {
      const rawWidth = this.width();
      const rawHeight = this.height();

      if (!this.initialized) {
        return;
      }

      const nextWidthM =
        this.clampMm(rawWidth, MIN_WIDTH_MM, MAX_WIDTH_MM, DEFAULT_WIDTH_MM) / 1000;
      const nextHeightM =
        this.clampMm(rawHeight, MIN_HEIGHT_MM, MAX_HEIGHT_MM, DEFAULT_HEIGHT_MM) / 1000;
      if (nextWidthM === this.currentWidthM && nextHeightM === this.currentHeightM) {
        return;
      }

      this.rebuildWindowGeometry();
      if (this.hasInitialFraming) {
        this.updateCameraFraming(false);
      }
      this.requestRender();
    });

    effect(() => {
      const color = this.frameColor();

      if (!this.initialized) {
        return;
      }

      if (this.applyFrameColor(color)) {
        this.requestRender();
      }
    });

    effect(() => {
      const glass = this.glassType();

      if (!this.initialized) {
        return;
      }

      if (this.applyGlassType(glass)) {
        this.requestRender();
      }
    });

    effect(() => {
      const rawFront = this.frontSashOpen();
      const rawBack = this.backSashOpen();

      if (!this.initialized) {
        return;
      }

      if (this.syncSashOpenState(rawFront, rawBack, false)) {
        this.requestRender();
      }
    });
  }

  private initThree(): void {
    const canvas = this.canvasRef().nativeElement;
    this.container = this.containerRef().nativeElement;
    this.canvas = canvas;

    try {
      this.renderer = this.rendererFactory(canvas);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(BACKGROUND_COLOR);
      this.initEnvironment();

      this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, CAMERA_NEAR, CAMERA_FAR);
      this.initControls(canvas);

      this.addLights();
      this.initMaterials();

      const group = new THREE.Group();
      group.name = 'window';
      this.windowGroup = group;
      this.scene.add(group);

      this.rebuildWindowGeometry();

      canvas.addEventListener('webglcontextlost', this.handleContextLost);
      canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
      canvas.addEventListener('pointerdown', this.handlePointerDown, true);
      canvas.addEventListener('pointermove', this.handlePointerMove, true);
      canvas.addEventListener('pointerup', this.handlePointerEnd, true);
      canvas.addEventListener('pointercancel', this.handlePointerEnd, true);
      canvas.addEventListener('lostpointercapture', this.handlePointerEnd);

      this.isPageVisible = typeof document === 'undefined' ? true : !document.hidden;
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
      }

      if (typeof IntersectionObserver !== 'undefined') {
        this.intersectionObserver = new IntersectionObserver(this.handleIntersection, {
          threshold: 0,
        });
        this.intersectionObserver.observe(this.container);
      }

      this.resizeObserver = new ResizeObserver(() => this.handleResize(false));
      this.resizeObserver.observe(this.container);
      this.handleResize(true);

      this.initialized = true;
    } catch {
      this.unavailable.set(true);
      this.dispose();
    }
  }

  private initEnvironment(): void {
    if (!this.renderer || !this.scene) {
      return;
    }

    this.scene.environment = null;
    this.environmentHandle?.dispose();
    this.environmentHandle = null;

    const handle = this.environmentFactory(this.renderer);
    this.environmentHandle = handle;
    this.scene.environment = handle.texture;
    this.scene.environmentIntensity = ENVIRONMENT_INTENSITY;
  }

  private initControls(canvas: HTMLCanvasElement): void {
    if (!this.camera || this.controls) {
      return;
    }

    const controls = new OrbitControls(this.camera, canvas);
    controls.target.set(0, 0, 0);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.enableDamping = true;
    controls.dampingFactor = CONTROLS_DAMPING_FACTOR;
    controls.minPolarAngle = CAMERA_MIN_POLAR_RAD;
    controls.maxPolarAngle = CAMERA_MAX_POLAR_RAD;
    controls.addEventListener('change', this.handleControlsChange);
    this.controls = controls;
  }

  private addLights(): void {
    if (!this.scene) {
      return;
    }

    const hemisphere = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.45);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(2.5, 3.2, 4);

    const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.65);
    fillLight.position.set(-3, 1.5, -2.5);

    this.scene.add(hemisphere, keyLight, fillLight);
  }

  private initMaterials(): void {
    this.frameMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        reflectivity: 0.6,
      }),
    );
    this.mullionMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        reflectivity: 0.65,
      }),
    );
    this.glassMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        metalness: 0,
        transparent: true,
        ior: 1.52,
        specularIntensity: 1,
        depthWrite: false,
      }),
    );
    this.handleMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: HANDLE_COLOR,
        metalness: 0.92,
        roughness: 0.18,
        envMapIntensity: 1.45,
      }),
    );
    this.hardwareAccentMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: HARDWARE_ACCENT_COLOR,
        metalness: 0.82,
        roughness: 0.28,
        envMapIntensity: 1.2,
      }),
    );
    this.sealMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: SEAL_COLOR,
        metalness: 0.04,
        roughness: 0.78,
        envMapIntensity: 0.35,
      }),
    );

    this.applyFrameColor(this.frameColor());
    this.applyGlassType(this.glassType());
  }

  private applyFrameColor(frameColor: string): boolean {
    if (!this.frameMaterial || !this.mullionMaterial) {
      return false;
    }

    const preset = FRAME_PRESETS.get(frameColor) ?? FRAME_PRESETS.get(DEFAULT_FRAME_COLOR)!;
    if (this.appliedFramePreset === preset) {
      return false;
    }

    this.appliedFramePreset = preset;
    this.frameMaterial.color.setHex(preset.color);
    this.frameMaterial.metalness = preset.metalness;
    this.frameMaterial.roughness = preset.roughness;
    this.frameMaterial.clearcoat = preset.clearcoat;
    this.frameMaterial.clearcoatRoughness = preset.clearcoatRoughness;
    this.frameMaterial.envMapIntensity = preset.envMapIntensity;

    this.mullionMaterial.color.setHex(preset.mullionColor);
    this.mullionMaterial.metalness = preset.mullionMetalness;
    this.mullionMaterial.roughness = preset.mullionRoughness;
    this.mullionMaterial.clearcoat = preset.mullionClearcoat;
    this.mullionMaterial.clearcoatRoughness = preset.mullionClearcoatRoughness;
    this.mullionMaterial.envMapIntensity = preset.mullionEnvMapIntensity;
    return true;
  }

  private applyGlassType(glassType: string): boolean {
    if (!this.glassMaterial) {
      return false;
    }

    const preset = GLASS_PRESETS.get(glassType) ?? GLASS_PRESETS.get(DEFAULT_GLASS_TYPE)!;
    if (this.appliedGlassPreset === preset) {
      return false;
    }

    this.appliedGlassPreset = preset;
    this.glassMaterial.color.setHex(preset.color);
    this.glassMaterial.opacity = preset.opacity;
    this.glassMaterial.roughness = preset.roughness;
    this.glassMaterial.clearcoat = preset.clearcoat;
    this.glassMaterial.clearcoatRoughness = preset.clearcoatRoughness;
    this.glassMaterial.reflectivity = preset.reflectivity;
    this.glassMaterial.envMapIntensity = preset.envMapIntensity;
    return true;
  }

  /**
   * Two-panel sliding window assembly centred on the origin:
   * outer frame with bevelled perimeter trims, corner joints and jamb reveals,
   * dual top/bottom tracks with steel runners and drainage slots,
   * overlapping front/back sashes with glazing beads, EPDM gaskets, corner joints,
   * central meeting-stile interlock with weatherseal, metallic pull handles and sash lock.
   */
  private rebuildWindowGeometry(): void {
    if (
      !this.windowGroup ||
      !this.frameMaterial ||
      !this.mullionMaterial ||
      !this.glassMaterial ||
      !this.handleMaterial ||
      !this.hardwareAccentMaterial ||
      !this.sealMaterial
    ) {
      return;
    }

    this.clearWindowAssembly();

    const widthM = this.clampMm(this.width(), MIN_WIDTH_MM, MAX_WIDTH_MM, DEFAULT_WIDTH_MM) / 1000;
    const heightM =
      this.clampMm(this.height(), MIN_HEIGHT_MM, MAX_HEIGHT_MM, DEFAULT_HEIGHT_MM) / 1000;
    this.currentWidthM = widthM;
    this.currentHeightM = heightM;

    const innerWidth = widthM - FRAME_PROFILE * 2;
    const innerHeight = heightM - FRAME_PROFILE * 2;
    const trackSpan = innerWidth - JAMB_REVEAL_WIDTH * 2;
    const sashWidth = (trackSpan + MEETING_STILE_OVERLAP) / 2;
    const sashHeight = innerHeight - TRACK_BASE_HEIGHT * 2;
    const interlockHeight = sashHeight - (TRACK_RIB_HEIGHT + INTERLOCK_RIB_CLEARANCE) * 2;
    const paneWidth = sashWidth - SASH_PROFILE * 2;
    const paneHeight = sashHeight - SASH_PROFILE * 2;
    const beadHorizontalSpan = paneWidth - SASH_BEAD_SIZE * 2;
    const gasketVerticalSpan = paneHeight - SASH_BEAD_SIZE * 2 - GASKET_THICKNESS * 2;
    const handleHeight = Math.min(0.15, Math.max(0.055, paneHeight * 0.34));
    const lockHeight = Math.min(0.068, Math.max(0.036, paneHeight * 0.22));

    const staticGeoms = this.ensureStaticGeometries();
    const widthGeoms = this.ensureWidthGeometries({
      widthM,
      innerWidth,
      trackSpan,
      sashWidth,
      beadHorizontalSpan,
    });
    const heightGeoms = this.ensureHeightGeometries({
      heightM,
      innerHeight,
      interlockHeight,
      paneHeight,
      gasketVerticalSpan,
    });
    const handleProfileGeoms = this.ensureHandleProfileGeometries(handleHeight);
    const lockProfileGeoms = this.ensureLockProfileGeometries(lockHeight);
    const paneGeometry = this.ensurePaneGeometry(widthM, heightM, paneWidth, paneHeight);

    this.buildOuterFrame(
      this.windowGroup,
      widthM,
      heightM,
      innerWidth,
      innerHeight,
      staticGeoms,
      widthGeoms,
      heightGeoms,
    );
    this.buildSlidingTracks(this.windowGroup, trackSpan, innerHeight, staticGeoms, widthGeoms);

    const sashGeometries: SashGeometries = {
      rail: widthGeoms.sashRail,
      stile: heightGeoms.sashStile,
      cornerJoint: staticGeoms.sashCornerJoint,
      beadHorizontal: widthGeoms.sashBeadHorizontal,
      beadVertical: heightGeoms.sashBeadVertical,
      gasketHorizontal: widthGeoms.sashGasketHorizontal,
      gasketVertical: heightGeoms.sashGasketVertical,
      pane: paneGeometry,
    };

    const handleGeometries: HandleGeometries = {
      plate: handleProfileGeoms.plate,
      standoff: staticGeoms.handleStandoff,
      grip: handleProfileGeoms.grip,
      inlay: handleProfileGeoms.inlay,
      fastener: staticGeoms.fastener,
      height: handleProfileGeoms.height,
    };

    const lockGeometries: LockGeometries = {
      plate: lockProfileGeoms.plate,
      cylinder: staticGeoms.lockCylinder,
      lever: lockProfileGeoms.lever,
      fastener: staticGeoms.fastener,
      height: lockProfileGeoms.height,
    };

    const sashOffsetX = (trackSpan - sashWidth) / 2;

    const sashBack = this.buildSlidingSash({
      name: 'sash-back',
      x: -sashOffsetX,
      z: -TRACK_OFFSET_Z,
      sashWidth,
      sashHeight,
      handleSide: -1,
      sashGeometries,
      handleGeometries,
    });
    const backStileX = sashWidth / 2 - SASH_PROFILE / 2;
    const lockKeeper = new THREE.Mesh(lockProfileGeoms.keeper, this.hardwareAccentMaterial);
    lockKeeper.name = 'lock-keeper';
    lockKeeper.position.set(backStileX - 0.0105, 0, SASH_DEPTH / 2 + LOCK_KEEPER_DEPTH / 2);
    sashBack.add(lockKeeper);
    this.buildMeetingStile(sashBack, sashOffsetX, interlockHeight, staticGeoms, heightGeoms);

    const sashFront = this.buildSlidingSash({
      name: 'sash-front',
      x: sashOffsetX,
      z: TRACK_OFFSET_Z,
      sashWidth,
      sashHeight,
      handleSide: 1,
      sashGeometries,
      handleGeometries,
    });
    const frontLock = this.buildLockMechanism(lockGeometries);
    frontLock.position.set(-(sashWidth / 2 - SASH_PROFILE / 2), 0, SASH_DEPTH / 2);
    sashFront.add(frontLock);

    this.closedSashOffsetX = sashOffsetX;
    this.maxSashTravelM = Math.max(0, trackSpan - sashWidth - SASH_HANDLE_CLEARANCE);
    this.sashBackGroup = sashBack;
    this.sashFrontGroup = sashFront;
    this.windowGroup.add(sashBack, sashFront);
    this.syncSashOpenState(this.frontSashOpen(), this.backSashOpen(), true);
  }

  private ensureStaticGeometries(): StaticGeometries {
    if (this.staticGeometries) {
      return this.staticGeometries;
    }

    this.staticGeometries = {
      frameCornerJoint: this.createBevelledProfileGeometry(
        FRAME_CORNER_SIZE,
        FRAME_CORNER_SIZE,
        FRAME_CORNER_DEPTH,
        0.0025,
        FRAME_CORNER_CHAMFER,
      ),
      trackDrainSlot: this.trackGeometry(
        new THREE.BoxGeometry(TRACK_DRAIN_WIDTH, TRACK_DRAIN_HEIGHT, TRACK_DRAIN_DEPTH),
      ),
      meetingStileCap: this.createBevelledProfileGeometry(
        INTERLOCK_CAP_WIDTH,
        INTERLOCK_CAP_HEIGHT,
        INTERLOCK_CAP_DEPTH,
        0.0015,
        0.001,
      ),
      sashCornerJoint: this.createBevelledProfileGeometry(
        SASH_CORNER_SIZE,
        SASH_CORNER_SIZE,
        SASH_CORNER_DEPTH,
        0.002,
        SASH_CORNER_CHAMFER,
      ),
      fastener: this.createZAlignedCylinderGeometry(
        FASTENER_RADIUS,
        FASTENER_RADIUS,
        FASTENER_DEPTH,
        12,
      ),
      handleStandoff: this.createZAlignedCylinderGeometry(
        HANDLE_STAND_RADIUS_TOP,
        HANDLE_STAND_RADIUS_BASE,
        HANDLE_STAND_DEPTH,
        14,
      ),
      lockCylinder: this.createZAlignedCylinderGeometry(
        LOCK_CYLINDER_RADIUS,
        LOCK_CYLINDER_RADIUS + 0.0008,
        LOCK_CYLINDER_DEPTH,
        14,
      ),
    };
    return this.staticGeometries;
  }

  private ensureWidthGeometries(options: {
    readonly widthM: number;
    readonly innerWidth: number;
    readonly trackSpan: number;
    readonly sashWidth: number;
    readonly beadHorizontalSpan: number;
  }): WidthGeometries {
    const existing = this.widthGeometryCache;
    if (existing && existing.widthM === options.widthM) {
      return existing;
    }

    if (existing) {
      this.releaseGeometries([
        existing.frameHorizontal,
        existing.frameBevelHorizontal,
        existing.frameInnerLipHorizontal,
        existing.trackBase,
        existing.trackRib,
        existing.trackRunner,
        existing.sashRail,
        existing.sashBeadHorizontal,
        existing.sashGasketHorizontal,
      ]);
      this.widthGeometryCache = null;
    }

    this.widthGeometryCache = {
      widthM: options.widthM,
      frameHorizontal: this.trackGeometry(
        new THREE.BoxGeometry(options.widthM, FRAME_PROFILE, FRAME_DEPTH),
      ),
      frameBevelHorizontal: this.createBevelledProfileGeometry(
        options.widthM - FRAME_CORNER_INSET * 2,
        FRAME_BEVEL_FACE,
        FRAME_BEVEL_DEPTH,
        0.002,
        FRAME_BEVEL_CHAMFER,
      ),
      frameInnerLipHorizontal: this.trackGeometry(
        new THREE.BoxGeometry(
          options.innerWidth - FRAME_INNER_LIP_SIZE * 2,
          FRAME_INNER_LIP_SIZE,
          FRAME_INNER_LIP_DEPTH,
        ),
      ),
      trackBase: this.trackGeometry(
        new THREE.BoxGeometry(options.trackSpan, TRACK_BASE_HEIGHT, TRACK_BASE_DEPTH),
      ),
      trackRib: this.trackGeometry(
        new THREE.BoxGeometry(options.trackSpan, TRACK_RIB_HEIGHT, TRACK_RIB_THICKNESS),
      ),
      trackRunner: this.trackGeometry(
        new THREE.BoxGeometry(options.trackSpan, TRACK_RUNNER_HEIGHT, TRACK_RUNNER_THICKNESS),
      ),
      sashRail: this.trackGeometry(
        new THREE.BoxGeometry(options.sashWidth, SASH_PROFILE, SASH_DEPTH),
      ),
      sashBeadHorizontal: this.createBevelledProfileGeometry(
        options.beadHorizontalSpan,
        SASH_BEAD_SIZE,
        SASH_BEAD_DEPTH,
        0.001,
        SASH_BEAD_CHAMFER,
      ),
      sashGasketHorizontal: this.trackGeometry(
        new THREE.BoxGeometry(options.beadHorizontalSpan, GASKET_THICKNESS, GASKET_DEPTH),
      ),
    };
    return this.widthGeometryCache;
  }

  private ensureHeightGeometries(options: {
    readonly heightM: number;
    readonly innerHeight: number;
    readonly interlockHeight: number;
    readonly paneHeight: number;
    readonly gasketVerticalSpan: number;
  }): HeightGeometries {
    const existing = this.heightGeometryCache;
    if (existing && existing.heightM === options.heightM) {
      return existing;
    }

    if (existing) {
      this.releaseGeometries([
        existing.frameVertical,
        existing.frameJambReveal,
        existing.frameBevelVertical,
        existing.frameInnerLipVertical,
        existing.meetingStile,
        existing.meetingStileSeal,
        existing.sashStile,
        existing.sashBeadVertical,
        existing.sashGasketVertical,
      ]);
      this.heightGeometryCache = null;
    }

    this.heightGeometryCache = {
      heightM: options.heightM,
      frameVertical: this.trackGeometry(
        new THREE.BoxGeometry(FRAME_PROFILE, options.innerHeight, FRAME_DEPTH),
      ),
      frameJambReveal: this.trackGeometry(
        new THREE.BoxGeometry(JAMB_REVEAL_WIDTH, options.innerHeight, JAMB_REVEAL_DEPTH),
      ),
      frameBevelVertical: this.createBevelledProfileGeometry(
        FRAME_BEVEL_FACE,
        options.heightM - FRAME_CORNER_INSET * 2,
        FRAME_BEVEL_DEPTH,
        0.002,
        FRAME_BEVEL_CHAMFER,
      ),
      frameInnerLipVertical: this.trackGeometry(
        new THREE.BoxGeometry(FRAME_INNER_LIP_SIZE, options.innerHeight, FRAME_INNER_LIP_DEPTH),
      ),
      meetingStile: this.trackGeometry(
        new THREE.BoxGeometry(INTERLOCK_WIDTH, options.interlockHeight, INTERLOCK_DEPTH),
      ),
      meetingStileSeal: this.trackGeometry(
        new THREE.BoxGeometry(INTERLOCK_SEAL_WIDTH, options.interlockHeight, INTERLOCK_SEAL_DEPTH),
      ),
      sashStile: this.trackGeometry(
        new THREE.BoxGeometry(SASH_PROFILE, options.paneHeight, SASH_DEPTH),
      ),
      sashBeadVertical: this.createBevelledProfileGeometry(
        SASH_BEAD_SIZE,
        options.paneHeight,
        SASH_BEAD_DEPTH,
        0.001,
        SASH_BEAD_CHAMFER,
      ),
      sashGasketVertical: this.trackGeometry(
        new THREE.BoxGeometry(GASKET_THICKNESS, options.gasketVerticalSpan, GASKET_DEPTH),
      ),
    };
    return this.heightGeometryCache;
  }

  private ensureHandleProfileGeometries(handleHeight: number): HandleProfileGeometries {
    const existing = this.handleGeometryCache;
    if (existing && existing.height === handleHeight) {
      return existing;
    }

    if (existing) {
      this.releaseGeometries([existing.plate, existing.grip, existing.inlay]);
      this.handleGeometryCache = null;
    }

    this.handleGeometryCache = {
      height: handleHeight,
      plate: this.createBevelledProfileGeometry(
        HANDLE_PLATE_WIDTH,
        handleHeight,
        HANDLE_PLATE_DEPTH,
        0.003,
        HANDLE_PLATE_BEVEL,
      ),
      grip: this.createBevelledProfileGeometry(
        HANDLE_GRIP_WIDTH,
        handleHeight * 0.72,
        HANDLE_GRIP_DEPTH,
        0.003,
        HANDLE_GRIP_BEVEL,
      ),
      inlay: this.trackGeometry(
        new THREE.BoxGeometry(HANDLE_INLAY_WIDTH, handleHeight * 0.46, HANDLE_INLAY_DEPTH),
      ),
    };
    return this.handleGeometryCache;
  }

  private ensureLockProfileGeometries(lockHeight: number): LockProfileGeometries {
    const existing = this.lockGeometryCache;
    if (existing && existing.height === lockHeight) {
      return existing;
    }

    if (existing) {
      this.releaseGeometries([existing.plate, existing.lever, existing.keeper]);
      this.lockGeometryCache = null;
    }

    this.lockGeometryCache = {
      height: lockHeight,
      plate: this.createBevelledProfileGeometry(
        LOCK_PLATE_WIDTH,
        lockHeight,
        LOCK_PLATE_DEPTH,
        0.003,
        LOCK_PLATE_BEVEL,
      ),
      lever: this.createBevelledProfileGeometry(
        LOCK_LEVER_WIDTH,
        lockHeight * 0.62,
        LOCK_LEVER_DEPTH,
        0.002,
        LOCK_LEVER_BEVEL,
      ),
      keeper: this.createBevelledProfileGeometry(
        LOCK_KEEPER_WIDTH,
        lockHeight * 0.56,
        LOCK_KEEPER_DEPTH,
        0.001,
        LOCK_KEEPER_BEVEL,
      ),
    };
    return this.lockGeometryCache;
  }

  private ensurePaneGeometry(
    widthM: number,
    heightM: number,
    paneWidth: number,
    paneHeight: number,
  ): THREE.BoxGeometry {
    const existing = this.paneGeometryCache;
    if (existing && existing.widthM === widthM && existing.heightM === heightM) {
      return existing.pane;
    }

    if (existing) {
      this.releaseGeometries([existing.pane]);
      this.paneGeometryCache = null;
    }

    const pane = this.trackGeometry(new THREE.BoxGeometry(paneWidth, paneHeight, GLASS_THICKNESS));
    this.paneGeometryCache = { widthM, heightM, pane };
    return pane;
  }

  private createBevelledProfileGeometry(
    width: number,
    height: number,
    depth: number,
    radius: number,
    bevel: number,
  ): THREE.ExtrudeGeometry {
    const innerW = Math.max(0.001, width - bevel * 2);
    const innerH = Math.max(0.001, height - bevel * 2);
    const extrudeDepth = Math.max(0.0005, depth - bevel * 2);
    const r = Math.min(radius, innerW * 0.45, innerH * 0.45);
    const hw = innerW / 2;
    const hh = innerH / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
      curveSegments: 2,
    });
    geometry.center();
    geometry.computeBoundingBox();
    return this.trackGeometry(geometry);
  }

  private createZAlignedCylinderGeometry(
    radiusTop: number,
    radiusBottom: number,
    length: number,
    radialSegments: number,
  ): THREE.CylinderGeometry {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments);
    geometry.rotateX(Math.PI / 2);
    geometry.computeBoundingBox();
    return this.trackGeometry(geometry);
  }

  private createInstancedTranslations(
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    positions: ReadonlyArray<readonly [number, number, number]>,
  ): THREE.InstancedMesh {
    const instancedMesh = new THREE.InstancedMesh(geometry, material, positions.length);
    instancedMesh.name = name;

    for (let i = 0; i < positions.length; i += 1) {
      const [x, y, z] = positions[i];
      this.instanceMatrixScratch.makeTranslation(x, y, z);
      instancedMesh.setMatrixAt(i, this.instanceMatrixScratch);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    instancedMesh.computeBoundingBox();
    instancedMesh.computeBoundingSphere();
    this.instancedMeshDisposables.add(instancedMesh);
    return instancedMesh;
  }

  private buildOuterFrame(
    parent: THREE.Group,
    widthM: number,
    heightM: number,
    innerWidth: number,
    innerHeight: number,
    staticGeoms: StaticGeometries,
    widthGeoms: WidthGeometries,
    heightGeoms: HeightGeometries,
  ): void {
    if (!this.frameMaterial || !this.mullionMaterial) {
      return;
    }

    const frameY = heightM / 2 - FRAME_PROFILE / 2;
    const frameX = widthM / 2 - FRAME_PROFILE / 2;
    const revealX = innerWidth / 2 - JAMB_REVEAL_WIDTH / 2;
    const innerLipY = innerHeight / 2 - FRAME_INNER_LIP_SIZE / 2;
    const innerLipX = innerWidth / 2 - FRAME_INNER_LIP_SIZE / 2;

    parent.add(
      this.createInstancedTranslations('frame-horizontal', widthGeoms.frameHorizontal, this.frameMaterial, [
        [0, frameY, 0],
        [0, -frameY, 0],
      ]),
      this.createInstancedTranslations('frame-vertical', heightGeoms.frameVertical, this.frameMaterial, [
        [frameX, 0, 0],
        [-frameX, 0, 0],
      ]),
      this.createInstancedTranslations(
        'frame-jamb-reveal',
        heightGeoms.frameJambReveal,
        this.mullionMaterial,
        [
          [revealX, 0, 0],
          [-revealX, 0, 0],
        ],
      ),
    );

    const bevelHorizPositions: Array<readonly [number, number, number]> = [];
    const bevelVertPositions: Array<readonly [number, number, number]> = [];
    const cornerPositions: Array<readonly [number, number, number]> = [];
    const lipHorizPositions: Array<readonly [number, number, number]> = [];
    const lipVertPositions: Array<readonly [number, number, number]> = [];

    for (const zSign of [1, -1]) {
      const bevelZ = zSign * FRAME_BEVEL_OFFSET_Z;
      const cornerZ = zSign * FRAME_CORNER_OFFSET_Z;
      const lipZ = zSign * FRAME_INNER_LIP_OFFSET_Z;

      for (const y of [frameY, -frameY]) {
        bevelHorizPositions.push([0, y, bevelZ]);
      }
      for (const x of [frameX, -frameX]) {
        bevelVertPositions.push([x, 0, bevelZ]);
      }
      for (const x of [frameX, -frameX]) {
        for (const y of [frameY, -frameY]) {
          cornerPositions.push([x, y, cornerZ]);
        }
      }
      for (const y of [innerLipY, -innerLipY]) {
        lipHorizPositions.push([0, y, lipZ]);
      }
      for (const x of [innerLipX, -innerLipX]) {
        lipVertPositions.push([x, 0, lipZ]);
      }
    }

    parent.add(
      this.createInstancedTranslations(
        'frame-bevel-horizontal',
        widthGeoms.frameBevelHorizontal,
        this.frameMaterial,
        bevelHorizPositions,
      ),
      this.createInstancedTranslations(
        'frame-bevel-vertical',
        heightGeoms.frameBevelVertical,
        this.frameMaterial,
        bevelVertPositions,
      ),
      this.createInstancedTranslations(
        'frame-corner-joint',
        staticGeoms.frameCornerJoint,
        this.mullionMaterial,
        cornerPositions,
      ),
      this.createInstancedTranslations(
        'frame-inner-lip',
        widthGeoms.frameInnerLipHorizontal,
        this.mullionMaterial,
        lipHorizPositions,
      ),
      this.createInstancedTranslations(
        'frame-inner-lip',
        heightGeoms.frameInnerLipVertical,
        this.mullionMaterial,
        lipVertPositions,
      ),
    );
  }

  private buildSlidingTracks(
    parent: THREE.Group,
    trackSpan: number,
    innerHeight: number,
    staticGeoms: StaticGeometries,
    widthGeoms: WidthGeometries,
  ): void {
    if (!this.mullionMaterial || !this.handleMaterial || !this.sealMaterial) {
      return;
    }

    const trackConfigs: ReadonlyArray<{ readonly name: string; readonly direction: 1 | -1 }> = [
      { name: 'track-bottom', direction: 1 },
      { name: 'track-top', direction: -1 },
    ];

    for (const config of trackConfigs) {
      const trackGroup = new THREE.Group();
      trackGroup.name = config.name;

      const edgeY = (-config.direction * innerHeight) / 2;
      const base = new THREE.Mesh(widthGeoms.trackBase, this.mullionMaterial);
      base.name = `${config.name}-base`;
      base.position.set(0, edgeY + config.direction * (TRACK_BASE_HEIGHT / 2), 0);
      trackGroup.add(base);

      const ribY = edgeY + config.direction * (TRACK_BASE_HEIGHT + TRACK_RIB_HEIGHT / 2);
      trackGroup.add(
        this.createInstancedTranslations(`${config.name}-rib`, widthGeoms.trackRib, this.mullionMaterial, [
          [0, ribY, -TRACK_RIB_OUTER_Z],
          [0, ribY, 0],
          [0, ribY, TRACK_RIB_OUTER_Z],
        ]),
      );

      const runnerY = edgeY + config.direction * (TRACK_BASE_HEIGHT + TRACK_RUNNER_HEIGHT / 2);
      trackGroup.add(
        this.createInstancedTranslations(
          `${config.name}-runner`,
          widthGeoms.trackRunner,
          this.handleMaterial,
          [
            [0, runnerY, -TRACK_OFFSET_Z],
            [0, runnerY, TRACK_OFFSET_Z],
          ],
        ),
      );

      if (config.name === 'track-bottom') {
        const drainOffsetX = trackSpan * 0.34;
        const drainY = edgeY + TRACK_BASE_HEIGHT + TRACK_DRAIN_HEIGHT / 2;
        trackGroup.add(
          this.createInstancedTranslations('track-drain-slot', staticGeoms.trackDrainSlot, this.sealMaterial, [
            [-drainOffsetX, drainY, TRACK_DRAIN_Z],
            [drainOffsetX, drainY, TRACK_DRAIN_Z],
          ]),
        );
      }

      parent.add(trackGroup);
    }
  }

  private buildMeetingStile(
    parent: THREE.Group,
    localX: number,
    interlockHeight: number,
    staticGeoms: StaticGeometries,
    heightGeoms: HeightGeometries,
  ): void {
    if (!this.mullionMaterial || !this.sealMaterial || !this.hardwareAccentMaterial) {
      return;
    }

    const localZ = TRACK_OFFSET_Z + INTERLOCK_WORLD_Z;
    const interlock = new THREE.Mesh(heightGeoms.meetingStile, this.mullionMaterial);
    interlock.name = 'meeting-stile';
    interlock.position.set(localX, 0, localZ);
    parent.add(interlock);

    const sealOffsetX = INTERLOCK_WIDTH / 2 + INTERLOCK_SEAL_WIDTH / 2;
    const capOffsetY = interlockHeight / 2 - INTERLOCK_CAP_HEIGHT / 2;
    parent.add(
      this.createInstancedTranslations(
        'meeting-stile-seal',
        heightGeoms.meetingStileSeal,
        this.sealMaterial,
        [
          [localX - sealOffsetX, 0, localZ],
          [localX + sealOffsetX, 0, localZ],
        ],
      ),
      this.createInstancedTranslations(
        'meeting-stile-cap',
        staticGeoms.meetingStileCap,
        this.hardwareAccentMaterial,
        [
          [localX, capOffsetY, localZ],
          [localX, -capOffsetY, localZ],
        ],
      ),
    );
  }

  private buildSlidingSash(options: {
    readonly name: string;
    readonly x: number;
    readonly z: number;
    readonly sashWidth: number;
    readonly sashHeight: number;
    readonly handleSide: 1 | -1;
    readonly sashGeometries: SashGeometries;
    readonly handleGeometries: HandleGeometries;
  }): THREE.Group {
    const sashGroup = new THREE.Group();
    sashGroup.name = options.name;
    sashGroup.position.set(options.x, 0, options.z);

    const railY = options.sashHeight / 2 - SASH_PROFILE / 2;
    const stileX = options.sashWidth / 2 - SASH_PROFILE / 2;
    const paneWidth = options.sashWidth - SASH_PROFILE * 2;
    const paneHeight = options.sashHeight - SASH_PROFILE * 2;
    const beadHorizontalY = paneHeight / 2 - SASH_BEAD_SIZE / 2;
    const beadVerticalX = paneWidth / 2 - SASH_BEAD_SIZE / 2;
    const gasketHorizontalY = paneHeight / 2 - SASH_BEAD_SIZE - GASKET_THICKNESS / 2;
    const gasketVerticalX = paneWidth / 2 - SASH_BEAD_SIZE - GASKET_THICKNESS / 2;

    const cornerPositions: Array<readonly [number, number, number]> = [];
    const beadHorizPositions: Array<readonly [number, number, number]> = [];
    const beadVertPositions: Array<readonly [number, number, number]> = [];

    for (const zSign of [1, -1]) {
      const cornerZ = zSign * SASH_CORNER_OFFSET_Z;
      for (const x of [stileX, -stileX]) {
        for (const y of [railY, -railY]) {
          cornerPositions.push([x, y, cornerZ]);
        }
      }

      const beadZ = zSign * SASH_BEAD_OFFSET_Z;
      for (const y of [beadHorizontalY, -beadHorizontalY]) {
        beadHorizPositions.push([0, y, beadZ]);
      }
      for (const x of [beadVerticalX, -beadVerticalX]) {
        beadVertPositions.push([x, 0, beadZ]);
      }
    }

    sashGroup.add(
      this.createInstancedTranslations('sash-rail', options.sashGeometries.rail, this.frameMaterial!, [
        [0, railY, 0],
        [0, -railY, 0],
      ]),
      this.createInstancedTranslations('sash-stile', options.sashGeometries.stile, this.frameMaterial!, [
        [stileX, 0, 0],
        [-stileX, 0, 0],
      ]),
      this.createInstancedTranslations(
        'sash-corner-joint',
        options.sashGeometries.cornerJoint,
        this.mullionMaterial!,
        cornerPositions,
      ),
      this.createInstancedTranslations(
        'sash-bevel-bead',
        options.sashGeometries.beadHorizontal,
        this.mullionMaterial!,
        beadHorizPositions,
      ),
      this.createInstancedTranslations(
        'sash-bevel-bead',
        options.sashGeometries.beadVertical,
        this.mullionMaterial!,
        beadVertPositions,
      ),
      this.createInstancedTranslations(
        'glazing-gasket',
        options.sashGeometries.gasketHorizontal,
        this.sealMaterial!,
        [
          [0, gasketHorizontalY, 0],
          [0, -gasketHorizontalY, 0],
        ],
      ),
      this.createInstancedTranslations(
        'glazing-gasket',
        options.sashGeometries.gasketVertical,
        this.sealMaterial!,
        [
          [gasketVerticalX, 0, 0],
          [-gasketVerticalX, 0, 0],
        ],
      ),
    );

    const pane = new THREE.Mesh(options.sashGeometries.pane, this.glassMaterial!);
    pane.name = 'glass-pane';
    pane.position.set(0, 0, 0);
    sashGroup.add(pane);

    const handleGroup = this.buildHandle(options.handleGeometries);
    handleGroup.position.set(options.handleSide * stileX, 0, SASH_DEPTH / 2);
    sashGroup.add(handleGroup);

    return sashGroup;
  }

  private buildHandle(geometries: HandleGeometries): THREE.Group {
    const handleGroup = new THREE.Group();
    handleGroup.name = 'sash-handle';

    const plate = new THREE.Mesh(geometries.plate, this.handleMaterial!);
    plate.name = 'handle-plate';
    plate.position.set(0, 0, HANDLE_PLATE_DEPTH / 2);
    handleGroup.add(plate);

    const fastenerY = geometries.height * 0.4;
    const fastenerZ = HANDLE_PLATE_DEPTH + FASTENER_DEPTH * 0.25;
    handleGroup.add(
      this.createInstancedTranslations(
        'handle-fastener',
        geometries.fastener,
        this.hardwareAccentMaterial!,
        [
          [0, fastenerY, fastenerZ],
          [0, -fastenerY, fastenerZ],
        ],
      ),
    );

    const standoffOffsetY = geometries.height * 0.24;
    const standoffZ = HANDLE_PLATE_DEPTH + HANDLE_STAND_DEPTH / 2;
    handleGroup.add(
      this.createInstancedTranslations('handle-standoff', geometries.standoff, this.handleMaterial!, [
        [0, standoffOffsetY, standoffZ],
        [0, -standoffOffsetY, standoffZ],
      ]),
    );

    const gripZ = HANDLE_PLATE_DEPTH + HANDLE_STAND_DEPTH + HANDLE_GRIP_DEPTH / 2;
    const grip = new THREE.Mesh(geometries.grip, this.handleMaterial!);
    grip.name = 'handle-grip';
    grip.position.set(0, 0, gripZ);
    handleGroup.add(grip);

    const inlay = new THREE.Mesh(geometries.inlay, this.hardwareAccentMaterial!);
    inlay.name = 'handle-inlay';
    inlay.position.set(0, 0, HANDLE_PLATE_DEPTH + HANDLE_STAND_DEPTH + HANDLE_GRIP_DEPTH + 0.0003);
    handleGroup.add(inlay);

    return handleGroup;
  }

  private buildLockMechanism(geometries: LockGeometries): THREE.Group {
    const lockGroup = new THREE.Group();
    lockGroup.name = 'sash-lock';

    const plate = new THREE.Mesh(geometries.plate, this.handleMaterial!);
    plate.name = 'lock-plate';
    plate.position.set(0, 0, LOCK_PLATE_DEPTH / 2);
    lockGroup.add(plate);

    const fastenerY = geometries.height * 0.36;
    const fastenerZ = LOCK_PLATE_DEPTH + FASTENER_DEPTH * 0.25;
    lockGroup.add(
      this.createInstancedTranslations(
        'lock-fastener',
        geometries.fastener,
        this.hardwareAccentMaterial!,
        [
          [0, fastenerY, fastenerZ],
          [0, -fastenerY, fastenerZ],
        ],
      ),
    );

    const cylinder = new THREE.Mesh(geometries.cylinder, this.hardwareAccentMaterial!);
    cylinder.name = 'lock-cylinder';
    cylinder.position.set(0, 0, LOCK_PLATE_DEPTH + LOCK_CYLINDER_DEPTH / 2);
    lockGroup.add(cylinder);

    const lever = new THREE.Mesh(geometries.lever, this.handleMaterial!);
    lever.name = 'lock-lever';
    lever.position.set(
      0,
      geometries.height * 0.14,
      LOCK_PLATE_DEPTH + LOCK_CYLINDER_DEPTH + LOCK_LEVER_DEPTH / 2 - 0.0008,
    );
    lever.rotation.z = THREE.MathUtils.degToRad(-18);
    lockGroup.add(lever);

    return lockGroup;
  }

  private clampMm(value: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(value)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, value));
  }

  private handleResize(forceRender: boolean): boolean {
    if (!this.container || !this.camera || !this.renderer) {
      return false;
    }

    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) {
      return false;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (
      !forceRender &&
      width === this.lastViewportWidth &&
      height === this.lastViewportHeight &&
      pixelRatio === this.lastDevicePixelRatio
    ) {
      return false;
    }

    this.lastViewportWidth = width;
    this.lastViewportHeight = height;

    if (pixelRatio !== this.lastDevicePixelRatio || forceRender) {
      this.lastDevicePixelRatio = pixelRatio;
      this.renderer.setPixelRatio(pixelRatio);
    }
    this.renderer.setSize(width, height, false);

    this.camera.aspect = width / height;
    if (!this.hasInitialFraming) {
      this.updateCameraFraming(true);
    } else {
      this.updateCameraOnResize();
    }

    if (forceRender) {
      this.render();
    } else {
      this.requestRender();
    }
    return true;
  }

  protected resetCameraFraming(): void {
    this.updateCameraFraming(true);
    this.requestRender();
  }

  protected resetSashPositions(): void {
    if (this.appliedFrontOpen === 0 && this.appliedBackOpen === 0 && this.frontSashOpen() === 0 && this.backSashOpen() === 0) {
      return;
    }

    this.frontSashOpen.set(0);
    this.backSashOpen.set(0);
    if (this.syncSashOpenState(0, 0, false)) {
      this.requestRender();
    }
  }

  private clampUnit(value: number): number {
    if (!Number.isFinite(value)) {
      return 0;
    }
    return Math.min(1, Math.max(0, value));
  }

  private setInteractiveSashOpen(sash: 'front' | 'back', rawValue: number): void {
    const candidate = this.clampUnit(rawValue);
    if (sash === 'front') {
      const clamped = Math.min(candidate, Math.max(0, 1 - this.appliedBackOpen));
      if (Math.abs(clamped - this.appliedFrontOpen) <= 1e-6 && this.frontSashOpen() === clamped) {
        return;
      }
      this.frontSashOpen.set(clamped);
      if (this.syncSashOpenState(clamped, this.appliedBackOpen, false)) {
        this.requestRender();
      }
      return;
    }

    const clamped = Math.min(candidate, Math.max(0, 1 - this.appliedFrontOpen));
    if (Math.abs(clamped - this.appliedBackOpen) <= 1e-6 && this.backSashOpen() === clamped) {
      return;
    }
    this.backSashOpen.set(clamped);
    if (this.syncSashOpenState(this.appliedFrontOpen, clamped, false)) {
      this.requestRender();
    }
  }

  private syncSashOpenState(rawFront: number, rawBack: number, forceApply: boolean): boolean {
    const candidateFront = this.clampUnit(rawFront);
    const candidateBack = this.clampUnit(rawBack);
    const frontChanged = Math.abs(candidateFront - this.appliedFrontOpen) > 1e-6;
    const backChanged = Math.abs(candidateBack - this.appliedBackOpen) > 1e-6;

    let nextFront = this.appliedFrontOpen;
    let nextBack = this.appliedBackOpen;

    if (frontChanged && !backChanged) {
      nextFront = Math.min(candidateFront, Math.max(0, 1 - nextBack));
    } else if (backChanged && !frontChanged) {
      nextBack = Math.min(candidateBack, Math.max(0, 1 - nextFront));
    } else {
      nextFront = candidateFront;
      nextBack = Math.min(candidateBack, Math.max(0, 1 - nextFront));
    }

    const changed =
      forceApply ||
      Math.abs(nextFront - this.appliedFrontOpen) > 1e-6 ||
      Math.abs(nextBack - this.appliedBackOpen) > 1e-6;

    this.appliedFrontOpen = nextFront;
    this.appliedBackOpen = nextBack;

    untracked(() => {
      if (Math.abs(this.frontSashOpen() - nextFront) > 1e-6) {
        this.frontSashOpen.set(nextFront);
      }
      if (Math.abs(this.backSashOpen() - nextBack) > 1e-6) {
        this.backSashOpen.set(nextBack);
      }
    });

    if (changed) {
      this.applySashPositions();
    }
    return changed;
  }

  private applySashPositions(): void {
    if (this.sashFrontGroup) {
      this.sashFrontGroup.position.x =
        this.closedSashOffsetX - this.appliedFrontOpen * this.maxSashTravelM;
    }
    if (this.sashBackGroup) {
      this.sashBackGroup.position.x =
        -this.closedSashOffsetX + this.appliedBackOpen * this.maxSashTravelM;
    }
    this.windowGroup?.updateMatrixWorld(true);
  }

  private computePointerNdc(event: PointerEvent): boolean {
    if (!this.canvas) {
      return false;
    }

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return false;
    }

    this.pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    return true;
  }

  private raycastSashTarget(
    event: PointerEvent,
  ): { readonly sash: 'front' | 'back'; readonly point: THREE.Vector3 } | null {
    if (!this.camera || !this.sashFrontGroup || !this.sashBackGroup || !this.computePointerNdc(event)) {
      return null;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects([this.sashFrontGroup, this.sashBackGroup], true);
    for (const hit of hits) {
      let current: THREE.Object3D | null = hit.object;
      while (current) {
        if (current === this.sashFrontGroup) {
          return { sash: 'front', point: hit.point.clone() };
        }
        if (current === this.sashBackGroup) {
          return { sash: 'back', point: hit.point.clone() };
        }
        current = current.parent;
      }
    }
    return null;
  }

  private createSashDragSession(
    event: PointerEvent,
    hit: { readonly sash: 'front' | 'back'; readonly point: THREE.Vector3 },
  ): NonNullable<WindowPreview3dComponent['activeSashDrag']> | null {
    if (!this.camera || !this.canvas || !this.computePointerNdc(event)) {
      return null;
    }

    const startOpen = hit.sash === 'front' ? this.appliedFrontOpen : this.appliedBackOpen;
    const toCamY = this.camera.position.y - hit.point.y;
    const toCamZ = this.camera.position.z - hit.point.z;
    const yzLen = Math.hypot(toCamY, toCamZ);
    const planeNormal =
      yzLen > 1e-6
        ? new THREE.Vector3(0, toCamY / yzLen, toCamZ / yzLen)
        : new THREE.Vector3(0, 0, 1);

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const planeDot = Math.abs(this.raycaster.ray.direction.dot(planeNormal));

    if (planeDot >= 0.25) {
      this.dragPlane.setFromNormalAndCoplanarPoint(planeNormal, hit.point);
      const startPoint = this.intersectDragPlane(event, this.dragPlane);
      if (startPoint) {
        return {
          mode: 'plane',
          sash: hit.sash,
          pointerId: event.pointerId,
          plane: this.dragPlane,
          startWorldX: startPoint.x,
          startOpen,
        };
      }
    }

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    const axisStep = 0.05;
    const p0Ndc = hit.point.clone().project(this.camera);
    const p1Ndc = hit.point
      .clone()
      .add(new THREE.Vector3(axisStep, 0, 0))
      .project(this.camera);
    const dxPx = ((p1Ndc.x - p0Ndc.x) * rect.width) / 2;
    const dyPx = (-(p1Ndc.y - p0Ndc.y) * rect.height) / 2;
    const axisLenPx = Math.hypot(dxPx, dyPx);
    const minStablePxPerMetre = Math.max(40, (rect.width * 0.15) / Math.max(0.3, this.currentWidthM));

    return {
      mode: 'screen',
      sash: hit.sash,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      axisUnitX: axisLenPx > 1e-4 ? dxPx / axisLenPx : 0,
      axisUnitY: axisLenPx > 1e-4 ? dyPx / axisLenPx : 0,
      pxPerMetre: Math.max(minStablePxPerMetre, axisLenPx / axisStep),
      startOpen,
    };
  }

  private computeDragDeltaX(
    event: PointerEvent,
    drag: NonNullable<WindowPreview3dComponent['activeSashDrag']>,
  ): number | null {
    if (drag.mode === 'plane') {
      const point = this.intersectDragPlane(event, drag.plane);
      return point ? point.x - drag.startWorldX : null;
    }

    const dxPx = event.clientX - drag.startClientX;
    const dyPx = event.clientY - drag.startClientY;
    return (dxPx * drag.axisUnitX + dyPx * drag.axisUnitY) / drag.pxPerMetre;
  }

  private intersectDragPlane(event: PointerEvent, plane: THREE.Plane): THREE.Vector3 | null {
    if (!this.camera || !this.computePointerNdc(event)) {
      return null;
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (Math.abs(this.raycaster.ray.direction.dot(plane.normal)) < 0.1) {
      return null;
    }

    return this.raycaster.ray.intersectPlane(plane, this.dragPointScratch);
  }

  private cancelActiveSashDrag(): void {
    const drag = this.activeSashDrag;
    this.activeSashDrag = null;
    if (drag && this.canvas) {
      try {
        if (this.canvas.hasPointerCapture?.(drag.pointerId)) {
          this.canvas.releasePointerCapture(drag.pointerId);
        }
      } catch {
        // Ignore release failures if pointer capture was already dropped.
      }
    }
    if (this.controls && !untracked(this.unavailable)) {
      this.controls.enabled = true;
    }
  }

  private updateCanvasCursor(hovering: boolean, dragging: boolean): void {
    if (!this.canvas) {
      return;
    }

    if (dragging) {
      this.canvas.style.cursor = 'grabbing';
    } else if (hovering) {
      this.canvas.style.cursor = 'ew-resize';
    } else {
      this.canvas.style.cursor = '';
    }
  }

  private updateCameraFraming(resetAngle: boolean): void {
    if (!this.camera || this.lastViewportWidth === 0 || this.lastViewportHeight === 0) {
      return;
    }

    const target = this.controls?.target ?? new THREE.Vector3(0, 0, 0);
    const viewDirection = new THREE.Vector3();

    if (resetAngle) {
      viewDirection.copy(CAMERA_DEFAULT_DIRECTION);
      this.hasCustomZoom = false;
    } else {
      viewDirection.subVectors(this.camera.position, target);
      if (viewDirection.lengthSq() < 1e-6) {
        viewDirection.copy(CAMERA_DEFAULT_DIRECTION);
      } else {
        viewDirection.normalize();
      }
    }

    const fitDist = this.fitDistance(this.camera.aspect, viewDirection);
    const minDistance = Math.max(0.35, fitDist * 0.35);
    const maxDistance = Math.max(3.5, fitDist * 3.5);

    let distance = fitDist;
    if (!resetAngle && this.hasCustomZoom && this.baselineFitDistance !== null && this.baselineFitDistance > 0) {
      const currentDistance = this.camera.position.distanceTo(target);
      const zoomRatio = currentDistance / this.baselineFitDistance;
      distance = Math.min(maxDistance, Math.max(minDistance, fitDist * zoomRatio));
    }

    this.baselineFitDistance = fitDist;
    this.lastKnownCameraDistance = distance;
    this.hasInitialFraming = true;

    this.camera.position.copy(target).addScaledVector(viewDirection, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();

    if (this.controls) {
      this.controls.minDistance = minDistance;
      this.controls.maxDistance = maxDistance;
      this.syncControlsWithoutDamping();

      if (resetAngle) {
        this.controls.saveState();
      }
    }
  }

  private updateCameraOnResize(): void {
    if (!this.camera) {
      return;
    }

    const target = this.controls?.target ?? new THREE.Vector3(0, 0, 0);
    const viewDirection = new THREE.Vector3().subVectors(this.camera.position, target);
    const currentDistance = viewDirection.length();
    if (currentDistance < 1e-3) {
      viewDirection.copy(CAMERA_DEFAULT_DIRECTION);
    } else {
      viewDirection.divideScalar(currentDistance);
    }

    const nextFit = this.fitDistance(this.camera.aspect, viewDirection);
    let minDistance = Math.max(0.35, nextFit * 0.35);
    let maxDistance = Math.max(3.5, nextFit * 3.5);
    let nextDistance = nextFit;

    if (this.hasCustomZoom) {
      nextDistance = currentDistance;
      minDistance = Math.min(minDistance, nextDistance);
      maxDistance = Math.max(maxDistance, nextDistance);
    }

    this.camera.position.copy(target).addScaledVector(viewDirection, nextDistance);
    this.baselineFitDistance = nextFit;
    this.lastKnownCameraDistance = nextDistance;
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();

    if (this.controls) {
      this.controls.minDistance = minDistance;
      this.controls.maxDistance = maxDistance;
      this.syncControlsWithoutDamping();
    }
  }

  private updateCustomZoomState(): void {
    if (!this.camera || !this.hasInitialFraming) {
      return;
    }

    const target = this.controls?.target ?? new THREE.Vector3(0, 0, 0);
    const distance = this.camera.position.distanceTo(target);
    if (
      this.lastKnownCameraDistance !== null &&
      Math.abs(distance - this.lastKnownCameraDistance) > 1e-4
    ) {
      this.hasCustomZoom = true;
    }
    this.lastKnownCameraDistance = distance;
  }

  private syncControlsWithoutDamping(): void {
    if (!this.controls) {
      return;
    }

    const previousDamping = this.controls.enableDamping;
    this.isFramingCamera = true;
    this.controls.enableDamping = false;
    try {
      this.controls.update();
    } finally {
      this.controls.enableDamping = previousDamping;
      this.isFramingCamera = false;
    }
  }

  /** Distance along `viewDirection` at which the 3D window bounding box fits cleanly with margin. */
  private fitDistance(aspect: number, viewDirection: THREE.Vector3): number {
    const safeAspect = aspect > 0 ? aspect : 1;
    const forward = viewDirection.clone().normalize();
    const worldUp =
      Math.abs(forward.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
    const up = new THREE.Vector3().crossVectors(forward, right).normalize();

    const hx = this.currentWidthM / 2;
    const hy = this.currentHeightM / 2;
    const hz = FRAME_DEPTH / 2;

    const projW = Math.abs(right.x) * hx + Math.abs(right.y) * hy + Math.abs(right.z) * hz;
    const projH = Math.abs(up.x) * hx + Math.abs(up.y) * hy + Math.abs(up.z) * hz;
    const projD = Math.abs(forward.x) * hx + Math.abs(forward.y) * hy + Math.abs(forward.z) * hz;

    const verticalFov = THREE.MathUtils.degToRad(CAMERA_FOV);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * safeAspect);
    const forHeight = (projH + CAMERA_MARGIN) / Math.tan(verticalFov / 2);
    const forWidth = (projW + CAMERA_MARGIN) / Math.tan(horizontalFov / 2);
    return Math.max(forHeight, forWidth) + projD;
  }

  private isPreviewVisible(): boolean {
    return this.isPageVisible && this.isInViewport;
  }

  private pauseForVisibility(): void {
    if (this.renderPending || this.controlsDamping || this.animationFrameId !== null) {
      this.deferredRenderOnVisible = true;
    }
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private resumeIfVisible(): void {
    if (!this.isPreviewVisible()) {
      return;
    }
    if (this.deferredRenderOnVisible || this.renderPending || this.controlsDamping) {
      this.deferredRenderOnVisible = false;
      this.requestRender();
    }
  }

  private requestRender(): void {
    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      this.lastViewportWidth === 0 ||
      this.lastViewportHeight === 0 ||
      untracked(this.unavailable)
    ) {
      return;
    }

    this.renderPending = true;
    if (!this.isPreviewVisible()) {
      this.deferredRenderOnVisible = true;
      return;
    }

    this.scheduleAnimationFrame();
  }

  private scheduleAnimationFrame(): void {
    if (
      this.animationFrameId !== null ||
      !this.isPreviewVisible() ||
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      untracked(this.unavailable)
    ) {
      return;
    }

    this.animationFrameId = window.requestAnimationFrame(this.handleAnimationFrame);
  }

  private stopAnimationLoop(): void {
    this.renderPending = false;
    this.controlsDamping = false;
    this.deferredRenderOnVisible = false;
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private render(): void {
    if (!this.renderer || !this.scene || !this.camera || untracked(this.unavailable)) {
      return;
    }
    this.renderer.render(this.scene, this.camera);
  }

  private trackGeometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometryDisposables.add(geometry);
    return geometry;
  }

  private trackMaterial<T extends THREE.Material>(material: T): T {
    this.materialDisposables.add(material);
    return material;
  }

  private clearWindowAssembly(): void {
    this.cancelActiveSashDrag();
    this.sashBackGroup = null;
    this.sashFrontGroup = null;
    for (const instancedMesh of this.instancedMeshDisposables) {
      instancedMesh.dispose();
    }
    this.instancedMeshDisposables.clear();
    this.windowGroup?.clear();
  }

  private releaseGeometries(geometries: readonly THREE.BufferGeometry[]): void {
    for (const geometry of geometries) {
      this.geometryDisposables.delete(geometry);
      geometry.dispose();
    }
  }

  private disposeGeometries(): void {
    this.clearWindowAssembly();
    for (const geometry of this.geometryDisposables) {
      geometry.dispose();
    }
    this.geometryDisposables.clear();
    this.staticGeometries = null;
    this.widthGeometryCache = null;
    this.heightGeometryCache = null;
    this.handleGeometryCache = null;
    this.lockGeometryCache = null;
    this.paneGeometryCache = null;
  }

  private dispose(): void {
    this.initialized = false;
    this.hasInitialFraming = false;
    this.hasCustomZoom = false;
    this.baselineFitDistance = null;
    this.lastKnownCameraDistance = null;
    this.lastViewportWidth = 0;
    this.lastViewportHeight = 0;
    this.lastDevicePixelRatio = 0;
    this.closedSashOffsetX = 0;
    this.maxSashTravelM = 0;
    this.isPageVisible = true;
    this.isInViewport = true;
    this.cancelActiveSashDrag();
    this.stopAnimationLoop();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }

    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.controls) {
      this.controls.removeEventListener('change', this.handleControlsChange);
      this.controls.dispose();
      this.controls = null;
    }

    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown, true);
      this.canvas.removeEventListener('pointermove', this.handlePointerMove, true);
      this.canvas.removeEventListener('pointerup', this.handlePointerEnd, true);
      this.canvas.removeEventListener('pointercancel', this.handlePointerEnd, true);
      this.canvas.removeEventListener('lostpointercapture', this.handlePointerEnd);
      this.canvas.style.cursor = '';
      this.canvas = null;
    }

    this.disposeGeometries();
    this.windowGroup?.removeFromParent();
    this.windowGroup = null;

    if (this.scene) {
      this.scene.environment = null;
      this.scene.clear();
      this.scene = null;
    }

    this.environmentHandle?.dispose();
    this.environmentHandle = null;

    for (const material of this.materialDisposables) {
      material.dispose();
    }
    this.materialDisposables.clear();
    this.frameMaterial = null;
    this.mullionMaterial = null;
    this.glassMaterial = null;
    this.handleMaterial = null;
    this.hardwareAccentMaterial = null;
    this.sealMaterial = null;
    this.appliedFramePreset = null;
    this.appliedGlassPreset = null;

    try {
      this.renderer?.dispose();
      this.renderer?.forceContextLoss();
    } catch {
      // Ignore context teardown errors when cleaning up failed/lost WebGL contexts.
    }

    this.renderer = null;
    this.camera = null;
    this.container = null;
  }
}

/**
 * Compatibility alias: `app.ts` currently imports `WindowPreview3d`.
 * Delete this line once that import uses `WindowPreview3dComponent`.
 */
export { WindowPreview3dComponent as WindowPreview3d };
