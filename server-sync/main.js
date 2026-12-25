// Adds a button to playlists. It asks your server to download or update them.
// Older apps cannot do this. The card says so.
if (!aurplayer.onTell) return;

const STORAGE_KEY = "aurplayer-server-sync-playlists";
// Playlists that your server can read. Mixes and Liked Music are personal.
const PLAYLIST_ID = /^(PL|OLAK5uy_|RDCLAK)[\w-]+$/;
const ICONS = {
  download: "M12 16l-5-5 1.4-1.4 2.6 2.6V4h2v8.2l2.6-2.6L17 11l-5 5zM5 18h14v2H5z",
  update: "M12 4V1L8 5l4 4V6a6 6 0 0 1 5.2 9l1.5 1.5A8 8 0 0 0 12 4zm0 14a6 6 0 0 1-5.2-9L5.3 7.5A8 8 0 0 0 12 20v3l4-4-4-4v3z",
};

// The playlists that were sent. They get the update icon.
const sent = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
// What the card shows. `panel.js` reads it every second.
const shared = { sent, busy: [], errors: {}, progress: "" };
aurplayer.share(shared);

async function post(path, body) {
  const { status, body: text } = await aurplayer.send(path, body);
  if (status === 401) throw new Error("Wrong username or password");
  try {
    return { status, ...JSON.parse(text) };
  } catch {
    throw new Error(`Unexpected answer from the server (${status})`);
  }
}

// Returns the number of songs.
async function sync({ id, name }) {
  const url = `https://www.youtube.com/playlist?list=${id}`;
  const add = (name) => post("/api/create-playlist", { url, name, track_playlist: true });

  let answer = await add(name);
  if (answer.exists_as_tracked) {
    const tracked = answer.existing_tracked_playlist.id;
    answer = await post("/api/tracked_playlists/ack-update", { id: tracked });
  } else if (answer.exists) {
    // Another playlist has this name.
    answer = await add(answer.suggested_name);
  }
  if (!answer.success) throw new Error(answer.error ?? `The server answered ${answer.status}`);
  return answer.track_count ?? answer.sync.track_count;
}

// Returns whether it worked.
async function send(playlist) {
  if (shared.busy.includes(playlist.id)) return true;
  shared.busy.push(playlist.id);
  delete shared.errors[playlist.id];
  updateButtons();
  try {
    const songs = await sync(playlist);
    sent[playlist.id] = { name: playlist.name, songs, time: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sent));
    // The server also answers 1 when it cannot read the playlist.
    show(songs === 1
      ? `${playlist.name}: sent 1 song. If it has more, it may be private.`
      : `${playlist.name}: sent ${songs} songs`);
  } catch (error) {
    shared.errors[playlist.id] = error.message;
    show(`${playlist.name}: ${error.message}`);
  }
  shared.busy = shared.busy.filter((id) => id !== playlist.id);
  updateButtons();
  return !(playlist.id in shared.errors);
}

// One at a time, to go easy on the server.
async function sendAll() {
  if (shared.progress) return;
  const playlists = Object.entries(sent).map(([id, { name }]) => ({ id, name }));
  let failed = 0;
  for (const [index, playlist] of playlists.entries()) {
    shared.progress = `Updating ${index + 1} of ${playlists.length}`;
    if (!await send(playlist)) failed++;
  }
  shared.progress = "";
  show(`${playlists.length - failed} updated${failed ? `, ${failed} failed` : ""}`);
}

// Taps on the card.
aurplayer.onTell(({ update: id }) => {
  if (id === "all") sendAll();
  else if (id in sent) send({ id, name: sent[id].name });
});

// The message at the bottom, and on the plugin's card.
const message = document.createElement("div");
message.className = "aurplayer-sync-message";
message.role = "status";
let hideTimer;

function show(text) {
  aurplayer.setStatus(text);
  message.textContent = text;
  document.body.append(message);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => message.remove(), 6000);
}

const readName = (element) =>
  element.data?.title?.runs?.map((run) => run.text).join("") || "Playlist";

function cardPlaylist(card) {
  const id = card.data?.navigationEndpoint?.browseEndpoint?.browseId ?? "";
  return { id: id.replace(/^VL/, ""), name: readName(card) };
}

function pagePlaylist(header) {
  const id = new URLSearchParams(location.search).get("list") ?? "";
  return { id: location.pathname === "/playlist" ? id : "", name: readName(header) };
}

function createButton(getPlaylist) {
  const button = document.createElement("button");
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.append(document.createElementNS("http://www.w3.org/2000/svg", "path"));
  button.className = "aurplayer-sync";
  button.append(icon);
  button.addEventListener("click", (event) => {
    // Stops the tap from opening the playlist.
    event.preventDefault();
    event.stopPropagation();
    send(getPlaylist());
  });
  return button;
}

// YouTube Music reuses its cards, so the playlist is read again every time.
function updateButton(place, getPlaylist) {
  if (!place) return;
  const { id, name } = getPlaylist();
  let button = place.querySelector(":scope > .aurplayer-sync");
  if (!PLAYLIST_ID.test(id)) {
    button?.remove();
    return;
  }
  if (!button) {
    button = createButton(getPlaylist);
    place.append(button);
  }
  const busy = shared.busy.includes(id);
  button.ariaLabel = `${id in sent ? "Update" : "Download"} ${name} on your server`;
  button.classList.toggle("busy", busy);
  button.querySelector("path").setAttribute("d", busy || id in sent ? ICONS.update : ICONS.download);
}

function updateButtons() {
  for (const card of document.querySelectorAll("ytmusic-two-row-item-renderer")) {
    updateButton(card.querySelector(".image-wrapper"), () => cardPlaylist(card));
  }
  for (const header of document.querySelectorAll("ytmusic-responsive-header-renderer")) {
    updateButton(header.querySelector("#action-buttons"), () => pagePlaylist(header));
  }
}

const style = document.createElement("style");
style.textContent = `
.aurplayer-sync { flex: none; width: 40px; height: 40px; padding: 8px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); color: #fff; cursor: pointer; }
.aurplayer-sync svg { display: block; width: 24px; height: 24px; fill: currentColor; }
.image-wrapper > .aurplayer-sync { position: absolute; top: 8px; left: 8px; z-index: 3; background: rgba(0, 0, 0, 0.6); }
.aurplayer-sync.busy svg { animation: aurplayer-sync 1s linear infinite reverse; }
@keyframes aurplayer-sync { to { transform: rotate(360deg); } }
.aurplayer-sync-message { position: fixed; bottom: 148px; left: 16px; right: 16px; z-index: 10000; padding: 12px 16px; border-radius: 8px; background: #fff; color: #111; font: 14px Roboto, sans-serif; }
/* Computers have more space. */
@media (min-width: 800px) {
  #action-buttons > .aurplayer-sync { margin-left: 8px; }
  .aurplayer-sync-message { bottom: 88px; left: 50%; right: auto; transform: translateX(-50%); }
}
`;

document.addEventListener("DOMContentLoaded", () => {
  document.head.append(style);
  updateButtons();
  setInterval(updateButtons, 1000);
});
