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
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export type WebGLRendererFactory = (canvas: HTMLCanvasElement) => THREE.WebGLRenderer;

export const WEBGL_RENDERER_FACTORY = new InjectionToken<WebGLRendererFactory>(
  'WEBGL_RENDERER_FACTORY',
  {
    providedIn: 'root',
    factory: () => (canvas) => new THREE.WebGLRenderer({ canvas, antialias: true }),
  },
);

interface FrameMaterialPreset {
  readonly color: number;
  readonly mullionColor: number;
  readonly metalness: number;
  readonly roughness: number;
  readonly mullionMetalness: number;
  readonly mullionRoughness: number;
}

interface GlassMaterialPreset {
  readonly color: number;
  readonly opacity: number;
  readonly roughness: number;
  readonly clearcoat: number;
  readonly clearcoatRoughness: number;
}

/** Default and safe physical dimension bounds in millimetres. */
const DEFAULT_WIDTH_MM = 1200;
const DEFAULT_HEIGHT_MM = 1000;
const MIN_WIDTH_MM = 300;
const MAX_WIDTH_MM = 4000;
const MIN_HEIGHT_MM = 300;
const MAX_HEIGHT_MM = 3000;

/** Outer frame: 60 mm profile, 70 mm deep. */
const FRAME_PROFILE = 0.06;
const FRAME_DEPTH = 0.07;

/** Central aluminium mullion. */
const MULLION_WIDTH = 0.06;
const MULLION_DEPTH = 0.055;

/** Glass: 10 mm thick, 5 mm clearance, 16 mm behind the frame front face. */
const GLASS_THICKNESS = 0.01;
const GLASS_GAP = 0.005;
const GLASS_RECESS = 0.016;

const BACKGROUND_COLOR = 0xe9ecef;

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
      mullionColor: 0x4a5158,
      metalness: 0.35,
      roughness: 0.5,
      mullionMetalness: 0.45,
      mullionRoughness: 0.45,
    },
  ],
  [
    'White',
    {
      color: 0xeef1f5,
      mullionColor: 0xe3e7ed,
      metalness: 0.1,
      roughness: 0.4,
      mullionMetalness: 0.15,
      mullionRoughness: 0.38,
    },
  ],
  [
    'Jet Black',
    {
      color: 0x16181d,
      mullionColor: 0x22262e,
      metalness: 0.3,
      roughness: 0.45,
      mullionMetalness: 0.4,
      mullionRoughness: 0.42,
    },
  ],
  [
    'Aluminium Grey',
    {
      color: 0x98a1a8,
      mullionColor: 0xa6afb6,
      metalness: 0.6,
      roughness: 0.35,
      mullionMetalness: 0.65,
      mullionRoughness: 0.32,
    },
  ],
  [
    'Golden Oak',
    {
      color: 0xa9743f,
      mullionColor: 0x996736,
      metalness: 0.05,
      roughness: 0.65,
      mullionMetalness: 0.08,
      mullionRoughness: 0.6,
    },
  ],
]);

