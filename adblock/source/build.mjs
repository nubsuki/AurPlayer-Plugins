// Rebuilds the engine, then the plugin with the newest scriptlets and lists.
// Run: node build.mjs (needs Rust with the wasm32-unknown-unknown target)
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { buildPlugin } from "../rules.js";

const SOURCE = import.meta.dirname;
const PLUGIN = dirname(SOURCE);
const UBLOCK = join(SOURCE, "downloads");
const TARGET = "wasm32-unknown-unknown";

const download = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url} (${response.status})`);
  return response;
};

// Downloads uBlock Origin's scriptlets.js and the files it imports.
async function downloadScriptlets(version) {
  rmSync(UBLOCK, { recursive: true, force: true });
  mkdirSync(join(UBLOCK, "resources"), { recursive: true });
  writeFileSync(join(UBLOCK, "package.json"), '{ "type": "module" }');

  const files = new Set(["resources/scriptlets.js"]);
  for (const file of files) {
    if (!/^(resources\/)?[\w-]+\.js$/.test(file)) throw new Error(`Unexpected import: ${file}`);
    const url = `https://raw.githubusercontent.com/gorhill/uBlock/${version}/src/js/${file}`;
    const code = await (await download(url)).text();
    writeFileSync(join(UBLOCK, file), code);
    for (const [, path] of code.matchAll(/^(?:import|\}|import .*) ?(?:.* )?(?:from )?'(\.[^']+)';$/gm)) {
      files.add(posix.join(posix.dirname(file), path));
    }
  }
}

console.log("Building the engine...");
execFileSync("cargo", ["build", "--release", "--target", TARGET], { cwd: SOURCE, stdio: "inherit" });
copyFileSync(join(SOURCE, "target", TARGET, "release", "engine.wasm"), join(PLUGIN, "engine.wasm"));

console.log("Downloading uBlock Origin's scriptlets...");
const release = await download("https://api.github.com/repos/gorhill/uBlock/releases/latest");
const { tag_name: version } = await release.json();
await downloadScriptlets(version);
// This runs downloaded code, so it may only read this folder.
const converted = execFileSync(process.execPath, [
  "--permission", `--allow-fs-read=${SOURCE}`,
  join(SOURCE, "scriptlets.mjs"), join(UBLOCK, "resources", "scriptlets.js"),
], { maxBuffer: 1e8 });
const scriptlets = { version, scriptlets: JSON.parse(converted) };
writeFileSync(join(PLUGIN, "scriptlets.json"), JSON.stringify(scriptlets));

console.log("Building the plugin with the current lists...");
const { script, details } = await buildPlugin({
  engine: readFileSync(join(PLUGIN, "engine.wasm")),
  scriptlets,
  template: readFileSync(join(PLUGIN, "template.js"), "utf8"),
});
const manifest = JSON.parse(readFileSync(join(PLUGIN, "plugin.json"), "utf8"));
writeFileSync(join(PLUGIN, "main.js"), script);
writeFileSync(join(PLUGIN, "plugin.json"), `${JSON.stringify({ ...manifest, details }, null, 2)}\n`);
console.log("Done:", Object.fromEntries(details.map(({ label, value }) => [label, value])));
