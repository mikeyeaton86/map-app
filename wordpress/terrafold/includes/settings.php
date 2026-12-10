<?php
/**
 * Settings → Terrafold: the Terrafold address, the account connection and how to add maps.
 *
 * @package Terrafold
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'admin_menu', 'terrafold_settings_menu' );
add_action( 'admin_init', 'terrafold_settings_init' );
add_action( 'admin_notices', 'terrafold_setup_notice' );
add_action( 'update_option_terrafold_app_url', 'terrafold_app_url_changed', 10, 2 );

/**
 * Adds Settings → Terrafold.
 */
function terrafold_settings_menu() {
	add_options_page( __( 'Terrafold', 'terrafold' ), __( 'Terrafold', 'terrafold' ), 'manage_options', 'terrafold', 'terrafold_settings_page' );
}

/**
 * Registers the Terrafold address setting.
 */
function terrafold_settings_init() {
	register_setting(
		'terrafold',
		'terrafold_app_url',
		array(
			'type'              => 'string',
			'sanitize_callback' => 'terrafold_sanitize_app_url',
			'default'           => '',
			'show_in_rest'      => false,
		)
	);
}

/**
 * Keeps only addresses the plugin can use, and says so when one is refused.
 *
 * @param string $value Submitted address.
 * @return string
 */
function terrafold_sanitize_app_url( $value ) {
	$clean = terrafold_clean_app_url( $value );
	if ( '' !== trim( (string) $value ) && '' === $clean ) {
		add_settings_error( 'terrafold_app_url', 'terrafold_app_url', __( 'Enter the full Terrafold address starting with https://.', 'terrafold' ) );
		return get_option( 'terrafold_app_url', '' );
	}
	return $clean;
}

/**
 * A new address means the old connection no longer applies.
 *
 * @param string $old_value Previous value.
 * @param string $new_value New value.
 */
function terrafold_app_url_changed( $old_value, $new_value ) {
	if ( $old_value !== $new_value ) {
		terrafold_forget_connection();
	}
}

/**
 * Reminds admins to finish setup until the address is set.
 */
