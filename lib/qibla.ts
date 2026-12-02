export function hasQiblaBearing(bearing: number | null): bearing is number {
  return bearing !== null && Number.isFinite(bearing);
}
