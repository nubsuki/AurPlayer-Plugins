# Ad Blocker

Filters ads in AurPlayer. See the [main README](../README.md) for how to install it.

> [!WARNING]
> Using filters can get your account suspended or banned. Use this plugin at your own risk.

## How it works

1. Brave's ad-blocking engine reads uBlock Origin's filter lists and picks out the ones that the player needs.
2. The rules remove the ads from the song data before the player sees it, so there are no ads to play.
3. If an ad starts anyway, the plugin skips to its end.

When ads start to get through, click **Update lists now** on the plugin's card to get the newest lists.

## Credits

- [uBlock Origin](https://github.com/gorhill/uBlock): the scripts that carry out the rules (GPL-3.0)
- [uAssets](https://github.com/uBlockOrigin/uAssets): the filter lists (GPL-3.0)
- [adblock-rust](https://github.com/brave/adblock-rust) by Brave: the engine (MPL-2.0)

## License

This plugin uses the [GPL-3.0 license](LICENSE), because it includes code from uBlock Origin.
