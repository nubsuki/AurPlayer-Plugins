// GENERATED from template.js by the plugin itself. Do not edit.
// Contains code and rules from uBlock Origin, licensed under GPL-3.0:
// https://github.com/gorhill/uBlock and https://github.com/uBlockOrigin/uAssets

const AD_KEYS = ["adPlacements", "adSlots", "playerAds"];
const songsWithAds = new WeakSet();
let songsCleaned = 0;
let lastCleaned;
let adsSkipped = 0;

const showStatus = () => aurplayer.setStatus(
  `Songs with ads removed: ${songsCleaned}\nAds skipped: ${adsSkipped}`);

const hasAds = (data) => AD_KEYS.some((key) => data[key] !== undefined);

// Calls `inspect` with the song data whenever the page reads it.
const watchPlayerData = (inspect) => {
  const check = (json) => {
    for (const data of [json, json?.playerResponse]) {
      if (data?.videoDetails) inspect(data);
    }
    return json;
  };
  JSON.parse = new Proxy(JSON.parse, {
    apply: (fn, self, args) => check(Reflect.apply(fn, self, args)),
  });
  Response.prototype.json = new Proxy(Response.prototype.json, {
    apply: (fn, self, args) => Reflect.apply(fn, self, args).then(check),
  });
};

// Remember songs that have ads before the rules run.
watchPlayerData((data) => {
  if (hasAds(data)) songsWithAds.add(data);
});

(() => {
const scriptletGlobals = {};
/* RULES */
})();

// Count songs that have no ads left after the rules ran.
watchPlayerData((data) => {
  // The page can read a song more than once, but it counts once.
  const song = data.videoDetails.videoId;
  if (!songsWithAds.has(data) || hasAds(data) || song === lastCleaned) return;
  lastCleaned = song;
  songsCleaned += 1;
  showStatus();
});

// If an ad plays anyway, jump to its end.
let skipped;
setInterval(() => {
  const video = document.querySelector("#movie_player.ad-showing video");
  if (!video || !Number.isFinite(video.duration) || video.currentTime >= video.duration) return;
  video.currentTime = video.duration;
  if (video.currentSrc === skipped) return;
  skipped = video.currentSrc;
  adsSkipped += 1;
  showStatus();
}, 300);

showStatus();
