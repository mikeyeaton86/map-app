<?php
/**
 * Plugin Name:       Terrafold Maps
 * Plugin URI:        https://github.com/mikeyeaton86/map-app
 * Description:       Add your Terrafold 3D globe and map embeds to any page with a block or a shortcode. Edits you make in Terrafold show up on your site automatically.
 * Version:           0.1.1
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Terrafold
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       terrafold
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'TERRAFOLD_VERSION', '0.1.1' );
define( 'TERRAFOLD_FILE', __FILE__ );
define( 'TERRAFOLD_DIR', plugin_dir_path( __FILE__ ) );
define( 'TERRAFOLD_URL', plugin_dir_url( __FILE__ ) );

/*
 * The Terrafold address used when the site owner hasn't entered one. Leave empty until the hosted
 * service has its final domain. A site can also pin it in wp-config.php:
 *     define( 'TERRAFOLD_APP_URL', 'https://maps.example.com' );
 */
if ( ! defined( 'TERRAFOLD_DEFAULT_APP_URL' ) ) {
	define( 'TERRAFOLD_DEFAULT_APP_URL', '' );
}

require_once TERRAFOLD_DIR . 'includes/helpers.php';
require_once TERRAFOLD_DIR . 'includes/embed.php';
require_once TERRAFOLD_DIR . 'includes/connect.php';
require_once TERRAFOLD_DIR . 'includes/rest.php';
require_once TERRAFOLD_DIR . 'includes/settings.php';

add_action( 'init', 'terrafold_register' );

/**
 * Registers the front-end style, the block and the shortcode.
 */
function terrafold_register() {
	wp_register_style( 'terrafold-embed', TERRAFOLD_URL . 'assets/embed.css', array(), TERRAFOLD_VERSION );

	register_block_type( TERRAFOLD_DIR . 'blocks/map', array( 'render_callback' => 'terrafold_render_block' ) );

	add_shortcode( 'terrafold', 'terrafold_shortcode' );

	// Tell the block editor what it needs to know without exposing the account token.
	$handle = generate_block_asset_handle( 'terrafold/map', 'editorScript' );
	wp_add_inline_script(
		$handle,
		'window.terrafoldBlock = ' . wp_json_encode(
			array(
				'appUrl'      => terrafold_app_url(),
				'connected'   => terrafold_is_connected(),
				'canManage'   => current_user_can( 'manage_options' ),
				'settingsUrl' => admin_url( 'options-general.php?page=terrafold' ),
			)
		) . ';',
		'before'
	);
	wp_set_script_translations( $handle, 'terrafold' );
}

add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'terrafold_action_links' );

/**
 * Adds a Settings link on the Plugins screen.
 *
 * @param string[] $links Existing links.
 * @return string[]
 */
function terrafold_action_links( $links ) {
	array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=terrafold' ) ) . '">' . esc_html__( 'Settings', 'terrafold' ) . '</a>' );
	return $links;
}
