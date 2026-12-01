/**
 * A SHA-256 fingerprint of a generated document, as lowercase hex.
 *
 * It lets the audit log hold proof that a particular file was produced at a
 * particular time without holding the file: the fingerprint cannot be turned
 * back into the document, and it changes if a single byte of the file does.
 */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
