export function encodeBase64(input: string): string {
  return Buffer.from(input, 'utf-8').toString('base64');
}

export function decodeBase64(encoded: string): string {
  return Buffer.from(encoded, 'base64').toString('utf-8');
}

export function isValidBase64Buffer(str: string): boolean {
  try {
    const decoded = Buffer.from(str, 'base64').toString('utf-8');
    return Buffer.from(decoded, 'utf-8').toString('base64') === str;
  } catch {
    return false;
  }
}
