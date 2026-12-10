<?php
/**
 * Plugin Name: Gastro-Funktionen
 * Description: Tischreservierung und Online-Bestellung (Abholung/Lieferung) für Restaurants. Passt zum Theme „Gastro-Vorlage“, funktioniert aber auch mit anderen Themes über die Shortcodes [gastro_reservierung] und [gastro_bestellung].
 * Version: 0.1.0
 * Requires at least: 6.4
 * Requires PHP: 7.4
 * Author: Thomas
 * Text Domain: gastro-funktionen
 * Domain Path: /languages
 * License: GPLv2 or later
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

define( 'GF_VERSION', '0.1.0' );
define( 'GF_DIR', plugin_dir_path( __FILE__ ) );
define( 'GF_URL', plugin_dir_url( __FILE__ ) );

require GF_DIR . 'includes/helpers.php';
require GF_DIR . 'includes/settings.php';
require GF_DIR . 'includes/reservations.php';
require GF_DIR . 'includes/orders.php';
require GF_DIR . 'includes/privacy.php';

/**
 * Übersetzungen laden.
 */
function gf_load_textdomain() {
	load_plugin_textdomain( 'gastro-funktionen', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
}
add_action( 'init', 'gf_load_textdomain', 1 );

/**
 * Beim Aktivieren: Shortcodes im Theme „Gastro-Vorlage“ eintragen, falls dort noch leer.
 */
function gf_activate() {
	if ( '' === (string) get_theme_mod( 'gv_reserve_shortcode', '' ) ) {
		set_theme_mod( 'gv_reserve_shortcode', '[gastro_reservierung]' );
	}
	if ( '' === (string) get_theme_mod( 'gv_order_shortcode', '' ) && '' === (string) get_theme_mod( 'gv_order_url', '' ) ) {
		set_theme_mod( 'gv_order_shortcode', '[gastro_bestellung]' );
	}
}
register_activation_hook( __FILE__, 'gf_activate' );

/**
 * Beim Deaktivieren: geplante Bereinigung entfernen.
 */
function gf_deactivate() {
	wp_clear_scheduled_hook( 'gf_daily_cleanup' );
}
register_deactivation_hook( __FILE__, 'gf_deactivate' );

/**
 * Frontend-Dateien.
 */
function gf_assets() {
	wp_register_style( 'gastro-funktionen', GF_URL . 'assets/gastro.css', array(), GF_VERSION );
	wp_register_script( 'gastro-funktionen', GF_URL . 'assets/gastro.js', array(), GF_VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );
}
add_action( 'wp_enqueue_scripts', 'gf_assets' );
