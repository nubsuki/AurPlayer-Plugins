// Builds main.js: Brave's engine picks the YouTube Music rules from uBlock Origin's lists.
// Used by panel.js and source/build.mjs.

const SITE = "https://music.youtube.com/";
const LISTS_URL = "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/";
const LISTS = { "uBlock filters": "filters.txt", "uBlock unbreak": "unbreak.txt" };
// The rule that removes the ads. If it is missing, the update fails.
const ESSENTIAL_RULE = 'jsonPrune("playerResponse.adPlacements';

// Downloads the newest lists and returns the new script and card details.
export async function buildPlugin({ engine, scriptlets, template }) {
  const lists = await Promise.all(Object.values(LISTS).map(downloadList));
  const rules = await pageScript(engine, lists.join("\n"), JSON.stringify(scriptlets.scriptlets));
  if (!rules.includes(ESSENTIAL_RULE)) {
    throw new Error("The lists have no ad rule for YouTube Music.");
  }
  // Each rule is in its own `try` block.
  const ruleCount = rules.split("\n").filter((line) => line === "try {").length;

  return {
    script: template.replace("/* RULES */", () => rules),
    details: Object.entries({
      "Engine": "Brave adblock-rust 0.14.0",
      "Filter lists": Object.keys(LISTS).join(", "),
      "Scriptlets": `uBlock Origin ${scriptlets.version}`,
      "Active rules": String(ruleCount),
      "Lists updated": new Date().toLocaleString("en-CA", { hour12: false }),
    }).map(([label, value]) => ({ label, value })),
  };
}

// Downloads a list and the lists it includes.
async function downloadList(file) {
  const list = await download(file);
  const included = [...list.matchAll(/^!#include (\S+)/gm)].map(([, name]) => name);
  return [list, ...await Promise.all(included.map(download))].join("\n");
}

async function download(file) {
  const response = await fetch(LISTS_URL + file, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not download ${file} (${response.status}).`);
  return response.text();
}

// Runs the engine and returns the rules as code.
async function pageScript(engine, lists, scriptlets) {
  const { instance } = await WebAssembly.instantiate(engine);
  const { memory, allocate, page_script } = instance.exports;

  const pass = (text) => {
    const bytes = new TextEncoder().encode(text);
    const pointer = allocate(bytes.length);
    new Uint8Array(memory.buffer, pointer, bytes.length).set(bytes);
    return [pointer, bytes.length];
  };
  const result = BigInt.asUintN(64, page_script(...pass(lists), ...pass(scriptlets), ...pass(SITE)));
  const pointer = Number(result >> 32n);
  const length = Number(result & 0xffffffffn);
  return new TextDecoder().decode(new Uint8Array(memory.buffer, pointer, length));
}