const GLASS_PRESETS: ReadonlyMap<string, GlassMaterialPreset> = new Map([
  [
    'Double Glazing',
    {
      color: 0xa8c4da,
      opacity: 0.32,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    },
  ],
  [
    'Triple Glazing',
    {
      color: 0x8fb8d0,
      opacity: 0.42,
      roughness: 0.07,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    },
  ],
  [
    'Laminated Safety Glass',
    {
      color: 0xd6e6f0,
      opacity: 0.48,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    },
  ],
  [
    'Tinted Solar Glass',
    {
      color: 0x62807e,
      opacity: 0.62,
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    },
  ],
]);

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

  private readonly containerRef = viewChild.required<ElementRef<HTMLDivElement>>('container');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);
  private readonly rendererFactory = inject(WEBGL_RENDERER_FACTORY);

  protected readonly unavailable = signal(false);

  private container: HTMLDivElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private windowGroup: THREE.Group | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private frameMaterial: THREE.MeshStandardMaterial | null = null;
  private mullionMaterial: THREE.MeshStandardMaterial | null = null;
  private glassMaterial: THREE.MeshPhysicalMaterial | null = null;

  private initialized = false;
  private isUpdatingControls = false;
  private isFramingCamera = false;
  private animationFrameId: number | null = null;
  private lastViewportWidth = 0;
  private lastViewportHeight = 0;
  private currentWidthM = DEFAULT_WIDTH_MM / 1000;
  private currentHeightM = DEFAULT_HEIGHT_MM / 1000;

  /** Separate geometry vs persistent material tracking so dimension rebuilds never leak or dispose live materials. */
  private readonly geometryDisposables = new Set<THREE.BufferGeometry>();
  private readonly materialDisposables = new Set<THREE.Material>();

  private readonly handleControlsChange = (): void => {
    if (this.isUpdatingControls || this.isFramingCamera || untracked(this.unavailable)) {
      return;
    }

    this.render();
    this.scheduleAnimationFrame();
  };

  private readonly handleAnimationFrame = (): void => {
    this.animationFrameId = null;

    if (!this.controls || untracked(this.unavailable)) {
      return;
    }

    this.isUpdatingControls = true;
    let moved = false;
    try {
      moved = this.controls.update();
    } finally {
      this.isUpdatingControls = false;
    }

    if (moved) {
      this.render();
      this.scheduleAnimationFrame();
    }
  };

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.unavailable.set(true);
    this.stopAnimationLoop();
    if (this.controls) {
      this.controls.enabled = false;
    }
  };

  private readonly handleContextRestored = (): void => {
    this.unavailable.set(false);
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
      this.width();
      this.height();

      if (!this.initialized) {
        return;
      }

      this.rebuildWindowGeometry();
      this.updateCameraFraming(false);
      this.render();
    });

    effect(() => {
      const color = this.frameColor();

      if (!this.initialized) {
        return;
      }

      this.applyFrameColor(color);
      this.render();
    });

    effect(() => {
      const glass = this.glassType();

      if (!this.initialized) {
        return;
      }

      this.applyGlassType(glass);
      this.render();
    });
  }

  private initThree(): void {
    const canvas = this.canvasRef().nativeElement;
    this.container = this.containerRef().nativeElement;
    this.canvas = canvas;

    try {
      this.renderer = this.rendererFactory(canvas);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(BACKGROUND_COLOR);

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

      this.resizeObserver = new ResizeObserver(() => this.handleResize(false));
      this.resizeObserver.observe(this.container);
      this.handleResize(true);

      this.initialized = true;
    } catch {
      this.unavailable.set(true);
      this.dispose();
    }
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

    const ambient = new THREE.AmbientLight(0xffffff, 1.6);
    const directional = new THREE.DirectionalLight(0xffffff, 2.6);
    directional.position.set(2.5, 3, 4);
    this.scene.add(ambient, directional);
  }

  private initMaterials(): void {
    this.frameMaterial = this.trackMaterial(new THREE.MeshStandardMaterial());
    this.mullionMaterial = this.trackMaterial(new THREE.MeshStandardMaterial());
    this.glassMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        metalness: 0,
        transparent: true,
        ior: 1.5,
        depthWrite: false,
      }),
    );

    this.applyFrameColor(this.frameColor());
    this.applyGlassType(this.glassType());
  }

  private applyFrameColor(frameColor: string): void {
    if (!this.frameMaterial || !this.mullionMaterial) {
      return;
    }

    const preset = FRAME_PRESETS.get(frameColor) ?? FRAME_PRESETS.get(DEFAULT_FRAME_COLOR)!;
    this.frameMaterial.color.setHex(preset.color);
    this.frameMaterial.metalness = preset.metalness;
    this.frameMaterial.roughness = preset.roughness;

    this.mullionMaterial.color.setHex(preset.mullionColor);
    this.mullionMaterial.metalness = preset.mullionMetalness;
    this.mullionMaterial.roughness = preset.mullionRoughness;
  }

  private applyGlassType(glassType: string): void {
    if (!this.glassMaterial) {
      return;
    }

    const preset = GLASS_PRESETS.get(glassType) ?? GLASS_PRESETS.get(DEFAULT_GLASS_TYPE)!;
    this.glassMaterial.color.setHex(preset.color);
    this.glassMaterial.opacity = preset.opacity;
    this.glassMaterial.roughness = preset.roughness;
    this.glassMaterial.clearcoat = preset.clearcoat;
    this.glassMaterial.clearcoatRoughness = preset.clearcoatRoughness;
  }

  /** Outer frame, central mullion and two glass panes, all centred on the origin. */
  private rebuildWindowGeometry(): void {
    if (
      !this.windowGroup ||
      !this.frameMaterial ||
      !this.mullionMaterial ||
      !this.glassMaterial
    ) {
      return;
    }

    this.disposeGeometries();

    const widthM = this.clampMm(this.width(), MIN_WIDTH_MM, MAX_WIDTH_MM, DEFAULT_WIDTH_MM) / 1000;
    const heightM =
      this.clampMm(this.height(), MIN_HEIGHT_MM, MAX_HEIGHT_MM, DEFAULT_HEIGHT_MM) / 1000;
    this.currentWidthM = widthM;
    this.currentHeightM = heightM;

    const glazedWidth = widthM - FRAME_PROFILE * 2;
    const glazedHeight = heightM - FRAME_PROFILE * 2;
    const paneWidth = (glazedWidth - MULLION_WIDTH) / 2 - GLASS_GAP * 2;
    const paneHeight = glazedHeight - GLASS_GAP * 2;
    const paneOffset = MULLION_WIDTH / 2 + GLASS_GAP + paneWidth / 2;
    const paneZ = FRAME_DEPTH / 2 - GLASS_RECESS - GLASS_THICKNESS / 2;

    const horizontalGeometry = this.trackGeometry(
      new THREE.BoxGeometry(widthM, FRAME_PROFILE, FRAME_DEPTH),
    );
    const verticalGeometry = this.trackGeometry(
      new THREE.BoxGeometry(FRAME_PROFILE, glazedHeight, FRAME_DEPTH),
    );

    const frameY = heightM / 2 - FRAME_PROFILE / 2;
    const frameX = widthM / 2 - FRAME_PROFILE / 2;

    for (const y of [frameY, -frameY]) {
      const member = new THREE.Mesh(horizontalGeometry, this.frameMaterial);
      member.name = 'frame-horizontal';
      member.position.set(0, y, 0);
      this.windowGroup.add(member);
    }

    for (const x of [frameX, -frameX]) {
      const member = new THREE.Mesh(verticalGeometry, this.frameMaterial);
      member.name = 'frame-vertical';
      member.position.set(x, 0, 0);
      this.windowGroup.add(member);
    }

    const mullionGeometry = this.trackGeometry(
      new THREE.BoxGeometry(MULLION_WIDTH, glazedHeight, MULLION_DEPTH),
    );
    const mullion = new THREE.Mesh(mullionGeometry, this.mullionMaterial);
    mullion.name = 'mullion';
    mullion.position.set(0, 0, 0);
    this.windowGroup.add(mullion);

    const paneGeometry = this.trackGeometry(
      new THREE.BoxGeometry(paneWidth, paneHeight, GLASS_THICKNESS),
    );

    for (const x of [paneOffset, -paneOffset]) {
      const pane = new THREE.Mesh(paneGeometry, this.glassMaterial);
      pane.name = 'glass-pane';
      pane.position.set(x, 0, paneZ);
      this.windowGroup.add(pane);
    }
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

    if (!forceRender && width === this.lastViewportWidth && height === this.lastViewportHeight) {
      return false;
    }

    this.lastViewportWidth = width;
    this.lastViewportHeight = height;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);

    this.camera.aspect = width / height;
    this.updateCameraFraming(!this.initialized);
    this.render();
    return true;
  }

  private updateCameraFraming(resetAngle: boolean): void {
    if (!this.camera) {
      return;
    }

    const target = this.controls?.target ?? new THREE.Vector3(0, 0, 0);
    const viewDirection = new THREE.Vector3();

    if (resetAngle) {
      viewDirection.copy(CAMERA_DEFAULT_DIRECTION);
    } else {
      viewDirection.subVectors(this.camera.position, target);
      if (viewDirection.lengthSq() < 1e-6) {
        viewDirection.copy(CAMERA_DEFAULT_DIRECTION);
      } else {
        viewDirection.normalize();
      }
    }

    const distance = this.fitDistance(this.camera.aspect, viewDirection);
    this.camera.position.copy(target).addScaledVector(viewDirection, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();

    if (this.controls) {
      this.controls.minDistance = Math.max(0.35, distance * 0.35);
      this.controls.maxDistance = Math.max(3.5, distance * 3.5);

      const previousDamping = this.controls.enableDamping;
      this.isFramingCamera = true;
      this.controls.enableDamping = false;
      try {
        this.controls.update();
      } finally {
        this.controls.enableDamping = previousDamping;
        this.isFramingCamera = false;
      }

      if (resetAngle) {
        this.controls.saveState();
      }
    }
  }

  /** Distance along `viewDirection` at which the 3D window bounding box fits cleanly with margin. */
  private fitDistance(aspect: number, viewDirection: THREE.Vector3): number {
    const safeAspect = aspect > 0 ? aspect : 1;
    const forward = viewDirection.clone().normalize();
    const worldUp = Math.abs(forward.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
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

  private scheduleAnimationFrame(): void {
    if (this.animationFrameId !== null || untracked(this.unavailable)) {
      return;
    }

    this.animationFrameId = window.requestAnimationFrame(this.handleAnimationFrame);
  }

  private stopAnimationLoop(): void {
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

  private trackGeometry(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
    this.geometryDisposables.add(geometry);
    return geometry;
  }

  private trackMaterial<T extends THREE.Material>(material: T): T {
    this.materialDisposables.add(material);
    return material;
  }

  private disposeGeometries(): void {
    this.windowGroup?.clear();
    for (const geometry of this.geometryDisposables) {
      geometry.dispose();
    }
    this.geometryDisposables.clear();
  }

  private dispose(): void {
    this.initialized = false;
    this.lastViewportWidth = 0;
    this.lastViewportHeight = 0;
    this.stopAnimationLoop();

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
      this.canvas = null;
    }

    this.disposeGeometries();
    this.windowGroup?.removeFromParent();
    this.windowGroup = null;

    this.scene?.clear();
    this.scene = null;

    for (const material of this.materialDisposables) {
      material.dispose();
    }
    this.materialDisposables.clear();
    this.frameMaterial = null;
    this.mullionMaterial = null;
    this.glassMaterial = null;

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
