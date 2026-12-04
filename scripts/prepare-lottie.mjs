import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const runtime = dirname(require.resolve("@lottiefiles/dotlottie-web"));
const destination = new URL("../public/animations/", import.meta.url);

await mkdir(destination, { recursive: true });
await copyFile(join(runtime, "dotlottie-player.wasm"), new URL("dotlottie-player.wasm", destination));
