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
  readonly envMapIntensity: number;
  readonly mullionMetalness: number;
  readonly mullionRoughness: number;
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

/** Outer frame: 60 mm face profile, 88 mm deep to house dual sliding tracks. */
const FRAME_PROFILE = 0.06;
const FRAME_DEPTH = 0.088;
const JAMB_REVEAL_WIDTH = 0.008;
const JAMB_REVEAL_DEPTH = 0.072;

/** Top and bottom dual-channel sliding tracks. */
const TRACK_BASE_HEIGHT = 0.005;
const TRACK_BASE_DEPTH = 0.064;
const TRACK_RIB_HEIGHT = 0.009;
const TRACK_RIB_THICKNESS = 0.005;
const TRACK_RIB_OUTER_Z = 0.029;
const TRACK_OFFSET_Z = 0.0145;

/** Sliding sashes: 26 mm face profile, 22 mm deep, with 24 mm central meeting overlap. */
const SASH_PROFILE = 0.026;
const SASH_DEPTH = 0.022;
const MEETING_STILE_OVERLAP = 0.024;
const INTERLOCK_WIDTH = 0.012;
const INTERLOCK_DEPTH = 0.01;

/** Glass: 10 mm thick, seated inside each sash frame. */
const GLASS_THICKNESS = 0.01;

/** Metallic hardware handles mounted on each sash's pull stile. */
const HANDLE_PLATE_WIDTH = 0.014;
const HANDLE_PLATE_DEPTH = 0.004;
const HANDLE_STAND_DEPTH = 0.008;
const HANDLE_GRIP_WIDTH = 0.01;
const HANDLE_GRIP_DEPTH = 0.01;
const HANDLE_COLOR = 0xd0d7e2;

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
      envMapIntensity: 0.85,
      mullionMetalness: 0.35,
      mullionRoughness: 0.42,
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
      envMapIntensity: 0.65,
      mullionMetalness: 0.06,
      mullionRoughness: 0.34,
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
      envMapIntensity: 0.9,
      mullionMetalness: 0.3,
      mullionRoughness: 0.38,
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
      envMapIntensity: 1.1,
      mullionMetalness: 0.82,
      mullionRoughness: 0.26,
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
      envMapIntensity: 0.55,
      mullionMetalness: 0.03,
      mullionRoughness: 0.58,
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

interface HandleGeometries {
  readonly plate: THREE.BoxGeometry;
  readonly standoff: THREE.BoxGeometry;
  readonly grip: THREE.BoxGeometry;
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

