<?php
/**
 * Hilfsfunktionen.
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

/**
 * Standardwerte der Einstellungen.
 *
 * @return array
 */
function gf_defaults() {
	return array(
		'notify_email'      => '',
		'res_enabled'       => 1,
		'res_max_guests'    => 10,
		'res_interval'      => 30,
		'res_last_before'   => 90,
		'res_lead_hours'    => 2,
		'res_days_ahead'    => 60,
		'res_fallback_from' => '11:30',
		'res_fallback_to'   => '22:00',
		'ord_enabled'       => 1,
		'ord_pickup'        => 1,
		'ord_delivery'      => 1,
		'ord_min_value'     => '15',
		'ord_delivery_fee'  => '3',
		'ord_free_from'     => '40',
		'ord_postcodes'     => '',
		'ord_lead_minutes'  => 30,
		'ord_pay_cash'      => 1,
		'ord_pay_card'      => 1,
		'ord_note'          => '',
	);
}

/**
 * Einstellung lesen.
 *
 * @param string $key Schlüssel.
 * @return mixed
 */
function gf_opt( $key ) {
	$opts = wp_parse_args( (array) get_option( 'gf_settings', array() ), gf_defaults() );
	return isset( $opts[ $key ] ) ? $opts[ $key ] : null;
}

/**
 * E-Mail-Adresse des Restaurants für Benachrichtigungen.
 *
 * @return string
 */
function gf_notify_email() {
	$email = gf_opt( 'notify_email' );
	if ( ! $email ) {
		$email = get_theme_mod( 'gv_email', '' );
	}
	return $email ? $email : get_option( 'admin_email' );
}

/**
 * Preis formatieren (12,50 €).
 *
 * @param float $value Betrag.
 * @return string
 */
function gf_money( $value ) {
	$symbol = get_theme_mod( 'gv_currency', '€' );
	$en     = 0 === strpos( determine_locale(), 'en' );
	return $symbol . ' ' . number_format( (float) $value, 2, $en ? '.' : ',', $en ? ',' : '.' );
}

/**
 * Betrag aus Eingabe ("12,50" oder "12.50").
 *
 * @param mixed $value Eingabe.
 * @return float
 */
function gf_amount( $value ) {
	return (float) str_replace( ',', '.', preg_replace( '/[^0-9,.]/', '', (string) $value ) );
}

/**
 * Einfache Sperre gegen massenhaftes Absenden (pro IP, gehasht gespeichert).
 *
 * @param string $action Aktion.
 * @param int    $max    Erlaubte Anzahl.
 * @param int    $window Zeitfenster in Sekunden.
 * @return bool True, wenn gesperrt.
 */
function gf_rate_limited( $action, $max = 5, $window = 600 ) {
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key = 'gf_rl_' . $action . '_' . substr( wp_hash( $ip ), 0, 16 );
	$n   = (int) get_transient( $key );
	if ( $n >= $max ) {
		return true;
	}
	set_transient( $key, $n + 1, $window );
	return false;
}

/**
 * Öffnungszeiten eines Datums als Minuten-Bereiche.
 * Nutzt die Öffnungszeiten aus dem Theme „Gastro-Vorlage“, sonst die Ersatzzeiten aus den Einstellungen.
 *
 * @param string $date Datum Y-m-d.
 * @return array Liste aus [ von, bis ] in Minuten; leer = geschlossen.
 */
function gf_open_ranges( $date ) {
	$ts  = strtotime( $date . ' 12:00:00' );
	$day = (int) gmdate( 'N', $ts ) - 1;

	$has_theme_hours = false;
	for ( $d = 0; $d < 7; $d++ ) {
		if ( '' !== trim( (string) get_theme_mod( 'gv_hours_' . $d, '' ) ) ) {
			$has_theme_hours = true;
			break;
		}
	}
	$text = $has_theme_hours
		? (string) get_theme_mod( 'gv_hours_' . $day, '' )
		: gf_opt( 'res_fallback_from' ) . '-' . gf_opt( 'res_fallback_to' );

	$ranges = array();
	if ( preg_match_all( '/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/u', $text, $m, PREG_SET_ORDER ) ) {
		foreach ( $m as $r ) {
			$from = (int) $r[1] * 60 + (int) $r[2];
			$to   = (int) $r[3] * 60 + (int) $r[4];
			if ( $to <= $from ) {
				$to += 24 * 60; // Über Mitternacht.
			}
			$ranges[] = array( $from, $to );
		}
	}
	return $ranges;
}

/**
 * Minuten als HH:MM.
 *
 * @param int $min Minuten.
 * @return string
 */
function gf_hm( $min ) {
	$min = $min % ( 24 * 60 );
	return sprintf( '%02d:%02d', intdiv( $min, 60 ), $min % 60 );
}

/**
 * Jetzt als Zeitstempel in der Zeitzone der Website.
 *
 * @return DateTimeImmutable
 */
function gf_now() {
	return new DateTimeImmutable( 'now', wp_timezone() );
}

/**
 * E-Mail senden (Text, Absender = Website-Name).
 *
 * @param string $to       Empfänger.
 * @param string $subject  Betreff.
 * @param string $body     Text.
 * @param string $reply_to Antwortadresse.
 * @return bool
 */
function gf_mail( $to, $subject, $body, $reply_to = '' ) {
	$headers = array( 'Content-Type: text/plain; charset=UTF-8' );
	if ( $reply_to && is_email( $reply_to ) ) {
		$headers[] = 'Reply-To: ' . $reply_to;
	}
	$footer = "\n\n--\n" . get_bloginfo( 'name' ) . "\n" . implode( ', ', array_filter( array( get_theme_mod( 'gv_street', '' ), get_theme_mod( 'gv_city', '' ) ) ) ) . "\n" . get_theme_mod( 'gv_phone', '' ) . "\n" . home_url( '/' );
	return wp_mail( $to, '[' . wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ) . '] ' . $subject, $body . $footer, $headers );
}

/**
 * Link zur Datenschutzseite für Einwilligungstexte.
 *
 * @return string HTML.
 */
function gf_privacy_link() {
	$url = get_privacy_policy_url();
	$txt = __( 'privacy policy', 'gastro-funktionen' );
	return $url ? '<a href="' . esc_url( $url ) . '" target="_blank" rel="noopener">' . esc_html( $txt ) . '</a>' : esc_html( $txt );
}

/**
 * Fehler- oder Erfolgsmeldung.
 *
 * @param string $type    success|error.
 * @param string $message Text.
 * @return string HTML.
 */
function gf_notice( $type, $message ) {
	$role = 'error' === $type ? 'alert' : 'status';
	return '<div class="gf-notice gf-notice--' . esc_attr( $type ) . '" role="' . $role . '" tabindex="-1">' . wp_kses_post( $message ) . '</div>';
}
