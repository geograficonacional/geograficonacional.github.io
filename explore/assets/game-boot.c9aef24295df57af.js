{
const clientWasmURL = "assets/classes.6bd8f2ea6ab05fb4.wasm.br";
const wasmOptions = { builtins: ["js-string"] };
let decoderReady;

async function fetchAsset(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${url} (HTTP ${response.status})`);
    }
    return response;
}

function brotliStream() {
    try {
        return new DecompressionStream("brotli");
    } catch {
        return null;
    }
}

async function readBrotliWasm(url) {
    const stream = brotliStream();
    const response = await fetchAsset(url);
    if (stream && response.body) {
        const unpacked = response.body.pipeThrough(stream);
        return new Response(unpacked).arrayBuffer();
    }
    decoderReady ??= fetchAsset("assets/brotli-decoder.79b29cb1790560f0.wasm")
        .then(response => response.arrayBuffer())
        .then(module => window.__eagBrotli.initSync({ module }));
    const [compressed] = await Promise.all([response.arrayBuffer(), decoderReady]);
    return window.__eagBrotli.decompress(new Uint8Array(compressed));
}

async function compileBrotliWasm(url) {
    const stream = brotliStream();
    if (stream && typeof WebAssembly.compileStreaming === "function") {
        const response = await fetchAsset(url);
        const unpacked = new Response(response.body.pipeThrough(stream), {
            headers: { "Content-Type": "application/wasm" }
        });
        return WebAssembly.compileStreaming(unpacked, wasmOptions);
    }
    return WebAssembly.compile(await readBrotliWasm(url), wasmOptions);
}

function compileWorker(enabled, url) {
    if (!enabled) return Promise.resolve(null);
    return compileBrotliWasm(url).catch(error => {
        window.__log.push(`W:[shell] Worker module unavailable (${url}): ${error}`);
        return null;
    });
}


		(async () => {
			try {
				// Compile once so worker instances can reuse the module.
				let tv;
				try {
					if (typeof window.__eaglerWasmGCInstantiate !== "function") {
						throw new Error("worker-bootstrap.js helper missing");
					}
						const options = window.eaglercraftXOpts;
					const [module, meshModule, serverModule] = await Promise.all([
					    compileBrotliWasm(clientWasmURL),
					    compileWorker(options.meshWorkers, "assets/mesh-worker.5a15768fc2d21871.wasm.br"),
					    compileWorker(options.serverWorker, "assets/server-worker.73cc6b697da89271.wasm.br")
					]);
					window.__eaglerWasmModule = module;
					window.__eaglerMeshWasmModule = meshModule;
					window.__eaglerServerWasmModule = serverModule;
					window.__eaglerWasmRuntimeURL = new URL("assets/teavm-runtime.ed80943324ecccc0.js", document.baseURI).href;
					window.__eaglerWasmWorkerBootstrapURL = new URL("assets/worker-bootstrap.5240ae1d8dc30e16.js", document.baseURI).href;
					window.__eaglerWasmServerWorkerBootstrapURL = window.__eaglerWasmWorkerBootstrapURL;
					tv = await window.__eaglerWasmGCInstantiate(module, { installImports(i) {} });
				} catch (helperErr) {
					// Fall back to TeaVM loading without workers.
					window.__log.push("W:[shell] compile-once path unavailable (" + helperErr + "); TeaVM.wasmGC.load fallback (workers disabled)");
					window.__eaglerWasmModule = null;
					window.__eaglerMeshWasmModule = null;
					window.__eaglerServerWasmModule = null;
					tv = await TeaVM.wasmGC.load(await readBrotliWasm(clientWasmURL), { installImports(i) {} });
					window.__log.push("L:[shell] wasm compileStreaming path OK");
				}
				window.__loaded = true;
				window.__eaglerCrashJournal.stage("wasm-instantiated");
				window.__tv = tv; // Exposes Wasm memory to diagnostics.
				window.__log.push("L:[shell] wasm compiled + instantiated");
				const main = tv.exports && tv.exports.main;
				if (typeof main !== "function") { window.__log.push("E:[shell] no exports.main"); return; }

				// Remove the splash after the first frame.
				const load = document.getElementById("loading_screen");
				const t0 = Date.now();
				let eagtekGone = false;
				(function poll() {
					const crashed = document.querySelector("._eaglercraftX_crash_element");
					if (crashed !== null || Date.now() - t0 > 300000) {
						if (load && load.parentNode) { load.parentNode.removeChild(load); }
						document.body.style.backgroundColor = "black";
						return;
					}
					// The first real frame is Minecraft's native red Mojang loading
					// overlay. Fade the 1.8 Wasm-GC shell away to reveal it.
					if (!eagtekGone && window.__eaglerGameReady === true) {
						window.__eaglerCrashJournal.stage("game-ready");
						eagtekGone = true;
						if (load) {
							load.classList.add("is-ready");
							setTimeout(function () { load.style.display = "none"; }, 200);
						}
						document.body.style.backgroundColor = "black";
						return;
					}
					setTimeout(poll, 150);
				})();

				// Let the early-load layer paint before synchronous startup.
				setTimeout(() => {
					try {
						window.__eaglerCrashJournal.stage("java-main");
						main([]);
						window.__log.push("L:[shell] main([]) returned");
					} catch (e) {
						window.__err = (e && (e.name + ": " + e.message)) || String(e);
						console.error("SHELL_ERR " + window.__err + (e && e.stack ? "\n" + e.stack : ""));
						window.__eaglerShowShellCrash(e);
					}
				}, 60);
			} catch (e) {
				window.__err = (e && (e.name + ": " + e.message)) || String(e);
				console.error("SHELL_ERR " + window.__err + (e && e.stack ? "\n" + e.stack : ""));
				window.__eaglerShowShellCrash(e);
			}
		})();
	
}
