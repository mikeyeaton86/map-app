<?php
/**
 * The map embed: one renderer for the block and the shortcode.
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Builds the responsive iframe for a map.
 *
 * @param array  $args {
 *     Embed options.
 *
 *     @type string $id            Map ID or embed link.
 *     @type string $ratio         Desktop aspect ratio, e.g. "16/10". Ignored when height is set.
 *     @type string $mobile_ratio  Aspect ratio on phones, e.g. "4/5". Ignored when mobile_height is set.
 *     @type string $height        Fixed height (600, "600px", "70vh"). Empty uses the ratio.
 *     @type string $mobile_height Fixed height on phones.
 *     @type int    $radius        Corner radius in pixels.
 *     @type string $title         Accessible name for the iframe.
 *     @type bool   $lazy          Load only when scrolled near.
 * }
 * @param string $wrapper_attributes Extra attributes for the wrapper (from the block editor), already escaped.
 * @return string HTML.
 */
function terrafold_embed_html( $args, $wrapper_attributes = '' ) {
	$args = wp_parse_args(
		$args,
		array(
			'id'            => '',
			'ratio'         => '16/10',
			'mobile_ratio'  => '4/5',
			'height'        => '',
			'mobile_height' => '',
			'radius'        => 12,
			'title'         => '',
			'lazy'          => true,
		)
	);

	$src = terrafold_embed_url( $args['id'] );
	if ( ! $src ) {
		// Show editors why nothing appears; visitors see nothing.
		if ( current_user_can( 'edit_posts' ) ) {
			$why = terrafold_app_url()
				? __( 'Terrafold: this map needs a map ID.', 'terrafold' )
				: __( 'Terrafold: add your Terrafold address under Settings → Terrafold to show this map.', 'terrafold' );
			return '<p class="terrafold-embed-missing">' . esc_html( $why ) . '</p>';
		}
		return '';
	}

	wp_enqueue_style( 'terrafold-embed' );

	$style  = array(
		'--terrafold-ratio:' . terrafold_ratio( $args['ratio'], '16 / 10' ),
		'--terrafold-ratio-mobile:' . terrafold_ratio( $args['mobile_ratio'], '4 / 5' ),
		'--terrafold-radius:' . min( 64, absint( $args['radius'] ) ) . 'px',
	);
	$height = terrafold_css_length( $args['height'] );
	$mobile = terrafold_css_length( $args['mobile_height'] );
	if ( $height ) {
		$style[] = '--terrafold-height:' . $height;
	}
	if ( $mobile ) {
		$style[] = '--terrafold-height-mobile:' . $mobile;
	}

	$classes = array( 'terrafold-embed' );
	if ( $height ) {
		$classes[] = 'has-height';
	}
	if ( $mobile ) {
		$classes[] = 'has-mobile-height';
	}

	$title = '' !== trim( (string) $args['title'] ) ? $args['title'] : __( 'Interactive map', 'terrafold' );
	$lazy  = filter_var( $args['lazy'], FILTER_VALIDATE_BOOLEAN );

	$iframe = sprintf(
		'<iframe src="%1$s" title="%2$s"%3$s allow="fullscreen; geolocation; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>',
		esc_url( $src ),
		esc_attr( $title ),
		$lazy ? ' loading="lazy"' : ''
	);

	if ( $wrapper_attributes ) {
		// The block passes its own class and style attributes; add ours to them.
		return sprintf( '<div %1$s><div class="%2$s" style="%3$s">%4$s</div></div>', $wrapper_attributes, esc_attr( implode( ' ', $classes ) ), esc_attr( implode( ';', $style ) ), $iframe );
	}
	return sprintf( '<div class="%1$s" style="%2$s">%3$s</div>', esc_attr( implode( ' ', $classes ) ), esc_attr( implode( ';', $style ) ), $iframe );
}

/**
 * Renders the Terrafold map block.
 *
 * @param array $attributes Block attributes.
 * @return string
 */
function terrafold_render_block( $attributes ) {
	$a     = wp_parse_args(
		$attributes,
		array(
			'mapId'        => '',
			'ratio'        => '16/10',
			'mobileRatio'  => '4/5',
			'sizing'       => 'ratio',
			'height'       => 600,
			'mobileHeight' => 480,
			'radius'       => 12,
			'title'        => '',
			'lazy'         => true,
		)
	);
	$fixed = 'height' === $a['sizing'];
	return terrafold_embed_html(
		array(
			'id'            => $a['mapId'],
			'ratio'         => $a['ratio'],
			'mobile_ratio'  => $a['mobileRatio'],
			'height'        => $fixed ? absint( $a['height'] ) : '',
			'mobile_height' => $fixed ? absint( $a['mobileHeight'] ) : '',
			'radius'        => $a['radius'],
			'title'         => $a['title'],
			'lazy'          => $a['lazy'],
		),
		get_block_wrapper_attributes()
	);
}

/**
 * [terrafold id="abc123" height="600" mobile_height="480" ratio="16/10" mobile_ratio="4/5" radius="12" title="Our stores" lazy="yes"]
 *
 * @param array|string $atts Shortcode attributes.
 * @return string
 */
function terrafold_shortcode( $atts ) {
	$atts = shortcode_atts(
		array(
			'id'            => '',
			'map'           => '',
			'ratio'         => '16/10',
			'mobile_ratio'  => '4/5',
			'height'        => '',
			'mobile_height' => '',
			'radius'        => 12,
			'title'         => '',
			'lazy'          => 'yes',
		),
		$atts,
		'terrafold'
	);
	if ( '' === $atts['id'] ) {
		$atts['id'] = $atts['map'];
	}
	unset( $atts['map'] );
	return terrafold_embed_html( $atts );
}
