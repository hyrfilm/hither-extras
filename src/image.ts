import { base64 } from "./base64.js"

function absolute(name: string) {
  const invalid = name.split("/").some(part => !part || part === "." || part === "..")
  if (invalid || /[\\\u0000-\u001f\u007f]/.test(name)) {
    throw new TypeError(`Expected a relative file path, got ${JSON.stringify(name)}`)
  }
  return "/" + name
}

type IsBinary = (path: string) => boolean

/** Both callbacks receive absolute paths. Throw in validate to reject a text file. */
export function buildImage(
  entries: Iterable<readonly [relativePath: string, bytes: Uint8Array]>,
  options: IsBinary | {
    isBinary?: IsBinary
    validate?: (path: string, text: string) => void
  } = {},
) {
  const { isBinary, validate } = typeof options === "function" ? { isBinary: options } : options
  const files: Record<string, string> = {}
  const base64Paths: string[] = []
  // Fail on invalid UTF-8 and keep any leading byte order mark in the original text.
  const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })

  for (const [name, bytes] of entries) {
    const path = absolute(name)
    if (Object.hasOwn(files, path)) throw new Error(`Duplicate file: ${path}`)
    if (isBinary?.(path)) {
      files[path] = base64.encode(bytes)
      base64Paths.push(path)
      continue
    }

    try {
      const text = utf8.decode(bytes)
      validate?.(path, text)
      files[path] = text
    } catch (cause) {
      throw new Error(`Cannot read ${path}: ${cause}`, { cause })
    }
  }

  // Check the complete image because a parent file can arrive after its children.
  for (const path of Object.keys(files)) {
    let parent = ""
    for (const part of path.split("/").slice(1, -1)) {
      parent += "/" + part
      if (Object.hasOwn(files, parent)) throw new Error(`Cannot build ${path}: ${parent} is a file`)
    }
  }

  return { files, base64Paths }
}
