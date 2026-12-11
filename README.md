# Eaglercraft 26.2 static web build

Publish the **contents of `site/`** to an HTTPS static host. The entry page is
`index.html`. Keep `assets/` beside it. There is no build command or server-side
game process for this client. Single-player uses the browser's own storage and
workers. Online multiplayer needs a separate Eaglercraft-compatible secure
WebSocket endpoint (`wss://`), such as your existing gateway or proxy.

## Run locally

From the unzipped folder, run:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a recent browser with
WebAssembly GC and WebGL 2 support. Use the HTTP URL so fetch and worker URLs
resolve on the same origin.

## Hosting and caching

- Upload the whole `site/` directory as static files and retain its directory
  structure. The largest file is the 24.72 MiB sound pack.
- Serve `index.html` with `Cache-Control: no-cache` and serve `assets/*` with
  `Cache-Control: public, max-age=31536000, immutable`. The supplied `_headers`
  file describes these rules for hosts that support that format when deploying
  at the domain root. On other hosts, or when using a URL subdirectory, set the
  equivalent rules for the paths you publish.
- Serve `.js` as JavaScript, `.css` as CSS, ordinary `.wasm` as
  `application/wasm`, and `.epk` and `.wasm.br` as binary files. The three
  `.wasm.br` files are delivered as Brotli archive bytes. **Leave
  `Content-Encoding` unset for these files** and keep them out of server rules
  that automatically treat `.br` extensions as precompressed HTTP sidecars.
  The client decompresses them with native browser support when available
  and uses its bundled decoder otherwise.
- Upload new assets before replacing the HTML. When changing a hashed
  file, assign a new filename and update its references, including embedded
  references in JavaScript and CSS. Keep old hashes while older pages may
  still be open. A change to the page or CSS can reuse the same game binaries
  and sound pack.

The executable game remains compiled WebAssembly. The page, loading-screen CSS,
JavaScript startup code, and worker entry point are separate files.
