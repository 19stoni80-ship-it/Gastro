<?php
/**
 * Datenschutz: Textvorschlag für die Datenschutzerklärung.
 * Erscheint unter Einstellungen > Datenschutz > „Leitfaden für Datenschutzerklärungen“.
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

/**
 * Vorschlagstext registrieren.
 */
function gf_privacy_suggestion() {
	if ( ! function_exists( 'wp_add_privacy_policy_content' ) ) {
		return;
	}
	$text  = '<h2>' . __( 'Table reservations and online orders', 'gastro-funktionen' ) . '</h2>';
	$text .= '<p>' . __( 'When you reserve a table or place an order on this website, we process the details you enter (name, email address, phone number, date, time, number of guests, delivery address, ordered dishes and your message). We use this data only to process your reservation or order and to contact you about it (Art. 6 (1) (b) GDPR).', 'gastro-funktionen' ) . '</p>';
	$text .= '<p>' . __( 'You receive confirmations by email. We do not pass your data on to third parties. Reservations and orders are deleted automatically after 90 days, unless we are legally required to keep them longer (e.g. for tax purposes).', 'gastro-funktionen' ) . '</p>';
	$text .= '<h2>' . __( 'Map', 'gastro-funktionen' ) . '</h2>';
	$text .= '<p>' . __( 'Our directions section can show a map from OpenStreetMap (OpenStreetMap Foundation, St John’s Innovation Centre, Cowley Road, Cambridge, CB4 0WS, United Kingdom). The map is only loaded after you click “Load map”. Only then is your IP address transferred to OpenStreetMap (Art. 6 (1) (a) GDPR).', 'gastro-funktionen' ) . '</p>';
	$text .= '<h2>' . __( 'Cookies', 'gastro-funktionen' ) . '</h2>';
	$text .= '<p>' . __( 'This website does not use cookies for tracking or advertising. Technically necessary cookies are only set when you log in to the administration area.', 'gastro-funktionen' ) . '</p>';
	wp_add_privacy_policy_content( 'Gastro-Funktionen', wp_kses_post( wpautop( $text, false ) ) );
}
add_action( 'admin_init', 'gf_privacy_suggestion' );
