import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"

/** Yield regular files as relative slash-separated paths and their unmodified bytes. */
export function* readDirectory(directory: string): Generator<readonly [string, Uint8Array]> {
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const file = join(entry.parentPath, entry.name)
    const name = relative(directory, file).split(sep).join("/")
    yield [name, readFileSync(file)] as const
  }
}
