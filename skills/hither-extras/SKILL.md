---
name: hither-extras
description: Use or maintain Hither Extras for JSON, JSON5 and Base64 conversion, text image validation or bundling a directory for a browser.
---

# Hither Extras

Choose the boundary where the application needs a value. Import `json`, `json5`, `base64` and `buildImage` from `"hither-extras"`. Use `readDirectory` from `"hither-extras/node"` only in Node.

- **Value edits.** [Decode](../../README.md#codecs) after checking for a missing file. Validate parsed values in the caller. Encode once before writing. Verify a rejected value leaves the previous text intact.
- **Source edits.** [Validate the draft](../../README.md#editing-source) and write it verbatim. Check comments and line endings after save and reset.
- **Images.** [Choose binary files explicitly](../../README.md#build-an-image). Supply relative names and match absolute paths in callbacks. Throw synchronously to reject invalid text. Test byte equality after Base64 decoding and the offending path on failure.
- **Directories.** Follow the [Vite example](../../README.md#bundle-a-directory-with-vite). Exercise both the build and the browser import with a real directory.

In a source checkout, test through `src/index.ts` and `src/node/index.ts`. Use a readable example for each new behavior and fast-check for invariants across many inputs. Return or await each generated check. Run the [package checks](../../README.md#install-and-verify) and verify both imports from the installed archive.
