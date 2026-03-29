/**
 * Hash SHA-256 d'un numéro de téléphone normalisé.
 */
export async function hashPhone(phone: string): Promise<string> {
  const normalized = phone.replace(/\D/g, '')
  const encoded = new TextEncoder().encode(normalized)
  const buffer = await crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
