export function vibrate(pattern: number | number[] = 10) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

export function vibrateLight() {
  vibrate(8);
}

export function vibrateMedium() {
  vibrate(15);
}

export function vibrateSuccess() {
  vibrate([10, 50, 10]);
}
