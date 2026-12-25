// Stops YouTube Music from asking if you are still listening.

// YouTube Music asks when this time of the last click or key press is too old.
setInterval(() => {
  if (window._lact) window._lact = Date.now();
}, 60_000);

// If it still asks, close the question and play on.
const answer = () => {
  const question = document.querySelector("ytmusic-you-there-renderer");
  const dialog = question?.closest("tp-yt-paper-dialog");
  if (!dialog?.opened) return;
  dialog.close();
  // In the background, closing does not start the song again.
  document.getElementById("movie_player")?.playVideo();
};

// The song pauses when the question opens.
document.addEventListener("pause", () => setTimeout(answer, 500), true);
