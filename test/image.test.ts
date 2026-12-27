import * as fc from "fast-check"
import { createVfs, routed } from "hither"
import { expect, test } from "vitest"
import { base64, buildImage, json, json5 } from "../src/index.js"

const utf8 = new TextEncoder()

test("open the image in Hither, edit a recipe, then recover its original text", () => {
  const recipe = "// Brew slowly\r\n{ minutes: 3, }\r\n"
  const image = buildImage([
    ["recipes/tea.json5", utf8.encode(recipe)],
    ["settings.json", utf8.encode('{"cups":2}')],
    ["welcome", utf8.encode("Good morning!")],
    ["icons/cup", Uint8Array.of(0, 255)],
  ], path => path.startsWith("/icons/"))

  const edits = new Map<string, string | null>()
  const fs = createVfs({ files: image.files, overlay: routed({ "/recipes": edits }, new Map()) })
  expect(fs.read("/welcome")).toBe("Good morning!")
  expect(json.parse(fs.read("/settings.json")!)).toEqual({ cups: 2 })
  expect(image.base64Paths).toEqual(["/icons/cup"])
  expect(base64.decode(fs.read("/icons/cup")!)).toEqual(Uint8Array.of(0, 255))

  const path = "/recipes/tea.json5"
  expect(json5.parse(fs.read(path)!)).toEqual({ minutes: 3 })
  fs.write(path, json5.stringify({ minutes: 4 }))
  expect(edits.get(path)).toBe(fs.read(path))
  fs.reset(path)
  expect(edits.size).toBe(0)
  expect(fs.read(path)).toBe(recipe)
})

test("invalid JSON, JSON5 and UTF-8 identify the offending file", () => {
  expect(() => buildImage([["a.json", utf8.encode("{x:1}")]])).toThrow("/a.json")
  expect(() => buildImage([["b.json5", utf8.encode("{")]])).toThrow("/b.json5")
  expect(() => buildImage([["c", Uint8Array.of(255)]])).toThrow("/c")
})

test("reject ambiguous, absolute and duplicate paths before they can replace a file", () => {
  const empty = new Uint8Array()
  for (const name of ["", "/a", "a//b", "a/../b", "./a", "a/", "a\\b", "a\0b"]) {
    expect(() => buildImage([[name, empty]])).toThrow()
  }
  expect(() => buildImage([["a", empty], ["a", empty]])).toThrow("/a")
})

test("a file cannot also be a directory, in either entry order", () => {
  const file = ["recipes", new Uint8Array()] as const
  const recipe = ["recipes/tea.json5", utf8.encode("{ minutes: 3 }")] as const
  expect(() => buildImage([file, recipe])).toThrow("/recipes is a file")
  expect(() => buildImage([recipe, file])).toThrow("/recipes is a file")
})

test("binary selection is explicit, even for a valid UTF-8 string or a JSON filename", () => {
  const image = buildImage([["hello.json", utf8.encode("Hello")]], () => true)
  expect(image).toEqual({ files: { "/hello.json": "SGVsbG8=" }, base64Paths: ["/hello.json"] })
})

test("arbitrary text and bytes keep their paths through an image and a Hither edit/reset", () => {
  const name = fc.stringMatching(/^[a-zA-Z0-9_-]{1,16}$/)
  fc.assert(fc.property(name, fc.string({ unit: "binary" }), fc.uint8Array(), (name, text, bytes) => {
    const image = buildImage([
      [`notes/${name}`, utf8.encode(text)],
      [`data/${name}`, bytes],
    ], path => path.startsWith("/data/"))
    const fs = createVfs(image)
    const note = `/notes/${name}`
    expect(image.base64Paths).toEqual([`/data/${name}`])
    expect(base64.decode(fs.read(`/data/${name}`)!)).toEqual(bytes)
    fs.write(note, text + "!")
    fs.reset(note)
    expect(fs.read(note)).toBe(text)
  }))
})
