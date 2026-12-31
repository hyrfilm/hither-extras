# Hither Extras

Convert between text and JSON values, JSON5 values or bytes. The codecs work on their own. Use `buildImage` to bundle files for [Hither](https://github.com/hyrfilm/hither).

```js
import { json5 } from "hither-extras"

const source = "// Brew slowly\n{ minutes: 3, }\n"
const recipe = json5.decode(source)
recipe.minutes += 1
json5.encode(recipe) // "{minutes:4}"
```

## Codecs

| Import | `encode(value)` | `decode(text)` |
| --- | --- | --- |
| `json` | Standard JSON | Parsed value |
| `json5` | JSON5 | Parsed value, accepting comments, unquoted keys and trailing commas |
| `base64` | Standard Base64 from a `Uint8Array` | `Uint8Array` |

Both JSON decoders return `unknown` in TypeScript. Validate the shape in your application. Both encoders accept an optional indentation width, as in `json.encode(value, 2)`, and throw if a top-level value such as `undefined` produces no text. Base64 uses the platform's `btoa` and `atob`.

### Editing source

Encoding a value replaces the original formatting and comments. For a source editor, validate the draft and write the draft itself.

```js
import { createVfs } from "hither"
import { json5 } from "hither-extras"

const path = "/recipes/tea.json5"
const original = "// Brew slowly\n{ minutes: 3, }\n"
const fs = createVfs({ files: { [path]: original } })
const draft = original.replace("3", "4")

json5.decode(draft)   // throws on invalid syntax, before the write
fs.write(path, draft) // keeps the comment and final newline
fs.reset(path)
fs.read(path) === original // true
```

Check `fs.read(path) === undefined` for a missing file. Empty text fails JSON parsing. The text `"null"` decodes to `null`.

## Build an image

`buildImage(entries, options?)` accepts any iterable of `[relativePath, Uint8Array]` pairs. Each path is relative to the bundle directory. The builder adds a leading `/` to give every file an absolute path in Hither.

```js
import { base64, buildImage } from "hither-extras"

const image = buildImage([
  ["notes/today", new TextEncoder().encode("Hello")],
  ["data/logo", Uint8Array.of(0, 255)],
], { isBinary: path => path.startsWith("/data/") })

const bytes = base64.decode(image.files["/data/logo"])
```

![Node shows the bundled text, the Base64 path and the decoded bytes 0 and 255.](examples/image.gif)

The result is a serializable `{ files, base64Paths }`. Pass `files` to `createVfs`. The path list records which bundled files were encoded. Your app chooses how to interpret later edits.

- **Paths.** Use distinct names separated by forward slashes. Empty, `.` and `..` segments, backslashes and ASCII control characters are invalid. A file cannot also be a parent directory, regardless of entry order.
- **Binary.** `isBinary(path)` selects files for Base64 encoding. These files skip text validation. All other files must be valid UTF-8. The builder preserves whitespace, line endings and any leading byte order mark.
- **Validation.** Both callbacks receive absolute paths. Throw from `validate(path, text)` to reject a text file. The check runs synchronously. The builder ignores its return value and retains the source. UTF-8 and validation errors include the file path and original `cause`.

## Bundle a directory with Vite

`readDirectory(directory)` walks regular files synchronously and yields relative paths and unmodified bytes. Import it from `hither-extras/node` in a Node build script or Vite config. The root import works in browsers.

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

Restart Vite after editing the directory. In the browser, a file such as `image/icons/cup.png` is available at `/icons/cup.png`.

```js
import { createVfs, webStorage } from "hither"
import { base64 } from "hither-extras"

const { files } = import.meta.env.IMAGE
const fs = createVfs({ files, overlay: webStorage(localStorage, "pantry") })
const icon = fs.read("/icons/cup.png")
if (icon !== undefined) {
  const bytes = base64.decode(icon)
  fs.write("/icons/copy.png", base64.encode(bytes))
}
```

## Updating from the earlier API

For `json` and `json5`, replace `parse` with `decode` and `stringify` with `encode`. The short form `buildImage(entries, isBinary)` still works. Filenames no longer trigger parsing. To keep the previous checks, pass this `validate` function alongside `isBinary`.

```js
function validate(path, text) {
  if (path.endsWith(".json")) json.decode(text)
  if (path.endsWith(".json5")) json5.decode(text)
}
```

## Install and verify

In a source checkout, use Node 22.12+ or 24 and npm. Set `CHROMIUM_PATH` to an installed executable or run `npx playwright install chromium` after `npm ci`.

```sh
npm ci
npm run build
npm test
npm run test:browser
npm pack
```

Install the resulting archive in your app with `npm install /path/to/hither-extras-0.1.0.tgz`. Examples using Hither also require `npm install github:hyrfilm/hither`.

`npm run coverage` runs the Node and Chromium suites together. Open `coverage/lcov-report/index.html` locally. CI sends `coverage/lcov.info` to Codecov only for public repositories. Protected branches may require a [`CODECOV_TOKEN` secret](https://docs.codecov.com/docs/codecov-tokens). The upload is nonblocking, so check its step separately from the tests.

[Hither Extras agent skill](skills/hither-extras/SKILL.md)
