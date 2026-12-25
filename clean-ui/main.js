// Hides YouTube Music's "Open App" buttons and Premium offers, and adds a like button.

// Hides what can be found by its name or link: the top button, account menu and pop-ups.
const style = document.createElement("style");
style.textContent = `
.app-install-link,
ytd-compact-link-renderer:has(a[href="/music_premium"], a[href^="https://app.music.youtube.com"]),
yt-multi-page-menu-section-renderer:has(a[href^="https://app.music.youtube.com"]),
ytmusic-mealbar-promo-renderer,
tp-yt-paper-dialog:has(ytmusic-upsell-dialog-renderer) { display: none !important; }

/* The like button, next to the song title. */
.content-info-wrapper:has(> .aurplayer-like:not([hidden])) { position: relative; padding-right: 56px; }
.aurplayer-like { position: absolute; top: 2px; right: 0; width: 48px; height: 48px; padding: 12px; border: 0; background: none; }
.aurplayer-like[hidden], .aurplayer-like .liked { display: none; }
.aurplayer-like svg { display: block; width: 24px; height: 24px; fill: #fff; }
ytmusic-player-page:has([like-status="LIKE"]) .aurplayer-like .not-liked { display: none; }
ytmusic-player-page:has([like-status="LIKE"]) .aurplayer-like .liked { display: block; }
`;

// Phones have a like button too, but YouTube Music hides it. This one presses it.
const SVG = "http://www.w3.org/2000/svg";
const like = document.createElement("button");
like.className = "aurplayer-like";
like.ariaLabel = "Like";
for (const [name, shape] of [
  ["not-liked", "M480-147q-14 0-28.5-5T426-168l-69-63q-106-97-191.5-192.5T80-634q0-94 63-157t157-63q53 0 100 22.5t80 61.5q33-39 80-61.5T660-854q94 0 157 63t63 157q0 115-85 211T602-230l-68 62q-11 11-25.5 16t-28.5 5Zm-38-543q-29-41-62-62.5T300-774q-60 0-100 40t-40 100q0 52 37 110.5T285.5-410q51.5 55 106 103t88.5 79q34-31 88.5-79t106-103Q726-465 763-523.5T800-634q0-60-40-100t-100-40q-47 0-80 21.5T518-690q-7 10-17 15t-21 5q-11 0-21-5t-17-15Zm38 189Z"],
  ["liked", "M480-147q-14 0-28.5-5T426-168l-69-63q-106-97-191.5-192.5T80-634q0-94 63-157t157-63q53 0 100 22.5t80 61.5q33-39 80-61.5T660-854q94 0 157 63t63 157q0 115-85 211T602-230l-68 62q-11 11-25.5 16t-28.5 5Z"],
]) {
  const icon = document.createElementNS(SVG, "svg");
  const path = document.createElementNS(SVG, "path");
  icon.setAttribute("class", name);
  icon.setAttribute("viewBox", "0 -960 960 960");
  path.setAttribute("d", shape);
  icon.append(path);
  like.append(icon);
}

const ownLike = () => document.querySelector("ytmusic-player-page #button-shape-like button");
// After a touch, YouTube Music ignores clicks on other buttons, unless they come from a mouse.
const mouse = window.InputDeviceCapabilities && new InputDeviceCapabilities({ firesTouchEvents: false });
like.addEventListener("click", () => {
  ownLike()?.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true, sourceCapabilities: mouse }));
});

const placeLike = () => {
  const title = document.querySelector("ytmusic-player-controls .content-info-wrapper");
  if (title && like.parentElement !== title) title.append(like);
  const own = ownLike();
  // Not needed when YouTube Music shows its own.
  like.hidden = !own || own.offsetWidth > 0;
  like.ariaPressed = own?.ariaPressed ?? "false";
};

// These have no link, so this looks at where they lead. "SPunlimited" is the Premium page.
const UNWANTED = /"SPunlimited"|"https:\/\/app\.music\.youtube\.com/;

const clean = () => {
  placeLike();
  // YouTube Music reuses these, so they can also come back.
  for (const item of document.querySelectorAll("ytmusic-guide-entry-renderer, ytmusic-statement-banner-renderer")) {
    item.style.display = UNWANTED.test(JSON.stringify(item.data ?? {})) ? "none" : "";
  }
  // A hidden pop-up would still block the page.
  for (const offer of document.querySelectorAll("ytmusic-upsell-dialog-renderer")) {
    const dialog = offer.closest("tp-yt-paper-dialog");
    if (dialog?.opened) dialog.close();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  document.head.append(style);
  clean();
  setInterval(clean, 1000);
});
