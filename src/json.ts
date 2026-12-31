import JSON5 from "json5"

// Both serializers can return undefined for a top-level function or undefined.
// A successful write always needs text.
function asText(text: string | undefined) {
  if (text === undefined) throw new TypeError("Value has no JSON representation")
  return text
}

export const json = {
  decode(text: string): unknown {
    return JSON.parse(text)
  },
  encode(value: unknown, space?: number) {
    return asText(JSON.stringify(value, null, space))
  },
}

export const json5 = {
  decode(text: string): unknown {
    return JSON5.parse(text)
  },
  encode(value: unknown, space?: number) {
    return asText(JSON5.stringify(value, null, space))
  },
}
