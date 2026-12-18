// M0-HELPER-MARKER-BROWSER-MOCKS

import { vi } from 'vitest';

export function mockElementSize(element: HTMLElement, width: number, height: number): void {
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(element, 'clientHeight', { configurable: true, value: height });
}

export function mockCanvasRect(
  canvas: HTMLCanvasElement,
  width = 600,
  height = 320,
): ReturnType<typeof vi.spyOn> {
  mockElementSize(canvas, width, height);
  return vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

export interface PointerCaptureSpies {
  setPointerCaptureSpy: ReturnType<typeof vi.fn>;
  releasePointerCaptureSpy: ReturnType<typeof vi.fn>;
  hasPointerCaptureSpy: ReturnType<typeof vi.fn>;
}

export function mockPointerCapture(
  canvas: HTMLCanvasElement,
  initialHasCapture = true,
): PointerCaptureSpies {
  const setPointerCaptureSpy = vi.fn();
  const releasePointerCaptureSpy = vi.fn();
  const hasPointerCaptureSpy = vi.fn(() => initialHasCapture);

  Object.defineProperty(canvas, 'setPointerCapture', {
    configurable: true,
    value: setPointerCaptureSpy,
  });
  Object.defineProperty(canvas, 'releasePointerCapture', {
    configurable: true,
    value: releasePointerCaptureSpy,
  });
  Object.defineProperty(canvas, 'hasPointerCapture', {
    configurable: true,
    value: hasPointerCaptureSpy,
  });

  return {
    setPointerCaptureSpy,
    releasePointerCaptureSpy,
    hasPointerCaptureSpy,
  };
}

export function overrideDevicePixelRatio(value: number): () => void {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  Object.defineProperty(window, 'devicePixelRatio', {
    configurable: true,
    writable: true,
    value,
  });

  return () => {
    if (originalDescriptor) {
      Object.defineProperty(window, 'devicePixelRatio', originalDescriptor);
    } else {
      delete (window as { devicePixelRatio?: number }).devicePixelRatio;
    }
  };
}

export interface ConsoleSpies {
  errorSpy: ReturnType<typeof vi.spyOn>;
  warnSpy: ReturnType<typeof vi.spyOn>;
}

export function installConsoleSpies(): ConsoleSpies {
  return {
    errorSpy: vi.spyOn(console, 'error'),
    warnSpy: vi.spyOn(console, 'warn'),
  };
}
