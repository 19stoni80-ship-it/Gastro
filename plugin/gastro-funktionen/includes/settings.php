<?php
/**
 * Einstellungsseite: Einstellungen > Gastro-Funktionen.
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

/**
 * Felddefinitionen, gruppiert.
 *
 * @return array
 */
function gf_settings_fields() {
	return array(
		'general' => array(
			'title'  => __( 'General', 'gastro-funktionen' ),
			'fields' => array(
				'notify_email' => array( 'email', __( 'Email for new reservations and orders', 'gastro-funktionen' ), __( 'Empty = email from the theme, otherwise the admin email.', 'gastro-funktionen' ) ),
			),
		),
		'res'     => array(
			'title'  => __( 'Table reservations', 'gastro-funktionen' ),
			'fields' => array(
				'res_enabled'       => array( 'checkbox', __( 'Accept reservation requests', 'gastro-funktionen' ), '' ),
				'res_max_guests'    => array( 'number', __( 'Maximum guests per request', 'gastro-funktionen' ), __( 'Larger groups are asked to call.', 'gastro-funktionen' ) ),
				'res_interval'      => array( 'number', __( 'Time slots every … minutes', 'gastro-funktionen' ), '' ),
				'res_last_before'   => array( 'number', __( 'Last reservation … minutes before closing', 'gastro-funktionen' ), '' ),
				'res_lead_hours'    => array( 'number', __( 'Earliest reservation … hours from now', 'gastro-funktionen' ), '' ),
				'res_days_ahead'    => array( 'number', __( 'Reservations up to … days ahead', 'gastro-funktionen' ), '' ),
				'res_fallback_from' => array( 'text', __( 'Opening time (only without theme opening hours)', 'gastro-funktionen' ), '' ),
				'res_fallback_to'   => array( 'text', __( 'Closing time (only without theme opening hours)', 'gastro-funktionen' ), '' ),
			),
		),
		'ord'     => array(
			'title'  => __( 'Online ordering', 'gastro-funktionen' ),
			'fields' => array(
				'ord_enabled'      => array( 'checkbox', __( 'Accept online orders', 'gastro-funktionen' ), '' ),
				'ord_pickup'       => array( 'checkbox', __( 'Offer pickup', 'gastro-funktionen' ), '' ),
				'ord_delivery'     => array( 'checkbox', __( 'Offer delivery', 'gastro-funktionen' ), '' ),
				'ord_min_value'    => array( 'text', __( 'Minimum order value for delivery', 'gastro-funktionen' ), '' ),
				'ord_delivery_fee' => array( 'text', __( 'Delivery fee', 'gastro-funktionen' ), '' ),
				'ord_free_from'    => array( 'text', __( 'Free delivery from', 'gastro-funktionen' ), __( 'Empty or 0 = never free.', 'gastro-funktionen' ) ),
				'ord_postcodes'    => array( 'text', __( 'Delivery postcodes', 'gastro-funktionen' ), __( 'Separated by commas, e.g. 1010, 1020, 1030. Empty = all.', 'gastro-funktionen' ) ),
				'ord_lead_minutes' => array( 'number', __( 'Preparation time in minutes', 'gastro-funktionen' ), __( 'Earliest pickup or delivery time from now.', 'gastro-funktionen' ) ),
				'ord_pay_cash'     => array( 'checkbox', __( 'Payment: cash', 'gastro-funktionen' ), '' ),
				'ord_pay_card'     => array( 'checkbox', __( 'Payment: card on pickup / delivery', 'gastro-funktionen' ), '' ),
				'ord_note'         => array( 'textarea', __( 'Note above the order form', 'gastro-funktionen' ), '' ),
			),
		),
	);
}

/**
 * Menüpunkte im Admin.
 */
function gf_admin_menu() {
	add_options_page( __( 'Gastro functions', 'gastro-funktionen' ), __( 'Gastro functions', 'gastro-funktionen' ), 'manage_options', 'gf-settings', 'gf_settings_page' );
}
add_action( 'admin_menu', 'gf_admin_menu' );

/**
 * Einstellung registrieren.
 */
function gf_register_settings() {
	register_setting( 'gf_settings', 'gf_settings', array( 'sanitize_callback' => 'gf_sanitize_settings', 'default' => gf_defaults() ) );
}
add_action( 'admin_init', 'gf_register_settings' );

/**
 * Eingaben absichern.
 *
 * @param array $input Eingaben.
 * @return array
 */
function gf_sanitize_settings( $input ) {
	$input = (array) $input;
	$out   = array();
	foreach ( gf_settings_fields() as $group ) {
		foreach ( $group['fields'] as $key => $f ) {
			$type = $f[0];
			$val  = isset( $input[ $key ] ) ? $input[ $key ] : '';
			switch ( $type ) {
				case 'checkbox':
					$out[ $key ] = empty( $val ) ? 0 : 1;
					break;
				case 'number':
					$out[ $key ] = max( 0, (int) $val );
					break;
				case 'email':
					$out[ $key ] = sanitize_email( $val );
					break;
				case 'textarea':
					$out[ $key ] = sanitize_textarea_field( $val );
					break;
				default:
					$out[ $key ] = sanitize_text_field( $val );
			}
		}
	}
	$out['res_interval'] = max( 10, $out['res_interval'] );
	return $out;
}

/**
 * Einstellungsseite.
 */
function gf_settings_page() {
	$opts = wp_parse_args( (array) get_option( 'gf_settings', array() ), gf_defaults() );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Gastro functions', 'gastro-funktionen' ); ?></h1>
		<p><?php echo wp_kses_post( __( 'Shortcodes: <code>[gastro_reservierung]</code> for the reservation form, <code>[gastro_bestellung]</code> for online ordering. With the theme "Gastro-Vorlage" they are added automatically.', 'gastro-funktionen' ) ); ?></p>
		<form method="post" action="options.php">
			<?php settings_fields( 'gf_settings' ); ?>
			<?php foreach ( gf_settings_fields() as $group ) : ?>
				<h2><?php echo esc_html( $group['title'] ); ?></h2>
				<table class="form-table" role="presentation">
					<?php
					foreach ( $group['fields'] as $key => $f ) :
						list( $type, $label, $desc ) = $f;
						$name = 'gf_settings[' . $key . ']';
						$id   = 'gf_' . $key;
						?>
						<tr>
							<th scope="row"><label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $label ); ?></label></th>
							<td>
								<?php if ( 'checkbox' === $type ) : ?>
									<input type="checkbox" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $name ); ?>" value="1" <?php checked( ! empty( $opts[ $key ] ) ); ?>>
								<?php elseif ( 'textarea' === $type ) : ?>
									<textarea id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $name ); ?>" rows="3" class="large-text"><?php echo esc_textarea( $opts[ $key ] ); ?></textarea>
								<?php else : ?>
									<input type="<?php echo esc_attr( $type ); ?>" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $name ); ?>" value="<?php echo esc_attr( $opts[ $key ] ); ?>" class="<?php echo 'number' === $type ? 'small-text' : 'regular-text'; ?>">
								<?php endif; ?>
								<?php if ( $desc ) : ?>
									<p class="description"><?php echo esc_html( $desc ); ?></p>
								<?php endif; ?>
							</td>
						</tr>
					<?php endforeach; ?>
				</table>
			<?php endforeach; ?>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}
