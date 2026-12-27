# Hither Extras

Keep your starter files in a directory. Bundle them as a text image for [Hither](https://github.com/hyrfilm/hither). Read values and bytes only where you need them.

## Start with a file

```js
import { createVfs } from "hither"
import { json5 } from "hither-extras"

const path = "/recipes/tea.json5"
const fs = createVfs({ files: { [path]: "// Brew slowly\n{ minutes: 3, }" } })

json5.parse(fs.read(path))                     // { minutes: 3 }
fs.write(path, json5.stringify({ minutes: 4 }))
fs.reset(path)
fs.read(path)                                 // "// Brew slowly\n{ minutes: 3, }"
```

Use `json.parse(text)` and `json.stringify(value)` for standard JSON. Both serializers accept a second argument for indentation, such as `json.stringify(value, 2)`. They throw if a top-level value like `undefined` produces no text. Parsing returns `unknown` in TypeScript, so your application can check the shape. Rewriting a value loses comments. Edit the raw text to keep them.

## Bundle a directory

```text
image/
  recipes/tea.json5
  settings.json
  icons/cup.png
  welcome
```

In a Node build script or Vite config, choose binary files by **absolute** path.

```js
import { buildImage } from "hither-extras"
import { readDirectory } from "hither-extras/node"

const image = buildImage(readDirectory("image"), path => path.endsWith(".png"))

// In vite.config.js
export default { define: { "import.meta.env.IMAGE": image } }
```

Restart Vite after editing the directory. Alternatively, write `JSON.stringify(image)` to a file at build time. The image contains a flat `files` object and a `base64Paths` array, both suitable for JSON.

In the browser, the same Hither operations work on bundled files and later edits.

```js
import { createVfs, webStorage } from "hither"
import { base64, json } from "hither-extras"

const { files, base64Paths } = import.meta.env.IMAGE
const fs = createVfs({ files, overlay: webStorage(localStorage, "pantry") })
json.parse(fs.read("/settings.json"))
fs.read("/welcome")                            // plain text
base64Paths                                    // ["/icons/cup.png"]
const bytes = base64.decode(fs.read("/icons/cup.png"))
fs.write("/icons/copy.png", base64.encode(bytes))
```

`base64.encode` takes a `Uint8Array`. `base64.decode` returns one. They use standard Base64 with the platform’s `btoa` and `atob`. The path list describes the bundled files only. The app chooses how to read files it adds later.

## Supply your own bytes

```js
const image = buildImage([
  ["notes/today", new TextEncoder().encode("Hello")],
  ["data/logo", Uint8Array.of(0, 255)],
], path => path.startsWith("/data/"))

// image.files        { "/notes/today": "Hello", "/data/logo": "AP8=" }
// image.base64Paths  ["/data/logo"]
```

- `buildImage(entries, isBinary?)` accepts any iterable of relative path and byte pairs. Use distinct, slash-separated file paths with no empty, `.` or `..` components. Each gets one leading slash.
- A file cannot also be a directory. If you combine `recipes` and `recipes/tea.json5`, `buildImage` throws an error naming both paths, in either order.
- Select binary paths explicitly. All other files must be UTF-8. The builder checks lowercase `.json` and `.json5` files with the same parsers used at runtime, preserving the original text, comments and whitespace. A decoding error names the file.
- `readDirectory(directory)` walks regular files synchronously, yielding relative paths with forward slashes. Only the Node adapter reads the filesystem. The main import also works in browsers.

## Install and check locally

Use Node 22.12+ or 24. Run `npm ci` and `npm pack` in this directory. In your app, run `npm install /path/to/hither-extras-0.1.0.tgz`. The examples using Hither also need `npm install github:hyrfilm/hither`.

Run `npm test` for Node. For browser checks, run `npx playwright install chromium` once and then `npm run test:browser`. To use an existing browser instead, set `CHROMIUM_PATH` to its executable.