function terrafold_setup_notice() {
	if ( terrafold_app_url() || ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$screen = get_current_screen();
	if ( $screen && in_array( $screen->id, array( 'settings_page_terrafold' ), true ) ) {
		return;
	}
	printf(
		'<div class="notice notice-info"><p>%1$s <a href="%2$s">%3$s</a></p></div>',
		esc_html__( 'Terrafold Maps is almost ready.', 'terrafold' ),
		esc_url( admin_url( 'options-general.php?page=terrafold' ) ),
		esc_html__( 'Add your Terrafold address', 'terrafold' )
	);
}

/**
 * Messages after connecting or disconnecting.
 *
 * @return array<string, array{0: string, 1: string}> key => [ type, message ]
 */
function terrafold_settings_notices() {
	return array(
		'connected'    => array( 'success', __( 'Connected. You can now pick maps from a list in the Terrafold block.', 'terrafold' ) ),
		'disconnected' => array( 'success', __( 'Disconnected. Maps already on your pages keep working.', 'terrafold' ) ),
		'denied'       => array( 'warning', __( 'Connection cancelled. Nothing was changed.', 'terrafold' ) ),
		'bad-state'    => array( 'error', __( 'That connection link expired or was opened in another browser. Press Connect again.', 'terrafold' ) ),
		'failed'       => array( 'error', __( 'Terrafold did not accept the connection. Check the address above and press Connect again.', 'terrafold' ) ),
		'no-url'       => array( 'error', __( 'Add your Terrafold address first.', 'terrafold' ) ),
	);
}

/**
 * Renders Settings → Terrafold.
 */
function terrafold_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$app    = terrafold_app_url();
	$pinned = defined( 'TERRAFOLD_APP_URL' ) && TERRAFOLD_APP_URL;
	$conn   = terrafold_connection();
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- display only.
	$msg     = isset( $_GET['terrafold'] ) ? sanitize_key( wp_unslash( $_GET['terrafold'] ) ) : '';
	$notices = terrafold_settings_notices();
	?>
	<div class="wrap terrafold-settings">
		<h1><?php esc_html_e( 'Terrafold Maps', 'terrafold' ); ?></h1>
		<?php
		if ( isset( $notices[ $msg ] ) ) {
			printf( '<div class="notice notice-%1$s is-dismissible"><p>%2$s</p></div>', esc_attr( $notices[ $msg ][0] ), esc_html( $notices[ $msg ][1] ) );
		}
		settings_errors( 'terrafold_app_url' );
		?>

		<h2><?php esc_html_e( '1. Terrafold address', 'terrafold' ); ?></h2>
		<form method="post" action="options.php">
			<?php settings_fields( 'terrafold' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="terrafold_app_url"><?php esc_html_e( 'Address', 'terrafold' ); ?></label></th>
					<td>
						<?php if ( $pinned ) : ?>
							<code><?php echo esc_html( $app ); ?></code>
							<p class="description"><?php esc_html_e( 'Set in wp-config.php (TERRAFOLD_APP_URL).', 'terrafold' ); ?></p>
						<?php else : ?>
							<input name="terrafold_app_url" id="terrafold_app_url" type="url" class="regular-text code" value="<?php echo esc_attr( get_option( 'terrafold_app_url', '' ) ); ?>" placeholder="<?php echo esc_attr( TERRAFOLD_DEFAULT_APP_URL ? TERRAFOLD_DEFAULT_APP_URL : 'https://' ); ?>">
							<p class="description">
								<?php
								if ( TERRAFOLD_DEFAULT_APP_URL ) {
									esc_html_e( 'The web address where you edit your maps. Leave empty to use the standard Terrafold service.', 'terrafold' );
								} else {
									esc_html_e( 'The web address where you edit your maps.', 'terrafold' );
								}
								?>
							</p>
						<?php endif; ?>
					</td>
				</tr>
			</table>
			<?php
			if ( ! $pinned ) {
				submit_button( __( 'Save address', 'terrafold' ) );
			}
			?>
		</form>

		<h2><?php esc_html_e( '2. Connect your account (optional)', 'terrafold' ); ?></h2>
		<p><?php esc_html_e( 'Connecting lets you pick maps by name in the block editor. Without it, paste a map ID or embed link instead. The connection can only see the names of your maps.', 'terrafold' ); ?></p>
		<?php if ( ! $app ) : ?>
			<p><em><?php esc_html_e( 'Add the Terrafold address above first.', 'terrafold' ); ?></em></p>
		<?php elseif ( $conn ) : ?>
			<p>
				<?php
				printf(
					/* translators: 1: Terrafold workspace name, 2: date */
					esc_html__( 'Connected to %1$s since %2$s.', 'terrafold' ),
					'<strong>' . esc_html( $conn['workspace'] ? $conn['workspace'] : __( 'your workspace', 'terrafold' ) ) . '</strong>',
					esc_html( wp_date( get_option( 'date_format' ), (int) $conn['connected_at'] ) )
				);
				?>
			</p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="terrafold_disconnect">
				<?php wp_nonce_field( 'terrafold_disconnect' ); ?>
				<?php submit_button( __( 'Disconnect', 'terrafold' ), 'secondary', 'submit', false ); ?>
			</form>
		<?php else : ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="terrafold_connect">
				<?php wp_nonce_field( 'terrafold_connect' ); ?>
				<?php submit_button( __( 'Connect Terrafold account', 'terrafold' ), 'primary', 'submit', false ); ?>
			</form>
			<p class="description"><?php esc_html_e( 'You will sign in on Terrafold and come straight back here.', 'terrafold' ); ?></p>
		<?php endif; ?>

		<h2><?php esc_html_e( '3. Add a map to a page', 'terrafold' ); ?></h2>
		<p><?php esc_html_e( 'In the block editor, add the Terrafold Map block. In the classic editor or a page builder, use the shortcode:', 'terrafold' ); ?></p>
		<p><code>[terrafold id="YOUR-MAP-ID"]</code></p>
		<p class="description"><?php esc_html_e( 'Options: height="600" mobile_height="480" (fixed heights), or ratio="16/10" mobile_ratio="4/5"; radius="12" for rounded corners; title="Our stores" for screen readers; lazy="no" to load straight away.', 'terrafold' ); ?></p>
		<p class="description"><?php esc_html_e( 'Using Allowed websites on a Pro map? Add this site’s address to that list in Terrafold, or visitors here will see the free version.', 'terrafold' ); ?></p>
	</div>
	<?php
}
