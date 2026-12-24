// Converts uBlock Origin's scriptlets into the format that Brave's engine reads.
// Used by build.mjs.
import { pathToFileURL } from "node:url";

const { builtinScriptlets } = await import(pathToFileURL(process.argv[2]).href);

const resources = builtinScriptlets.map(({ name, aliases = [], fn, dependencies = [], requiresTrust }) => ({
  name,
  aliases,
  kind: { mime: name.endsWith(".fn") ? "fn/javascript" : "application/javascript" },
  content: Buffer.from(fn.toString()).toString("base64"),
  dependencies,
  // The engine skips scriptlets marked 1.
  permission: requiresTrust ? 1 : 0,
}));
console.log(JSON.stringify(resources));
