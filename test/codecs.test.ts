import * as fc from "fast-check"
import { expect, test } from "vitest"
import { base64, json, json5 } from "../src/index.js"

test("read and write JSON, including a top-level null", () => {
  expect(json.decode('{"title":"Oolong"}')).toEqual({ title: "Oolong" })
  expect(json.encode({ cups: 2 }, 2)).toBe('{\n  "cups": 2\n}')
  expect(json.decode(json.encode(null))).toBeNull()
  expect(() => json.encode(undefined)).toThrow(TypeError)
})

test("JSON5 accepts comments, unquoted keys and trailing commas", () => {
  const source = "// Pantry\n{ tea: 'jasmine', }"
  expect(json5.decode(source)).toEqual({ tea: "jasmine" })
  expect(json5.decode(json5.encode(null))).toBeNull()
  expect(() => json.decode(source)).toThrow()
  expect(() => json5.encode(undefined)).toThrow(TypeError)
})

test("Base64 uses the standard alphabet and padding, even for a slice of a buffer", () => {
  const bytes = Uint8Array.of(0, 251, 255, 0).subarray(1, 3)
  expect(base64.encode(bytes)).toBe("+/8=")
  expect(base64.decode("+/8=")).toEqual(bytes)
  expect(() => base64.decode("!")).toThrow()
})

test("decoded bytes can go straight into a Blob", async () => {
  const bytes: Uint8Array = Uint8Array.of(0, 255)
  const blob = new Blob([base64.decode(base64.encode(bytes))])
  expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes)
})

test("a large file crosses the encoder's chunk boundaries intact", () => {
  const bytes = Uint8Array.from({ length: 250_001 }, (_, i) => i % 256)
  const decoded = base64.decode(base64.encode(bytes))
  expect(decoded.length).toBe(bytes.length)
  expect(decoded.every((byte, i) => byte === bytes[i])).toBe(true)
})

test("arbitrary bytes round-trip through Base64", () => {
  return fc.assert(fc.property(fc.uint8Array(), bytes => {
    expect(base64.decode(base64.encode(bytes))).toEqual(bytes)
  }))
})

test("both serializers round-trip JSON values with JSON's normalization of negative zero", () => {
  return fc.assert(fc.property(fc.jsonValue(), value => {
    const expected = JSON.parse(JSON.stringify(value))
    expect(json.decode(json.encode(value))).toEqual(expected)
    expect(json5.decode(json5.encode(value))).toEqual(expected)
  }))
})
