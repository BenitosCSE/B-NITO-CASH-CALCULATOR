/**
 * Utility for client-side PIN hashing using Web Crypto API SHA-256
 */
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`beni_salt_${pin}_secure_app`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return true; // No PIN set yet
  const hash = await hashPin(pin);
  return hash === storedHash;
}
