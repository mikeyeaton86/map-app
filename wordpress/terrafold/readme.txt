=== Terrafold Maps ===
Contributors: terrafold
Tags: map, 3d globe, store locator, interactive map, embed
Requires at least: 6.3
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.1.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Add your Terrafold 3D globes and interactive maps to any page with a block or a shortcode.

== Description ==

Terrafold makes animated 3D globes and flat maps for store locations, tour dates, venues and routes, with markers that look like tiny buildings, stickers, cards or moving photos.

This plugin puts those maps on your WordPress site:

* **Terrafold Map block.** Pick a map from your account by name, or paste its map ID or embed link. Set the shape for computers and phones separately, or use fixed heights.
* **Shortcode** for the classic editor and page builders: `[terrafold id="YOUR-MAP-ID"]`.
* **Always up to date.** The map is loaded from Terrafold, so changes you make there appear on your site straight away, with no need to edit the page.
* **Fast and responsive.** Maps load only when scrolled into view and fit any screen width.

You need a Terrafold account to create maps. The plugin itself stores no map data.

= Shortcode options =

* `id`: the map ID or its embed link (required).
* `ratio` and `mobile_ratio`: shape, such as `16/10` (default) and `4/5` (default on phones).
* `height` and `mobile_height`: fixed heights instead of a shape, such as `600` or `70vh`.
* `radius`: rounded corners in pixels (default `12`).
* `title`: a description for screen readers, such as `Our store locations`.
* `lazy`: `no` to load the map straight away (default `yes`).

== External services ==

This plugin connects to the Terrafold service, whose address you enter under Settings → Terrafold (or which is set in `wp-config.php` with `TERRAFOLD_APP_URL`).

* **Showing a map.** Each page with a Terrafold block or shortcode loads the map in an iframe from `<Terrafold address>/embed/<map ID>`. The visitor's browser makes that request, which sends Terrafold the visitor's IP address, browser details and the address of the page (used to check the map's Allowed websites list). Terrafold counts views and clicks on the map for the map owner's statistics.
* **Connecting your account (optional).** When an administrator presses Connect, they are sent to Terrafold to sign in and approve. Your site then sends Terrafold the one-time code and your site's address, and receives an access token. When editors open the block editor, your site uses that token to ask Terrafold for the names of the account's maps. Pressing Disconnect asks Terrafold to revoke the token.

Terrafold terms of service: TERMS_URL. Privacy policy: PRIVACY_URL.

== Installation ==

1. Install and activate the plugin.
2. Go to Settings → Terrafold and enter your Terrafold address.
3. Optional: press Connect Terrafold account to pick maps by name in the editor.
4. Add the Terrafold Map block to a page, or use the `[terrafold]` shortcode.

== Frequently Asked Questions ==

= My Pro map shows the free version on my site =

If the map has a list of Allowed websites in Terrafold, add this site's address to it. The block shows a warning in the editor when your site isn't on the list.

= What can the account connection see? =

Only the names, IDs and number of places of your maps. It can't change or delete anything. You can disconnect from Settings → Terrafold or from your Terrafold account.

= Will my maps break if I deactivate the plugin? =

Blocks and shortcodes stop showing the map until the plugin is active again. Nothing is deleted from your pages or from Terrafold.

== Changelog ==

= 0.1.1 =
* See-through maps now show the page behind them (no cream box), also on dark-mode themes.
* Tested on Twenty Twenty-Four, Twenty Twenty-Five and a classic sidebar theme: default, wide, full width, narrow columns, sidebars and fixed heights on computers and phones.

= 0.1.0 =
* First version: Terrafold Map block, `[terrafold]` shortcode, account connection.
