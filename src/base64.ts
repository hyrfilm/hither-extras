// btoa and atob use one character per byte. Bound the argument count for large files.
export const base64 = {
  encode(bytes: Uint8Array) {
    const chunk = 16_384
    let data = ""
    for (let i = 0; i < bytes.length; i += chunk) {
      data += String.fromCharCode(...bytes.subarray(i, i + chunk))
    }
    return btoa(data)
  },
  decode(text: string) {
    const data = atob(text)
    const bytes = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
    return bytes
  },
}
