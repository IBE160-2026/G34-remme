export function stampPath(root: string): string;
export function snapshot(
  root: string,
  backendUrl: string,
): { backendUrl: string; inputsAt: number; envHash: string };
export function staleReason(
  root: string,
  backendUrl: string,
): "no build" | "inputs changed" | ".env files changed" | "BACKEND_URL changed" | null;
