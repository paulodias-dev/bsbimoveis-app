// Avoid evaluating native map modules in browsers. Callers render their own fallback.
export default function NativeMap() {
  return null;
}
export function Marker() {
  return null;
}