  private frameMaterial: THREE.MeshStandardMaterial | null = null;
  private mullionMaterial: THREE.MeshStandardMaterial | null = null;
  private glassMaterial: THREE.MeshPhysicalMaterial | null = null;
  private handleMaterial: THREE.MeshStandardMaterial | null = null;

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
    this.frameMaterial = this.trackMaterial(new THREE.MeshStandardMaterial());
    this.mullionMaterial = this.trackMaterial(new THREE.MeshStandardMaterial());
    this.glassMaterial = this.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        metalness: 0,
        transparent: true,
        ior: 1.5,
        specularIntensity: 1,
        depthWrite: false,
      }),
    );
    this.handleMaterial = this.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: HANDLE_COLOR,
        metalness: 0.88,
        roughness: 0.22,
        envMapIntensity: 1.25,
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
    this.frameMaterial.envMapIntensity = preset.envMapIntensity;

    this.mullionMaterial.color.setHex(preset.mullionColor);
    this.mullionMaterial.metalness = preset.mullionMetalness;
    this.mullionMaterial.roughness = preset.mullionRoughness;
    this.mullionMaterial.envMapIntensity = preset.mullionEnvMapIntensity;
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
    this.glassMaterial.reflectivity = preset.reflectivity;
    this.glassMaterial.envMapIntensity = preset.envMapIntensity;
  }

  /**
   * Two-panel sliding window assembly centred on the origin:
   * outer frame with jamb reveals, dual top/bottom tracks, overlapping front/back sashes,
   * central meeting-stile interlock, recessed glass panes and metallic handles.
   */
  private rebuildWindowGeometry(): void {
    if (
      !this.windowGroup ||
      !this.frameMaterial ||
      !this.mullionMaterial ||
      !this.glassMaterial ||
      !this.handleMaterial
    ) {
      return;
    }

    this.disposeGeometries();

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
    const paneWidth = sashWidth - SASH_PROFILE * 2;
    const paneHeight = sashHeight - SASH_PROFILE * 2;

    this.buildOuterFrame(this.windowGroup, widthM, heightM, innerWidth, innerHeight);
    this.buildSlidingTracks(this.windowGroup, trackSpan, innerHeight);
    this.buildMeetingStile(this.windowGroup, sashHeight);

    const sashRailGeometry = this.trackGeometry(
      new THREE.BoxGeometry(sashWidth, SASH_PROFILE, SASH_DEPTH),
    );
    const sashStileGeometry = this.trackGeometry(
      new THREE.BoxGeometry(SASH_PROFILE, paneHeight, SASH_DEPTH),
    );
    const paneGeometry = this.trackGeometry(
      new THREE.BoxGeometry(paneWidth, paneHeight, GLASS_THICKNESS),
    );

    const handleHeight = Math.min(0.14, Math.max(0.055, paneHeight * 0.32));
    const handleGeometries: HandleGeometries = {
      plate: this.trackGeometry(
        new THREE.BoxGeometry(HANDLE_PLATE_WIDTH, handleHeight, HANDLE_PLATE_DEPTH),
      ),
      standoff: this.trackGeometry(
        new THREE.BoxGeometry(HANDLE_GRIP_WIDTH, HANDLE_GRIP_WIDTH, HANDLE_STAND_DEPTH),
      ),
      grip: this.trackGeometry(
        new THREE.BoxGeometry(HANDLE_GRIP_WIDTH, handleHeight * 0.78, HANDLE_GRIP_DEPTH),
      ),
      height: handleHeight,
    };

    const sashOffsetX = (trackSpan - sashWidth) / 2;

    this.windowGroup.add(
      this.buildSlidingSash({
        name: 'sash-back',
        x: -sashOffsetX,
        z: -TRACK_OFFSET_Z,
        sashWidth,
        sashHeight,
        handleSide: -1,
        railGeometry: sashRailGeometry,
        stileGeometry: sashStileGeometry,
        paneGeometry,
        handleGeometries,
      }),
      this.buildSlidingSash({
        name: 'sash-front',
        x: sashOffsetX,
        z: TRACK_OFFSET_Z,
        sashWidth,
        sashHeight,
        handleSide: 1,
        railGeometry: sashRailGeometry,
        stileGeometry: sashStileGeometry,
        paneGeometry,
        handleGeometries,
      }),
    );
  }

  private buildOuterFrame(
    parent: THREE.Group,
    widthM: number,
    heightM: number,
    innerWidth: number,
    innerHeight: number,
  ): void {
    if (!this.frameMaterial || !this.mullionMaterial) {
      return;
    }

    const horizontalGeometry = this.trackGeometry(
      new THREE.BoxGeometry(widthM, FRAME_PROFILE, FRAME_DEPTH),
    );
    const verticalGeometry = this.trackGeometry(
      new THREE.BoxGeometry(FRAME_PROFILE, innerHeight, FRAME_DEPTH),
    );
    const jambRevealGeometry = this.trackGeometry(
      new THREE.BoxGeometry(JAMB_REVEAL_WIDTH, innerHeight, JAMB_REVEAL_DEPTH),
    );

    const frameY = heightM / 2 - FRAME_PROFILE / 2;
    const frameX = widthM / 2 - FRAME_PROFILE / 2;
    const revealX = innerWidth / 2 - JAMB_REVEAL_WIDTH / 2;

    for (const y of [frameY, -frameY]) {
      const member = new THREE.Mesh(horizontalGeometry, this.frameMaterial);
      member.name = 'frame-horizontal';
      member.position.set(0, y, 0);
      parent.add(member);
    }

    for (const x of [frameX, -frameX]) {
      const member = new THREE.Mesh(verticalGeometry, this.frameMaterial);
      member.name = 'frame-vertical';
      member.position.set(x, 0, 0);
      parent.add(member);
    }

    for (const x of [revealX, -revealX]) {
      const reveal = new THREE.Mesh(jambRevealGeometry, this.mullionMaterial);
      reveal.name = 'frame-jamb-reveal';
      reveal.position.set(x, 0, 0);
      parent.add(reveal);
    }
  }

  private buildSlidingTracks(parent: THREE.Group, trackSpan: number, innerHeight: number): void {
    if (!this.mullionMaterial) {
      return;
    }

    const baseGeometry = this.trackGeometry(
      new THREE.BoxGeometry(trackSpan, TRACK_BASE_HEIGHT, TRACK_BASE_DEPTH),
    );
    const ribGeometry = this.trackGeometry(
      new THREE.BoxGeometry(trackSpan, TRACK_RIB_HEIGHT, TRACK_RIB_THICKNESS),
    );

    const trackConfigs: ReadonlyArray<{ readonly name: string; readonly direction: 1 | -1 }> = [
      { name: 'track-bottom', direction: 1 },
      { name: 'track-top', direction: -1 },
    ];

    for (const config of trackConfigs) {
      const trackGroup = new THREE.Group();
      trackGroup.name = config.name;

      const edgeY = (-config.direction * innerHeight) / 2;
      const base = new THREE.Mesh(baseGeometry, this.mullionMaterial);
      base.name = `${config.name}-base`;
      base.position.set(0, edgeY + config.direction * (TRACK_BASE_HEIGHT / 2), 0);
      trackGroup.add(base);

      for (const z of [-TRACK_RIB_OUTER_Z, 0, TRACK_RIB_OUTER_Z]) {
        const rib = new THREE.Mesh(ribGeometry, this.mullionMaterial);
        rib.name = `${config.name}-rib`;
        rib.position.set(
          0,
          edgeY + config.direction * (TRACK_BASE_HEIGHT + TRACK_RIB_HEIGHT / 2),
          z,
        );
        trackGroup.add(rib);
      }

      parent.add(trackGroup);
    }
  }

  private buildMeetingStile(parent: THREE.Group, sashHeight: number): void {
    if (!this.mullionMaterial) {
      return;
    }

    const interlockGeometry = this.trackGeometry(
      new THREE.BoxGeometry(INTERLOCK_WIDTH, sashHeight, INTERLOCK_DEPTH),
    );
    const interlock = new THREE.Mesh(interlockGeometry, this.mullionMaterial);
    interlock.name = 'meeting-stile';
    interlock.position.set(0, 0, 0);
    parent.add(interlock);
  }

  private buildSlidingSash(options: {
    readonly name: string;
    readonly x: number;
    readonly z: number;
    readonly sashWidth: number;
    readonly sashHeight: number;
    readonly handleSide: 1 | -1;
    readonly railGeometry: THREE.BoxGeometry;
    readonly stileGeometry: THREE.BoxGeometry;
    readonly paneGeometry: THREE.BoxGeometry;
    readonly handleGeometries: HandleGeometries;
  }): THREE.Group {
    const sashGroup = new THREE.Group();
    sashGroup.name = options.name;
    sashGroup.position.set(options.x, 0, options.z);

    const railY = options.sashHeight / 2 - SASH_PROFILE / 2;
    const stileX = options.sashWidth / 2 - SASH_PROFILE / 2;

    for (const y of [railY, -railY]) {
      const rail = new THREE.Mesh(options.railGeometry, this.frameMaterial!);
      rail.name = 'sash-rail';
      rail.position.set(0, y, 0);
      sashGroup.add(rail);
    }

    for (const x of [stileX, -stileX]) {
      const stile = new THREE.Mesh(options.stileGeometry, this.frameMaterial!);
      stile.name = 'sash-stile';
      stile.position.set(x, 0, 0);
      sashGroup.add(stile);
    }

    const pane = new THREE.Mesh(options.paneGeometry, this.glassMaterial!);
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

    const standoffOffsetY = geometries.height * 0.28;
    const standoffZ = HANDLE_PLATE_DEPTH + HANDLE_STAND_DEPTH / 2;
    for (const y of [standoffOffsetY, -standoffOffsetY]) {
      const standoff = new THREE.Mesh(geometries.standoff, this.handleMaterial!);
      standoff.name = 'handle-standoff';
      standoff.position.set(0, y, standoffZ);
      handleGroup.add(standoff);
    }

    const grip = new THREE.Mesh(geometries.grip, this.handleMaterial!);
    grip.name = 'handle-grip';
    grip.position.set(0, 0, HANDLE_PLATE_DEPTH + HANDLE_STAND_DEPTH + HANDLE_GRIP_DEPTH / 2);
    handleGroup.add(grip);

    return handleGroup;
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

  private trackGeometry<T extends THREE.BufferGeometry>(geometry: T): T {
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
