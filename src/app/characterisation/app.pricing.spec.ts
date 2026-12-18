import { ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app';
import {
  PreviewObserverScope,
  installPreviewObservers,
  setupAppFixture,
} from '../../../testing/three-preview.helper';

const FRAME_COLORS = [
  'Anthracite',
  'White',
  'Jet Black',
  'Aluminium Grey',
  'Golden Oak',
] as const;

const GLASS_TYPES = [
  'Double Glazing',
  'Triple Glazing',
  'Laminated Safety Glass',
  'Tinted Solar Glass',
] as const;

const PRC01_CASES = FRAME_COLORS.flatMap((frameColor) =>
  GLASS_TYPES.map((glassType) => ({ frameColor, glassType })),
);

describe('App pricing characterisation', () => {
  let observers: PreviewObserverScope;

  beforeEach(() => {
    observers = installPreviewObservers();
  });

  afterEach(() => {
    observers.restore();
    vi.restoreAllMocks();
  });

  function setSelectValue(
    fixture: ComponentFixture<App>,
    selector: string,
    value: string,
  ): void {
    const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>(
      selector,
    )!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
  }

  function commitDimensionInput(
    fixture: ComponentFixture<App>,
    selector: string,
    rawValue: string,
  ): void {
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      selector,
    )!;
    input.value = rawValue;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  // PRC-01: records existing placeholder pricing (width * height * 0.015) per Q2; does not endorse it.
  it.each(PRC01_CASES)(
    'PRC-01 keeps rendered price 18000.00 for $frameColor + $glassType at 1200x1000',
    async ({ frameColor, glassType }) => {
      const { fixture } = await setupAppFixture();
      try {
        setSelectValue(fixture, '#frameColor', frameColor);
        setSelectValue(fixture, '#glassType', glassType);
        fixture.detectChanges();
        await fixture.whenStable();

        const quoteText = (fixture.nativeElement as HTMLElement)
          .querySelector('.quote__number')
          ?.textContent?.trim();
        expect(quoteText).toBe('18000.00');
      } finally {
        fixture.destroy();
      }
    },
  );

  it.each([
    {
      row: 'a',
      width: 1201,
      height: 999,
      expectedText: '17996.99',
      note: 'matches half-up 1799699 cents',
    },
    {
      row: 'b',
      width: 301,
      height: 301,
      expectedText: '1359.01',
      // DEFECT-LABELLED: rounds down relative to exact half-up 135902 cents (1359.02); see FP-01.
      note: 'DEFECT-LABELLED rounds down vs half-up 1359.02',
    },
    {
      row: 'c',
      width: 333,
      height: 333,
      expectedText: '1663.34',
      note: 'matches half-up 166334 cents',
    },
    {
      row: 'd',
      width: 999,
      height: 1001,
      expectedText: '14999.98',
      // DEFECT-LABELLED: rounds down relative to exact half-up 1499999 cents (14999.99); see FP-01.
      note: 'DEFECT-LABELLED rounds down vs half-up 14999.99',
    },
    {
      row: 'e',
      width: 4000,
      height: 1000,
      expectedText: '60000.00',
      note: 'exact integer cents',
    },
  ])(
    'P-03 row $row ($width x $height) renders $expectedText ($note)',
    async ({ width, height, expectedText }) => {
      const { fixture } = await setupAppFixture();
      try {
        commitDimensionInput(fixture, '#width', String(width));
        commitDimensionInput(fixture, '#height', String(height));
        fixture.detectChanges();
        await fixture.whenStable();

        const quoteText = (fixture.nativeElement as HTMLElement)
          .querySelector('.quote__number')
          ?.textContent?.trim();
        expect(quoteText).toBe(expectedText);
      } finally {
        fixture.destroy();
      }
    },
  );
});
