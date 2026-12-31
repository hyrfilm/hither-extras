# Hither Extras

Convert JSON, JSON5 and bytes to and from text. Bundle a directory of starter files for [Hither](https://github.com/hyrfilm/hither) without losing the author's formatting. The codecs also work on their own.

## Read a value and keep the source

```js
import { createVfs } from "hither"
import { json5 } from "hither-extras"

const path = "/recipes/tea.json5"
const original = "// Brew slowly\n{ minutes: 3, }\n"
const fs = createVfs({ files: { [path]: original } })

const text = fs.read(path)
if (text !== undefined) console.log(json5.decode(text)) // { minutes: 3 }

fs.write(path, json5.encode({ minutes: 4 }))
fs.reset(path)
fs.read(path) === original // true, including the comment and final newline
```

Reading a value leaves the source alone. Encoding a value creates fresh text and loses comments. For a source editor, validate the draft and pass the draft itself to `fs.write`.

| Codec | `encode(value)` produces | `decode(text)` returns |
| --- | --- | --- |
| `json` | Standard JSON | A parsed value |
| `json5` | JSON5 | A parsed value, accepting comments, unquoted keys and trailing commas |
| `base64` | Standard Base64 from a `Uint8Array` | A `Uint8Array` |

Both JSON decoders return `unknown` in TypeScript. Check the shape your app needs. A missing file gives `undefined` from Hither, an empty string fails JSON parsing, and `"null"` decodes to `null`.

Both JSON encoders accept an optional indentation width, as in `json.encode(value, 2)`. Encoding a top-level `undefined` throws before `fs.write` runs. Base64 uses the platform's `btoa` and `atob`.

## Bundle a directory with Vite

```text
image/
  recipes/tea.json5
  settings.json
  icons/cup.png
  welcome
```

In a Node build script or Vite config, choose binary files and any checks for text files. Both callbacks receive **absolute** paths.

```js
// vite.config.js
import { buildImage, json, json5 } from "hither-extras"
import { readDirectory } from "hither-extras/node"

const image = buildImage(readDirectory("image"), {
  isBinary: path => path.startsWith("/icons/"),
  validate(path, text) {
    if (path === "/settings.json") json.decode(text)
    if (path.startsWith("/recipes/")) {
      const recipe = json5.decode(text)
      if (!Number.isFinite(recipe?.minutes)) throw new Error("Expected a duration in minutes")
    }
  },
})

export default { define: { "import.meta.env.IMAGE": JSON.stringify(image) } }
```

Restart Vite after editing the directory. The result is a plain `{ files, base64Paths }` object. In the browser, open the bundled files with Hither and keep edits in local storage.

```js
import { createVfs, webStorage } from "hither"
import { base64 } from "hither-extras"

const { files, base64Paths } = import.meta.env.IMAGE
const fs = createVfs({ files, overlay: webStorage(localStorage, "pantry") })
fs.read("/welcome") // plain text
base64Paths         // ["/icons/cup.png"]

const icon = fs.read("/icons/cup.png")
if (icon !== undefined) {
  const bytes = base64.decode(icon)
  fs.write("/icons/copy.png", base64.encode(bytes))
}
```

`base64Paths` describes only the bundled files. Your app chooses how to read files it adds later.

## Supply your own bytes

```js
import { buildImage } from "hither-extras"

const image = buildImage([
  ["notes/today", new TextEncoder().encode("Hello")],
  ["data/logo", Uint8Array.of(0, 255)],
], { isBinary: path => path.startsWith("/data/") })

// image.files        { "/notes/today": "Hello", "/data/logo": "AP8=" }
// image.base64Paths  ["/data/logo"]
```

- `buildImage(entries)` takes any iterable of relative path and byte pairs. Use distinct slash-separated paths without empty, `.` or `..` parts, backslashes or control characters. Each gets one leading slash. A file cannot also be a parent directory, regardless of entry order.
- `isBinary(path)` selects files to encode as Base64. They skip text validation. All other files must be valid UTF-8. The builder preserves comments, whitespace, line endings and any leading byte order mark.
- `validate(path, text)` is optional and synchronous. Throw to reject a file. The builder ignores the return value and keeps the original text. A decoding or validation error includes the path and the original `cause`.
- `readDirectory(directory)` walks regular files synchronously, yielding relative paths with forward slashes. Only `hither-extras/node` reads the filesystem. The main import works in browsers.

## Updating from the earlier API

For `json` and `json5`, replace `parse` with `decode` and `stringify` with `encode`. The short form `buildImage(entries, isBinary)` still works. Filenames no longer trigger parsing. To keep the previous checks, pass this `validate` function alongside `isBinary`.

```js
function validate(path, text) {
  if (path.endsWith(".json")) json.decode(text)
  if (path.endsWith(".json5")) json5.decode(text)
}
```

## Install and check locally

Use Node 22.12+ or 24. Run `npm ci` and `npm pack` in this directory. In your app, run `npm install /path/to/hither-extras-0.1.0.tgz`. The examples using Hither also need `npm install github:hyrfilm/hither`.

Run `npm run build` for the JavaScript and declarations, then `npm test` for Node. For browser checks, run `npx playwright install chromium` once and then `npm run test:browser`. To use an existing browser instead, set `CHROMIUM_PATH` to its executable.
