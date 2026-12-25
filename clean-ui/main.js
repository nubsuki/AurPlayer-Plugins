// Hides what can be found by its name or link: the top button, account menu and pop-ups.
const style = document.createElement("style");
style.textContent = `
.app-install-link,
ytd-compact-link-renderer:has(a[href="/music_premium"], a[href^="https://app.music.youtube.com"]),
yt-multi-page-menu-section-renderer:has(a[href^="https://app.music.youtube.com"]),
ytmusic-mealbar-promo-renderer,
tp-yt-paper-dialog:has(ytmusic-upsell-dialog-renderer) { display: none !important; }
`;

// These have no link, so this looks at where they lead. "SPunlimited" is the Premium page.
const UNWANTED = /"SPunlimited"|"https:\/\/app\.music\.youtube\.com/;

const clean = () => {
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
