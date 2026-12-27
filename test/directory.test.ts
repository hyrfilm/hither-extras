import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test } from "vitest"
import { buildImage } from "../src/index.js"
import { readDirectory } from "../src/node/index.js"

test("a directory becomes a portable image with the same relative layout", ({ onTestFinished }) => {
  const root = mkdtempSync(join(tmpdir(), "hither-extras-"))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, "café"))
  writeFileSync(join(root, "café", "tea list.txt"), "\uFEFFJasmine\r\n")
  writeFileSync(join(root, "logo.bin"), Uint8Array.of(1, 2, 3))

  const image = buildImage(readDirectory(root), path => path.endsWith(".bin"))
  expect(image.files).toEqual({ "/café/tea list.txt": "\uFEFFJasmine\r\n", "/logo.bin": "AQID" })
  expect(image.base64Paths).toEqual(["/logo.bin"])
})
