<?php
/**
 * Removes the plugin's settings. Maps on your pages stay in the content as blocks or shortcodes.
 *
 * @package Terrafold
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'terrafold_app_url' );
delete_option( 'terrafold_connection' );
delete_transient( 'terrafold_maps' );
