<?php
/**
 * Small helpers shared by the block, the shortcode and the settings page.
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The Terrafold address, without a trailing slash. Empty when it hasn't been set up yet.
 * Order: TERRAFOLD_APP_URL in wp-config.php, then the settings page, then the built-in default.
 *
 * @return string
 */
function terrafold_app_url() {
	if ( defined( 'TERRAFOLD_APP_URL' ) && TERRAFOLD_APP_URL ) {
		$url = TERRAFOLD_APP_URL;
	} else {
		$url = get_option( 'terrafold_app_url', '' );
		if ( ! $url ) {
			$url = TERRAFOLD_DEFAULT_APP_URL;
		}
	}
	/**
	 * Filters the Terrafold address the plugin talks to.
	 *
	 * @param string $url Address such as https://maps.example.com.
	 */
	$url = apply_filters( 'terrafold_app_url', $url );
	return terrafold_clean_app_url( $url );
}

/**
 * Accepts https addresses, and plain http only for local test hosts.
 *
 * @param string $url Raw address.
 * @return string Clean address with no trailing slash, or ''.
 */
function terrafold_clean_app_url( $url ) {
	$url = trim( (string) $url );
	if ( '' === $url ) {
		return '';
	}
	$parts = wp_parse_url( $url );
	if ( empty( $parts['scheme'] ) || empty( $parts['host'] ) || ! empty( $parts['user'] ) ) {
		return '';
	}
	$scheme = strtolower( $parts['scheme'] );
	$host   = strtolower( $parts['host'] );
	$local  = in_array( $host, array( 'localhost', '127.0.0.1' ), true ) || preg_match( '/\.(test|local|localhost)$/', $host );
	if ( 'https' !== $scheme && ! ( 'http' === $scheme && $local ) ) {
		return '';
	}
	$port = isset( $parts['port'] ) ? ':' . (int) $parts['port'] : '';
	$path = isset( $parts['path'] ) ? rtrim( $parts['path'], '/' ) : '';
	return esc_url_raw( $scheme . '://' . $host . $port . $path );
}

/**
 * Pulls the map ID out of whatever was pasted: an ID, an embed link, or a whole embed snippet.
 *
 * @param string $raw Pasted text.
 * @return string Map ID (letters, numbers, - and _), or ''.
 */
function terrafold_parse_map_id( $raw ) {
	$raw = trim( (string) $raw );
	if ( preg_match( '#/embed/([A-Za-z0-9_-]{1,64})#', $raw, $m ) ) {
		return $m[1];
	}
	return preg_match( '/^[A-Za-z0-9_-]{1,64}$/', $raw ) ? $raw : '';
}

/**
 * The embed address for a map ID, always on the configured Terrafold host.
 *
 * @param string $id Map ID.
 * @return string
 */
function terrafold_embed_url( $id ) {
	$base = terrafold_app_url();
	$id   = terrafold_parse_map_id( $id );
	return ( $base && $id ) ? $base . '/embed/' . rawurlencode( $id ) : '';
}

/**
 * A CSS length from a number or a number with a unit. Bare numbers are pixels.
 *
 * @param mixed  $value    Raw value such as 600, "600px" or "70vh".
 * @param string $fallback Value when the input is empty or invalid.
 * @return string
 */
function terrafold_css_length( $value, $fallback = '' ) {
	$value = strtolower( trim( (string) $value ) );
	if ( preg_match( '/^(\d{1,4}(?:\.\d{1,2})?)(px|vh|svh|dvh|em|rem)?$/', $value, $m ) && (float) $m[1] > 0 ) {
		return $m[1] . ( isset( $m[2] ) && '' !== $m[2] ? $m[2] : 'px' );
	}
	return $fallback;
}

/**
 * An aspect ratio such as "16/10" or "16:10".
 *
 * @param string $value    Raw ratio.
 * @param string $fallback Value when the input is invalid.
 * @return string Ratio as "w / h".
 */
function terrafold_ratio( $value, $fallback = '16 / 10' ) {
	if ( preg_match( '#^\s*(\d{1,3}(?:\.\d{1,2})?)\s*[/:x]\s*(\d{1,3}(?:\.\d{1,2})?)\s*$#i', (string) $value, $m ) && (float) $m[1] > 0 && (float) $m[2] > 0 ) {
		return $m[1] . ' / ' . $m[2];
	}
	return $fallback;
}
