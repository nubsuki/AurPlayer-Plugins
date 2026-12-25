# Server Sync

Adds a button to your playlists that saves them to your own server.

## What you need

- [Music Downloader](https://github.com/nubsuki/music-downloader), running on your own server. The plugin does nothing without it.
- AurPlayer for Android, or AurPlayer 1.1.0 or newer on Windows. See the [main README](../README.md) for how to install the plugin.

## Set up

1. Set up Music Downloader by following its README.
2. Put your server behind HTTPS and give it a username and password.
3. Turn on the plugin, and enter the server's address, username and password on its card.
4. Tap the button on a playlist. Tap it again later to add new songs.

To listen offline, open your server's music in a Navidrome app.

## Good to know

- AurPlayer keeps your password. The YouTube page never sees it.
- Each device has its own list, but your server does not save a playlist twice.
- Your server cannot read private playlists unless you give it your cookies. Unlisted ones work.
- Liked Music and mixes have no button, because they are different for everyone.
