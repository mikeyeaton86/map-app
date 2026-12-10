# Terrafold WordPress plugin

`terrafold/` is the plugin as it ships to the WordPress.org directory: a thin wrapper around the hosted
embed (`APP_URL/embed/<map id>`). No build step; the block editor script is plain JavaScript.

- **Terrafold Map block** (`blocks/map`): pick a map by name (when connected) or paste a map ID or embed link.
  Shape per device (16:10 / 4:5 by default) or fixed heights, rounded corners, lazy loading, wide/full align.
  Warns in the editor when the site isn't on a Pro map's Allowed websites list.
- **Shortcode**: `[terrafold id="…" ratio="16/10" mobile_ratio="4/5" height="" mobile_height="" radius="12" title="" lazy="yes"]`.
- **Settings → Terrafold**: the Terrafold address (or `TERRAFOLD_APP_URL` in wp-config.php), Connect/Disconnect.
- **Connecting** uses the backend's `/connect` consent page. The site gets a one-time code back and swaps it
  server to server (`POST /api/connect/token`) for a token that can only call `GET /api/site/maps`. The token
  never reaches the browser; the block lists maps through the site's own REST route `terrafold/v1/maps`.

When the hosted service has its domain, set `TERRAFOLD_DEFAULT_APP_URL` in `terrafold.php` and fill in
`TERMS_URL` / `PRIVACY_URL` in `readme.txt` before submitting to WordPress.org.

## Check and package

```bash
# Coding standards (WordPress + PHP 7.4 compatibility)
composer global require wp-coding-standards/wpcs phpcompatibility/phpcompatibility-wp
phpcs --standard=WordPress,PHPCompatibilityWP --runtime-set testVersion 7.4- \
  --runtime-set text_domain terrafold --exclude=WordPress.Files.FileName --extensions=php wordpress/terrafold

# Zip for upload (Plugins → Add New → Upload)
cd wordpress && zip -r terrafold.zip terrafold -x '*.DS_Store'
```

Also run the official Plugin Check plugin on a test site before submitting.
