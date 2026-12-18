import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PreviewObserverScope,
  installPreviewObservers,
  setupAppFixture,
} from '../../../testing/three-preview.helper';

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

describe('App DOM strings, options and dimension contract', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  it('OPT-01 exposes ordered frame and glass dropdown options and binds change events', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const frameSelect = el.querySelector<HTMLSelectElement>('#frameColor')!;
      const glassSelect = el.querySelector<HTMLSelectElement>('#glassType')!;

      const frameOptions = Array.from(frameSelect.options);
      expect(frameOptions.map((o) => o.value)).toEqual([
        'Anthracite',
        'White',
        'Jet Black',
        'Aluminium Grey',
        'Golden Oak',
      ]);
      expect(frameOptions.map((o) => o.textContent?.trim())).toEqual(
        frameOptions.map((o) => o.value),
      );
      expect(frameSelect.selectedIndex).toBe(0);
      expect(frameSelect.value).toBe('Anthracite');

      const glassOptions = Array.from(glassSelect.options);
      expect(glassOptions.map((o) => o.value)).toEqual([
        'Double Glazing',
        'Triple Glazing',
        'Laminated Safety Glass',
        'Tinted Solar Glass',
      ]);
      expect(glassOptions.map((o) => o.textContent?.trim())).toEqual(
        glassOptions.map((o) => o.value),
      );
      expect(glassSelect.selectedIndex).toBe(0);
      expect(glassSelect.value).toBe('Double Glazing');

      frameSelect.value = 'White';
      frameSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(el.querySelector('.window')?.getAttribute('data-frame')).toBe('White');
      expect(normalizeText(el.querySelector('figcaption.preview__caption')?.textContent)).toContain(
        'White',
      );

      glassSelect.value = 'Triple Glazing';
      glassSelect.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(el.querySelector('.window')?.getAttribute('data-glass')).toBe('Triple Glazing');
      expect(normalizeText(el.querySelector('figcaption.preview__caption')?.textContent)).toContain(
        'Triple Glazing',
      );
    } finally {
      fixture.destroy();
    }
  });

  it('U-11 renders visible caption, hints, readouts and aria-describedby wiring', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      expect(normalizeText(el.querySelector('figcaption.preview__caption')?.textContent)).toBe(
        'Two-panel slider · 1200 × 1000 mm · Anthracite · Double Glazing',
      );
      expect(el.querySelector('.window[role="img"]')?.getAttribute('aria-label')).toBe(
        'Preview of a two-panel sliding window, 1200 by 1000 millimetres, Anthracite frame, Double Glazing.',
      );
      expect(normalizeText(el.querySelector('#width-hint')?.textContent)).toBe(
        'Typical range: 300–4000 mm.',
      );
      expect(normalizeText(el.querySelector('#height-hint')?.textContent)).toBe(
        'Typical range: 300–3000 mm.',
      );
      expect(normalizeText(el.querySelector('#sashes-hint')?.textContent)).toBe(
        'Drag sashes in 3D or use sliders (max: front 100%, rear 100%; combined up to 100%).',
      );

      const frontInput = el.querySelector<HTMLInputElement>('#frontSashOpen')!;
      const backInput = el.querySelector<HTMLInputElement>('#backSashOpen')!;
      const frontReadout = frontInput.closest('.field')!.querySelector('.field__value')!;
      const backReadout = backInput.closest('.field')!.querySelector('.field__value')!;

      expect(normalizeText(frontReadout.textContent)).toBe('0%');
      expect(normalizeText(backReadout.textContent)).toBe('0%');

      const describedByChecks: Array<[string, string]> = [
        ['#width', 'width-hint'],
        ['#height', 'height-hint'],
        ['#frontSashOpen', 'sashes-hint'],
        ['#backSashOpen', 'sashes-hint'],
      ];
      for (const [selector, hintId] of describedByChecks) {
        expect(el.querySelector(selector)?.getAttribute('aria-describedby')).toBe(hintId);
        expect(el.querySelector(`#${hintId}`)).not.toBeNull();
      }

      frontInput.value = '65';
      frontInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(normalizeText(el.querySelector('#sashes-hint')?.textContent)).toBe(
        'Drag sashes in 3D or use sliders (max: front 100%, rear 35%; combined up to 100%).',
      );
      expect(normalizeText(frontReadout.textContent)).toBe('65%');
      expect(normalizeText(backReadout.textContent)).toBe('0%');
    } finally {
      fixture.destroy();
    }
  });

  it('U-12 verifies canvas role, live quote region, six label associations and fallback status', async () => {
    const { fixture } = await setupAppFixture();
    try {
      const el = fixture.nativeElement as HTMLElement;
      const canvas = el.querySelector('app-window-preview-3d canvas')!;
      expect(canvas.getAttribute('role')).toBe('img');
      expect(canvas.getAttribute('aria-label')).toBe('3D preview of the window frame');
      expect(el.querySelector('.preview-fallback')).toBeNull();

      const quoteAmount = el.querySelector('.quote__amount')!;
      expect(quoteAmount.getAttribute('aria-live')).toBe('polite');
      expect(quoteAmount.getAttribute('aria-atomic')).toBe('true');

      const controlIds = [
        'width',
        'height',
        'frameColor',
        'glassType',
        'frontSashOpen',
        'backSashOpen',
      ];
      expect(controlIds).toHaveLength(6);
      for (const id of controlIds) {
        const control = el.querySelector(`#${id}`);
        const label = el.querySelector(`label[for="${id}"]`);
        expect(control).not.toBeNull();
        expect(label).not.toBeNull();
        expect(label!.getAttribute('for')).toBe(control!.id);
      }
    } finally {
      fixture.destroy();
    }

    TestBed.resetTestingModule();
    const fallbackResult = await setupAppFixture({
      rendererFactory: () => {
        throw new Error('WebGL unavailable');
      },
    });
    try {
      const fallbackEl = (fallbackResult.fixture.nativeElement as HTMLElement).querySelector(
        '.preview-fallback',
      );
      expect(fallbackEl).not.toBeNull();
      expect(fallbackEl!.getAttribute('role')).toBe('status');
      expect(normalizeText(fallbackEl!.textContent).length).toBeGreaterThan(0);
    } finally {
      fallbackResult.fixture.destroy();
    }
  });

  it.each([
    {
      label: 'padded integer committed on blur',
      rawWidth: ' 1200 ',
      commitBlur: true,
      expectedWidth: 1200,
      expectedWidthInputDuring: ' 1200 ',
      expectedWidthInputAfterBlur: '1200',
      expectedQuote: '18000.00',
    },
    {
      label: 'positive Infinity falls back to 1200',
      rawWidth: 'Infinity',
      commitBlur: true,
      expectedWidth: 1200,
      expectedWidthInputDuring: 'Infinity',
      expectedWidthInputAfterBlur: '1200',
      expectedQuote: '18000.00',
    },
    {
      label: 'negative Infinity falls back to 1200',
      rawWidth: '-Infinity',
      commitBlur: true,
      expectedWidth: 1200,
      expectedWidthInputDuring: '-Infinity',
      expectedWidthInputAfterBlur: '1200',
      expectedQuote: '18000.00',
    },
    {
      label: 'fractional 1200.5 is preserved without rounding',
      rawWidth: '1200.5',
      commitBlur: true,
      expectedWidth: 1200.5,
      expectedWidthInputDuring: '1200.5',
      expectedWidthInputAfterBlur: '1200.5',
      expectedQuote: '18007.50',
    },
    {
      label: 'in-progress 150 clamps model/preview immediately and normalizes input on blur',
      rawWidth: '150',
      commitBlur: false,
      expectedWidth: 300,
      expectedWidthInputDuring: '150',
      expectedWidthInputAfterBlur: '300',
      expectedQuote: '4500.00',
    },
  ])(
    'DIM-01 dimension entry contract: $label',
    async ({
      rawWidth,
      commitBlur,
      expectedWidth,
      expectedWidthInputDuring,
      expectedWidthInputAfterBlur,
      expectedQuote,
    }) => {
      const { fixture } = await setupAppFixture();
      try {
        const el = fixture.nativeElement as HTMLElement;
        const app = fixture.componentInstance;
        const widthInputEl = el.querySelector<HTMLInputElement>('#width')!;

        app.onWidthInput(rawWidth);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(app.width).toBe(expectedWidth);
        expect(app.widthInput).toBe(expectedWidthInputDuring);
        expect(normalizeText(el.querySelector('.quote__number')?.textContent)).toBe(expectedQuote);
        expect(el.querySelector<HTMLElement>('.window')?.style.getPropertyValue('--window-w')).toBe(
          String(expectedWidth),
        );

        widthInputEl.dispatchEvent(new Event('blur'));
        fixture.detectChanges();
        await fixture.whenStable();

        expect(app.width).toBe(expectedWidth);
        expect(app.widthInput).toBe(expectedWidthInputAfterBlur);
        expect(widthInputEl.value).toBe(expectedWidthInputAfterBlur);
        if (!commitBlur) {
          expect(
            normalizeText(el.querySelector('figcaption.preview__caption')?.textContent),
          ).toContain(`${expectedWidth} × 1000 mm`);
        }
      } finally {
        fixture.destroy();
      }
    },
  );
});
