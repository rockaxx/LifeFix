export const allowedFileTypes = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const;
export const maxFileBytes = 4 * 1024 * 1024;
export const maxQueryLength = 6000;

export function hasFileSignature(type: string, bytes: Uint8Array) {
  const matches = (signature: number[], offset = 0) => signature.every((byte, index) => bytes[index + offset] === byte);
  switch (type) {
    case "image/jpeg": return matches([255, 216, 255]);
    case "image/png": return matches([137, 80, 78, 71, 13, 10, 26, 10]);
    case "image/webp": return matches([82, 73, 70, 70]) && matches([87, 69, 66, 80], 8);
    case "application/pdf": return matches([37, 80, 68, 70, 45]);
    default: return false;
  }
}

export function sanitizeOfferUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}
