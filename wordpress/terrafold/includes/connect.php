<?php
/**
 * Connecting the site to a Terrafold account.
 *
 * Flow: the admin presses Connect, we send them to Terrafold's consent page with a random state value.
 * Terrafold sends them back with a one-time code, and this server swaps the code for a token
 * (server to server, so the token never passes through the browser). The token can only list map names.
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const TERRAFOLD_CONNECTION_OPTION = 'terrafold_connection';

/**
 * The saved connection, or null.
 *
 * @return array|null { token, workspace, plan, connected_at, app_url }
 */
function terrafold_connection() {
	$c = get_option( TERRAFOLD_CONNECTION_OPTION );
	if ( ! is_array( $c ) || empty( $c['token'] ) ) {
		return null;
	}
	// A token belongs to one Terrafold address; if the address changed, it no longer applies.
	if ( empty( $c['app_url'] ) || terrafold_app_url() !== $c['app_url'] ) {
		return null;
	}
	return $c;
}

/**
 * Whether a Terrafold account is connected.
 *
 * @return bool
 */
function terrafold_is_connected() {
	return null !== terrafold_connection();
}

/**
 * Calls the Terrafold API.
 *
 * @param string     $method HTTP method.
 * @param string     $path   Path under /api, e.g. "/site/maps".
 * @param array|null $body   JSON body.
 * @param string     $token  Bearer token, if any.
 * @return array|WP_Error { status, body }
 */
function terrafold_api( $method, $path, $body = null, $token = '' ) {
	$base = terrafold_app_url();
	if ( ! $base ) {
		return new WP_Error( 'terrafold_no_app_url', __( 'Add your Terrafold address first.', 'terrafold' ) );
	}
	$headers = array( 'Accept' => 'application/json' );
	if ( null !== $body ) {
		$headers['Content-Type'] = 'application/json';
	}
	if ( $token ) {
		$headers['Authorization'] = 'Bearer ' . $token;
	}
	$res = wp_remote_request(
		$base . '/api' . $path,
		array(
			'method'  => $method,
			'headers' => $headers,
			'body'    => null !== $body ? wp_json_encode( $body ) : null,
			'timeout' => 15,
		)
	);
	if ( is_wp_error( $res ) ) {
		return $res;
	}
	return array(
		'status' => (int) wp_remote_retrieve_response_code( $res ),
		'body'   => json_decode( wp_remote_retrieve_body( $res ), true ),
	);
}

/**
 * Lets wp_safe_redirect() send the admin to the Terrafold consent page.
 *
 * @param string[] $hosts Allowed hosts.
 * @return string[]
 */
function terrafold_allow_app_host( $hosts ) {
	$host = wp_parse_url( terrafold_app_url(), PHP_URL_HOST );
	if ( $host ) {
		$hosts[] = $host;
	}
	return $hosts;
}

/**
 * Back to the settings page with a message.
 *
 * @param string $msg Message key, see terrafold_settings_notices().
 */
function terrafold_back_to_settings( $msg ) {
	wp_safe_redirect( add_query_arg( 'terrafold', $msg, admin_url( 'options-general.php?page=terrafold' ) ) );
	exit;
}

add_action( 'admin_post_terrafold_connect', 'terrafold_start_connect' );

/**
 * Step 1: send the admin to Terrafold to approve the connection.
 */
function terrafold_start_connect() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You are not allowed to do that.', 'terrafold' ), 403 );
	}
	check_admin_referer( 'terrafold_connect' );
	$base = terrafold_app_url();
	if ( ! $base ) {
		terrafold_back_to_settings( 'no-url' );
	}
	$state = wp_generate_password( 32, false );
	set_transient( 'terrafold_state_' . get_current_user_id(), $state, 15 * MINUTE_IN_SECONDS );
	$url = add_query_arg(
		array(
			'site'   => rawurlencode( home_url() ),
			'return' => rawurlencode( admin_url( 'admin-post.php?action=terrafold_connected' ) ),
			'state'  => rawurlencode( $state ),
		),
		$base . '/connect'
	);
	add_filter( 'allowed_redirect_hosts', 'terrafold_allow_app_host' );
	wp_safe_redirect( $url );
	exit;
}

add_action( 'admin_post_terrafold_connected', 'terrafold_finish_connect' );

/**
 * Step 2: Terrafold sent the admin back. Check the state, swap the code for a token, save it.
 * The state value (tied to this user, used once) protects this step the way a nonce would.
 */
