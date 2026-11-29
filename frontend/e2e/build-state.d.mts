export function stampPath(root: string): string;
export function staleReason(
  root: string,
  backendUrl: string,
): "no build" | "inputs changed" | "BACKEND_URL changed" | null;
