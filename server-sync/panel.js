// The plugin's card: the playlists that were sent, and the server details.
const byId = (id) => document.getElementById(id);
const FIELDS = ["server", "username", "password"];
const TABS = ["playlists", "settings"];

function showTab(name) {
  for (const tab of TABS) {
    byId(tab).hidden = tab !== name;
    byId(`show-${tab}`).ariaPressed = tab === name;
  }
  if (name === "playlists") loadPlaylists();
}

function playlistRow(id, { name, songs, time }, busy, error) {
  const row = byId("row").content.cloneNode(true);
  const text = row.querySelector("span");
  const button = row.querySelector("button");
  const date = new Date(time).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  row.querySelector("b").textContent = name;
  text.textContent = error ?? `${songs} ${songs === 1 ? "song" : "songs"}, ${date}`;
  text.classList.toggle("error", error !== undefined);
  button.ariaLabel = `Update ${name}`;
  button.disabled = busy;
  button.classList.toggle("busy", busy);
  button.addEventListener("click", () => update(id));
  return row;
}

// The plugin's script does the work, so it goes on when the settings close.
async function update(id) {
  await aurplayer.tell({ update: id });
  await loadPlaylists();
}

let shown;

async function loadPlaylists() {
  const shared = await aurplayer.loadShared();
  // Empty while the music page loads. Also keeps the rows if nothing changed.
  if (!shared || JSON.stringify(shared) === shown) return;
  shown = JSON.stringify(shared);
  const { sent, busy, errors, progress } = shared;
  // By name, so the rows stay in place during an update.
  const playlists = Object.entries(sent).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  byId("list").replaceChildren(...playlists.map(([id, playlist]) =>
    playlistRow(id, playlist, busy.includes(id), errors[id])));
  byId("empty").hidden = playlists.length > 0;
  byId("update-all").hidden = playlists.length === 0;
  byId("update-all").disabled = progress !== "";
  byId("update-all").textContent = progress || "Update all";
}

// The app keeps the server details, not the YouTube page.
async function loadSettings() {
  const settings = await aurplayer.loadSettings();
  for (const field of FIELDS) byId(field).value = settings[field] ?? "";
}

byId("save").addEventListener("click", async () => {
  byId("save").disabled = true;
  try {
    await aurplayer.saveSettings(Object.fromEntries(
      FIELDS.map((field) => [field, byId(field).value]),
    ));
    await loadSettings();
    byId("message").textContent = "Saved";
  } catch (error) {
    byId("message").textContent = error.message;
  }
  byId("save").disabled = false;
});

async function start() {
  for (const tab of TABS) byId(`show-${tab}`).addEventListener("click", () => showTab(tab));
  byId("update-all").addEventListener("click", () => update("all"));
  setInterval(() => {
    if (!byId("playlists").hidden) loadPlaylists();
  }, 1000);
  await loadSettings();
  // Without a server, there is nothing to show yet.
  showTab(byId("server").value ? "playlists" : "settings");
}

if (aurplayer.tell) start();
else document.body.textContent = "This plugin needs the newest AurPlayer for Android.";
