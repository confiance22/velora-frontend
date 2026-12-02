export type SceneId = 'ONE';
export type FinishId = 'onyx' | 'glacier' | 'sky';
export type BikeKind = 'city' | 'mountain' | 'electric';

export const FINISHES: Array<{ id: FinishId; label: string; hex: string }> = [
  { id: 'onyx', label: 'Onyx', hex: '#0C1117' },
  { id: 'glacier', label: 'Glacier', hex: '#F2F6FA' },
  { id: 'sky', label: 'Sky', hex: '#5CC8FF' },
];

export const KINDS: Array<{ id: BikeKind; label: string }> = [
  { id: 'city', label: 'City' },
  { id: 'mountain', label: 'Mountain' },
  { id: 'electric', label: 'Electric' },
];

function rgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  return [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/** Backend colours are free-form; map them onto the three rendered finishes. */
export function finishForColor(color?: string): FinishId {
  if (!color) return 'sky';
  let target: [number, number, number];
  try {
    target = rgb(color);
  } catch {
    return 'sky';
  }
  let best: FinishId = 'sky';
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const finish of FINISHES) {
    const candidate = rgb(finish.hex);
    const distance =
      (candidate[0] - target[0]) ** 2 +
      (candidate[1] - target[1]) ** 2 +
      (candidate[2] - target[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = finish.id;
    }
  }
  return best;
}

export function finishImage(color: string | undefined) {
  return `/finishes/${finishForColor(color)}.webp`;
}

export function finishLabel(color?: string) {
  return FINISHES.find((finish) => finish.id === finishForColor(color))?.label ?? 'Sky';
}