function terrafold_finish_connect() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You are not allowed to do that.', 'terrafold' ), 403 );
	}
	$key      = 'terrafold_state_' . get_current_user_id();
	$expected = get_transient( $key );
	delete_transient( $key );
	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- verified by the one-time state value below.
	$state = isset( $_GET['state'] ) ? sanitize_text_field( wp_unslash( $_GET['state'] ) ) : '';
	$code  = isset( $_GET['code'] ) ? sanitize_text_field( wp_unslash( $_GET['code'] ) ) : '';
	$error = isset( $_GET['error'] ) ? sanitize_key( wp_unslash( $_GET['error'] ) ) : '';
	// phpcs:enable WordPress.Security.NonceVerification.Recommended
	if ( ! $expected || ! $state || ! hash_equals( (string) $expected, $state ) ) {
		terrafold_back_to_settings( 'bad-state' );
	}
	if ( $error || ! $code ) {
		terrafold_back_to_settings( 'denied' );
	}

	$res = terrafold_api(
		'POST',
		'/connect/token',
		array(
			'code' => $code,
			'site' => home_url(),
		)
	);
	if ( is_wp_error( $res ) || 201 !== $res['status'] || empty( $res['body']['token'] ) ) {
		terrafold_back_to_settings( 'failed' );
	}
	update_option(
		TERRAFOLD_CONNECTION_OPTION,
		array(
			'token'        => sanitize_text_field( $res['body']['token'] ),
			'workspace'    => isset( $res['body']['workspace']['name'] ) ? sanitize_text_field( $res['body']['workspace']['name'] ) : '',
			'plan'         => isset( $res['body']['workspace']['plan'] ) ? sanitize_key( $res['body']['workspace']['plan'] ) : '',
			'connected_at' => time(),
			'app_url'      => terrafold_app_url(),
		),
		false
	);
	delete_transient( 'terrafold_maps' );
	terrafold_back_to_settings( 'connected' );
}

add_action( 'admin_post_terrafold_disconnect', 'terrafold_disconnect' );

/**
 * Forgets the token here and asks Terrafold to revoke it.
 */
function terrafold_disconnect() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You are not allowed to do that.', 'terrafold' ), 403 );
	}
	check_admin_referer( 'terrafold_disconnect' );
	terrafold_forget_connection( true );
	terrafold_back_to_settings( 'disconnected' );
}

/**
 * Deletes the saved token, optionally revoking it at Terrafold first (best effort).
 *
 * @param bool $revoke Ask Terrafold to revoke it.
 */
function terrafold_forget_connection( $revoke = false ) {
	$c = get_option( TERRAFOLD_CONNECTION_OPTION );
	if ( $revoke && is_array( $c ) && ! empty( $c['token'] ) && ! empty( $c['app_url'] ) && terrafold_app_url() === $c['app_url'] ) {
		terrafold_api( 'DELETE', '/site', null, $c['token'] );
	}
	delete_option( TERRAFOLD_CONNECTION_OPTION );
	delete_transient( 'terrafold_maps' );
}

/**
 * The connected workspace's maps, cached for a minute.
 *
 * @param bool $fresh Skip the cache.
 * @return array|WP_Error { workspace, plan, maps: [ { id, title, places, updated_at, siteAllowed } ] }
 */
function terrafold_maps( $fresh = false ) {
	$c = terrafold_connection();
	if ( ! $c ) {
		return new WP_Error( 'terrafold_not_connected', __( 'Connect your Terrafold account to pick maps from a list.', 'terrafold' ) );
	}
	$cached = $fresh ? false : get_transient( 'terrafold_maps' );
	if ( is_array( $cached ) ) {
		return $cached;
	}
	$res = terrafold_api( 'GET', '/site/maps', null, $c['token'] );
	if ( is_wp_error( $res ) ) {
		return new WP_Error( 'terrafold_unreachable', __( 'Could not reach Terrafold. Try again in a moment.', 'terrafold' ) );
	}
	if ( 401 === $res['status'] ) {
		// Disconnected from the Terrafold side.
		terrafold_forget_connection();
		return new WP_Error( 'terrafold_not_connected', __( 'This site was disconnected from Terrafold. Connect it again under Settings → Terrafold.', 'terrafold' ) );
	}
	if ( 200 !== $res['status'] || ! isset( $res['body']['maps'] ) || ! is_array( $res['body']['maps'] ) ) {
		return new WP_Error( 'terrafold_bad_response', __( 'Terrafold sent an unexpected answer. Try again in a moment.', 'terrafold' ) );
	}
	$maps = array();
	foreach ( $res['body']['maps'] as $m ) {
		$id = terrafold_parse_map_id( isset( $m['id'] ) ? $m['id'] : '' );
		if ( ! $id ) {
			continue;
		}
		$maps[] = array(
			'id'          => $id,
			'title'       => isset( $m['title'] ) ? sanitize_text_field( $m['title'] ) : '',
			'places'      => isset( $m['places'] ) ? absint( $m['places'] ) : 0,
			'updated_at'  => isset( $m['updated_at'] ) ? (int) $m['updated_at'] : 0,
			'siteAllowed' => isset( $m['siteAllowed'] ) ? (bool) $m['siteAllowed'] : null,
		);
	}
	$out = array(
		'workspace' => isset( $res['body']['workspace']['name'] ) ? sanitize_text_field( $res['body']['workspace']['name'] ) : '',
		'plan'      => isset( $res['body']['workspace']['plan'] ) ? sanitize_key( $res['body']['workspace']['plan'] ) : '',
		'maps'      => $maps,
	);
	set_transient( 'terrafold_maps', $out, MINUTE_IN_SECONDS );
	return $out;
}
