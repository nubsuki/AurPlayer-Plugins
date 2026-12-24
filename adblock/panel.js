import { buildPlugin } from "./rules.js";

const button = document.getElementById("update");
const message = document.getElementById("message");

const load = async (file) => {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`${file} is missing, please reinstall the plugin.`);
  return response;
};

button.addEventListener("click", async () => {
  button.disabled = true;
  message.textContent = "Downloading the newest lists...";
  try {
    const [engine, scriptlets, template] = await Promise.all([
      load("engine.wasm").then((response) => response.arrayBuffer()),
      load("scriptlets.json").then((response) => response.json()),
      load("template.js").then((response) => response.text()),
    ]);
    // The card reloads by itself after this.
    await aurplayer.update(await buildPlugin({ engine, scriptlets, template }));
  } catch (error) {
    message.textContent = `Update failed, the old rules still work. ${error.message}`;
  }
  button.disabled = false;
});
