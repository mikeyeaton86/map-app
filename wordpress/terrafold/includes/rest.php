<?php
/**
 * REST route the block editor uses to list maps. The account token stays on the server.
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'rest_api_init', 'terrafold_rest_routes' );

/**
 * Registers GET /terrafold/v1/maps.
 */
function terrafold_rest_routes() {
	register_rest_route(
		'terrafold/v1',
		'/maps',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'terrafold_rest_maps',
			'permission_callback' => static function () {
				return current_user_can( 'edit_posts' );
			},
			'args'                => array(
				'fresh' => array(
					'type'    => 'boolean',
					'default' => false,
				),
			),
		)
	);
}

/**
 * Lists the connected workspace's maps.
 *
 * @param WP_REST_Request $request Request.
 * @return WP_REST_Response
 */
function terrafold_rest_maps( $request ) {
	$maps = terrafold_maps( (bool) $request['fresh'] );
	if ( is_wp_error( $maps ) ) {
		return rest_ensure_response(
			array(
				'connected' => terrafold_is_connected(),
				'error'     => $maps->get_error_message(),
				'maps'      => array(),
			)
		);
	}
	return rest_ensure_response( array_merge( array( 'connected' => true ), $maps ) );
}
