export type ConflictResolver = (saveAnyway: boolean) => void;

let resolver: ConflictResolver | null = null;

export function setConflictResolver(fn: ConflictResolver | null): void {
  resolver = fn;
}

export function resolveConflict(saveAnyway: boolean): void {
  const fn = resolver;
  resolver = null;
  fn?.(saveAnyway);
}
