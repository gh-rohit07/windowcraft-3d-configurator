import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import {
  SCENE_ENVIRONMENT_FACTORY,
  WEBGL_RENDERER_FACTORY,
  WindowPreview3dComponent,
} from './window-preview-3d/window-preview-3d.component';

function createFakeRenderer(): THREE.WebGLRenderer {
  return {
    outputColorSpace: THREE.SRGBColorSpace,
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  } as unknown as THREE.WebGLRenderer;
}

class MockResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

describe('App', () => {
  let originalResizeObserver: typeof ResizeObserver;

  beforeEach(async () => {
    originalResizeObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: WEBGL_RENDERER_FACTORY,
          useValue: () => createFakeRenderer(),
        },
        {
          provide: SCENE_ENVIRONMENT_FACTORY,
          useValue: () => {
            const texture = new THREE.Texture();
            return { texture, dispose: () => texture.dispose() };
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    vi.restoreAllMocks();
  });

  async function createAppFixture(): Promise<ComponentFixture<App>> {
    const fixture = TestBed.createComponent(App);
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.preview-container',
    ) as HTMLDivElement;
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 600 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 320 });

    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  function get3dInternals(preview: WindowPreview3dComponent) {
    return preview as unknown as {
      windowGroup: THREE.Group;
      frameMaterial: THREE.MeshStandardMaterial;
      glassMaterial: THREE.MeshPhysicalMaterial;
    };
  }

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render WindowCraft title and initial estimate', async () => {
    const fixture = await createAppFixture();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('WindowCraft');
    expect(compiled.querySelector('.quote__number')?.textContent?.trim()).toBe('18000.00');
  });

  it('should pass initial configuration to WindowPreview3dComponent', async () => {
    const fixture = await createAppFixture();
    const preview = fixture.debugElement.query(By.directive(WindowPreview3dComponent))
      .componentInstance as WindowPreview3dComponent;

    expect(preview.width()).toBe(1200);
    expect(preview.height()).toBe(1000);
    expect(preview.frameColor()).toBe('Anthracite');
    expect(preview.glassType()).toBe('Double Glazing');
  });

  it('should synchronize width, height, frameColor and glassType changes to 2D, 3D and quote', async () => {
    const fixture = await createAppFixture();
    const el = fixture.nativeElement as HTMLElement;

    const widthInput = el.querySelector<HTMLInputElement>('#width')!;
    widthInput.value = '2400';
    widthInput.dispatchEvent(new Event('input'));

    const heightInput = el.querySelector<HTMLInputElement>('#height')!;
    heightInput.value = '1500';
    heightInput.dispatchEvent(new Event('input'));

    const frameSelect = el.querySelector<HTMLSelectElement>('#frameColor')!;
    frameSelect.value = 'Golden Oak';
    frameSelect.dispatchEvent(new Event('change'));

    const glassSelect = el.querySelector<HTMLSelectElement>('#glassType')!;
    glassSelect.value = 'Tinted Solar Glass';
    glassSelect.dispatchEvent(new Event('change'));

    fixture.detectChanges();
    await fixture.whenStable();

    const preview = fixture.debugElement.query(By.directive(WindowPreview3dComponent))
      .componentInstance as WindowPreview3dComponent;
    const previewState = get3dInternals(preview);
    const horizontal3d = previewState.windowGroup.children.find(
      (c) => c.name === 'frame-horizontal',
    ) as THREE.Mesh<THREE.BoxGeometry>;
    const vertical3d = previewState.windowGroup.children.find(
      (c) => c.name === 'frame-vertical',
    ) as THREE.Mesh<THREE.BoxGeometry>;

    expect(preview.width()).toBe(2400);
    expect(preview.height()).toBe(1500);
    expect(preview.frameColor()).toBe('Golden Oak');
    expect(preview.glassType()).toBe('Tinted Solar Glass');
    expect(horizontal3d.geometry.parameters.width).toBeCloseTo(2.4, 5);
    expect(vertical3d.geometry.parameters.height).toBeCloseTo(1.5 - 0.12, 5);
    expect(previewState.frameMaterial.color.getHex()).toBe(0xa9743f);
    expect(previewState.glassMaterial.color.getHex()).toBe(0x3b5859);

    const window2d = el.querySelector('.window')!;
    expect(window2d.getAttribute('data-frame')).toBe('Golden Oak');
    expect(window2d.getAttribute('data-glass')).toBe('Tinted Solar Glass');
    expect(el.querySelector('.preview__caption')?.textContent).toContain('2400 × 1500 mm');
    expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe('54000.00');
  });

  it.each([
    {
      label: 'empty input',
      rawWidth: '',
      rawHeight: '',
      expectedWidth: 1200,
      expectedHeight: 1000,
    },
    {
      label: 'non-numeric input',
      rawWidth: 'abc',
      rawHeight: 'NaN',
      expectedWidth: 1200,
      expectedHeight: 1000,
    },
    {
      label: 'zero',
      rawWidth: '0',
      rawHeight: '0',
      expectedWidth: 300,
      expectedHeight: 300,
    },
    {
      label: 'negative',
      rawWidth: '-500',
      rawHeight: '-250',
      expectedWidth: 300,
      expectedHeight: 300,
    },
    {
      label: 'below minimum',
      rawWidth: '150',
      rawHeight: '200',
      expectedWidth: 300,
      expectedHeight: 300,
    },
    {
      label: 'above maximum',
      rawWidth: '5000',
      rawHeight: '4500',
      expectedWidth: 4000,
      expectedHeight: 3000,
    },
  ])(
    'keeps 2D preview, 3D preview and estimate consistent for $label',
    async ({ rawWidth, rawHeight, expectedWidth, expectedHeight }) => {
      const fixture = await createAppFixture();
      const el = fixture.nativeElement as HTMLElement;
      const app = fixture.componentInstance;

      const widthInput = el.querySelector<HTMLInputElement>('#width')!;
      const heightInput = el.querySelector<HTMLInputElement>('#height')!;

      app.onWidthInput(rawWidth);
      app.onHeightInput(rawHeight);
      fixture.detectChanges();
      await fixture.whenStable();

      const preview = fixture.debugElement.query(By.directive(WindowPreview3dComponent))
        .componentInstance as WindowPreview3dComponent;
      const previewState = get3dInternals(preview);
      const horizontal3d = previewState.windowGroup.children.find(
        (c) => c.name === 'frame-horizontal',
      ) as THREE.Mesh<THREE.BoxGeometry>;
      const vertical3d = previewState.windowGroup.children.find(
        (c) => c.name === 'frame-vertical',
      ) as THREE.Mesh<THREE.BoxGeometry>;

      const expectedPrice = (expectedWidth * expectedHeight * 0.015).toFixed(2);
      const window2d = el.querySelector<HTMLElement>('.window')!;

      expect(app.width).toBe(expectedWidth);
      expect(app.height).toBe(expectedHeight);
      expect(preview.width()).toBe(expectedWidth);
      expect(preview.height()).toBe(expectedHeight);
      expect(window2d.style.aspectRatio).toBe(`${expectedWidth} / ${expectedHeight}`);
      expect(el.querySelector('.preview__caption')?.textContent).toContain(
        `${expectedWidth} × ${expectedHeight} mm`,
      );
      expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe(expectedPrice);
      expect(horizontal3d.geometry.parameters.width).toBeCloseTo(expectedWidth / 1000, 5);
      expect(vertical3d.geometry.parameters.height).toBeCloseTo(
        expectedHeight / 1000 - 0.12,
        5,
      );

      widthInput.dispatchEvent(new Event('blur'));
      heightInput.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(widthInput.value).toBe(String(expectedWidth));
      expect(heightInput.value).toBe(String(expectedHeight));
    },
  );

  it('synchronizes sash sliders and reset button with 3D sash positions without affecting estimated price', async () => {
    const fixture = await createAppFixture();
    const el = fixture.nativeElement as HTMLElement;
    const preview = fixture.debugElement.query(By.directive(WindowPreview3dComponent))
      .componentInstance as WindowPreview3dComponent;
    const previewState = get3dInternals(preview) as unknown as {
      sashFrontGroup: THREE.Group;
      sashBackGroup: THREE.Group;
      closedSashOffsetX: number;
      maxSashTravelM: number;
    };

    const frontSlider = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
    const backSlider = el.querySelector<HTMLInputElement>('#backSashOpen')!;
    const resetButton = el.querySelector<HTMLButtonElement>('#resetSashes')!;

    expect(resetButton.disabled).toBe(true);
    expect(frontSlider.max).toBe('100');
    expect(backSlider.max).toBe('100');
    expect(frontSlider.getAttribute('aria-valuemax')).toBe('100');
    expect(backSlider.getAttribute('aria-valuemax')).toBe('100');
    expect(frontSlider.getAttribute('aria-valuenow')).toBe('0');
    expect(backSlider.getAttribute('aria-valuenow')).toBe('0');
    expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe('18000.00');

    // Open front sash to 65%: rear native max and aria-valuemax both reflect remaining 35%.
    frontSlider.value = '65';
    frontSlider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(preview.frontSashOpen()).toBeCloseTo(0.65, 5);
    expect(resetButton.disabled).toBe(false);
    expect(frontSlider.getAttribute('aria-valuenow')).toBe('65');
    expect(frontSlider.max).toBe('100');
    expect(frontSlider.getAttribute('aria-valuemax')).toBe('100');
    expect(backSlider.max).toBe('35');
    expect(backSlider.getAttribute('aria-valuemax')).toBe('35');
    expect(previewState.sashFrontGroup.position.x).toBeCloseTo(
      previewState.closedSashOffsetX - 0.65 * previewState.maxSashTravelM,
      5,
    );
    expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe('18000.00');

    // Trying to open rear sash past remaining 35% clamps cleanly to 35% without moving front sash.
    backSlider.value = '60';
    backSlider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(preview.frontSashOpen()).toBeCloseTo(0.65, 5);
    expect(preview.backSashOpen()).toBeCloseTo(0.35, 5);
    expect(backSlider.value).toBe('35');
    expect(backSlider.max).toBe('35');
    expect(backSlider.getAttribute('aria-valuenow')).toBe('35');
    expect(backSlider.getAttribute('aria-valuemax')).toBe('35');
    expect(frontSlider.max).toBe('65');
    expect(frontSlider.getAttribute('aria-valuemax')).toBe('65');
    expect(previewState.sashBackGroup.position.x).toBeCloseTo(
      -previewState.closedSashOffsetX + 0.35 * previewState.maxSashTravelM,
      5,
    );
    expect(el.querySelector('.quote__number')?.textContent?.trim()).toBe('18000.00');

    // Half-percent rounding edge case (0.505 + 0.495) never produces value > native max or ARIA divergence.
    preview.backSashOpen.set(0);
    preview.frontSashOpen.set(0.505);
    preview.backSashOpen.set(0.495);
    fixture.detectChanges();
    await fixture.whenStable();

    const frontMax = Number(frontSlider.max);
    const backMax = Number(backSlider.max);
    const frontVal = Number(frontSlider.value);
    const backVal = Number(backSlider.value);
    expect(frontSlider.max).toBe(frontSlider.getAttribute('aria-valuemax'));
    expect(backSlider.max).toBe(backSlider.getAttribute('aria-valuemax'));
    expect(frontVal + backVal).toBeLessThanOrEqual(100);
    expect(frontVal).toBeLessThanOrEqual(frontMax);
    expect(backVal).toBeLessThanOrEqual(backMax);

    // Changing back slider above fractional limit keeps DOM value consistent with native max.
    backSlider.value = String(backMax + 5);
    backSlider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(Number(backSlider.value)).toBeLessThanOrEqual(Number(backSlider.max));
    expect(backSlider.value).toBe(String(backSlider.getAttribute('aria-valuenow')));

    // Reset button returns both sashes to 0% and restores native/ARIA max to 100.
    resetButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(preview.frontSashOpen()).toBe(0);
    expect(preview.backSashOpen()).toBe(0);
    expect(frontSlider.value).toBe('0');
    expect(backSlider.value).toBe('0');
    expect(frontSlider.max).toBe('100');
    expect(backSlider.max).toBe('100');
    expect(frontSlider.getAttribute('aria-valuemax')).toBe('100');
    expect(backSlider.getAttribute('aria-valuemax')).toBe('100');
    expect(resetButton.disabled).toBe(true);
    expect(previewState.sashFrontGroup.position.x).toBeCloseTo(previewState.closedSashOffsetX, 5);
    expect(previewState.sashBackGroup.position.x).toBeCloseTo(-previewState.closedSashOffsetX, 5);
  });
});
