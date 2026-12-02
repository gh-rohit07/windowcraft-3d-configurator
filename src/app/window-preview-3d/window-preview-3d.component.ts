import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-window-preview-3d',
  standalone: true,
  templateUrl: './window-preview-3d.component.html',
  styleUrl: './window-preview-3d.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WindowPreview3d {
  private readonly containerRef = viewChild.required<ElementRef<HTMLDivElement>>('container');
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);

  protected readonly unavailable = signal(false);

  private container: HTMLDivElement | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.dispose());
    afterNextRender(() => this.initThree());
  }

  private initThree(): void {
    const canvas = this.canvasRef().nativeElement;
    this.container = this.containerRef().nativeElement;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe9ecef);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    this.camera.position.set(0, 0, 5);

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch {
      this.unavailable.set(true);
      this.dispose();
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();
  }

  private handleResize(): void {
    if (!this.container || !this.camera || !this.renderer) {
      return;
    }

    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) {
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render(): void {
    this.renderer?.render(this.scene!, this.camera!);
  }

  private dispose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.scene?.clear();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.container = null;
  }
}
