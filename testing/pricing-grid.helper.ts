// M0-HELPER-MARKER-PRICING-GRID

export interface PricingGridResult {
  total: number;
  mismatches: number;
  down: number;
  up: number;
  fingerprint: string;
}

const FNV1A_OFFSET_BASIS = 0x811c9dc5;
const FNV1A_PRIME = 0x01000193;

function feedFnv1aAscii(hash: number, text: string): number {
  let h = hash >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, FNV1A_PRIME) >>> 0;
  }
  return h;
}

export function fnv1a32(input: string): string {
  return feedFnv1aAscii(FNV1A_OFFSET_BASIS, input).toString(16).padStart(8, '0');
}

export function computeReferenceCents(width: number, height: number): number {
  return Math.floor((3 * width * height + 1) / 2);
}

export function computePricingGrid(): PricingGridResult {
  let total = 0;
  let mismatches = 0;
  let down = 0;
  let up = 0;
  let hash = FNV1A_OFFSET_BASIS;

  for (let w = 300; w <= 4000; w += 1) {
    for (let h = 300; h <= 3000; h += 1) {
      total += 1;
      const prod = (w * h * 0.015).toFixed(2);
      const prodCents = prod.replace('.', '');
      const refCents = computeReferenceCents(w, h);
      const refStr = String(refCents);

      if (refStr !== prodCents) {
        mismatches += 1;
        if (Number(prodCents) < refCents) {
          down += 1;
        } else {
          up += 1;
        }
      }

      const record = w + ',' + h + ',' + refStr + ',' + prodCents + '\n';
      hash = feedFnv1aAscii(hash, record);
    }
  }

  return {
    total,
    mismatches,
    down,
    up,
    fingerprint: hash.toString(16).padStart(8, '0'),
  };
}
