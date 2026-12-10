<?php
/**
 * Gastro-Vorlage: Theme-Funktionen.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

define( 'GV_VERSION', '0.1.0' );
define( 'GV_DIR', get_template_directory() );
define( 'GV_URI', get_template_directory_uri() );

require GV_DIR . '/inc/presets.php';
require GV_DIR . '/inc/i18n.php';
require GV_DIR . '/inc/menu-cpt.php';
require GV_DIR . '/inc/customizer.php';
require GV_DIR . '/inc/template-tags.php';
require GV_DIR . '/inc/demo-content.php';

/**
 * Grundeinstellungen des Themes.
 */
function gv_setup() {
	load_theme_textdomain( 'gastro-vorlage', GV_DIR . '/languages' );

	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'custom-logo', array( 'height' => 96, 'width' => 96, 'flex-width' => true, 'flex-height' => true ) );
	add_theme_support( 'html5', array( 'search-form', 'gallery', 'caption', 'style', 'script', 'navigation-widgets' ) );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'align-wide' );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'assets/css/main.css' );

	add_image_size( 'gv-dish', 240, 240, true );
	add_image_size( 'gv-gallery', 800, 600, true );

	register_nav_menus(
		array(
			'primary' => __( 'Main navigation', 'gastro-vorlage' ),
			'footer'  => __( 'Footer links', 'gastro-vorlage' ),
		)
	);
}
add_action( 'after_setup_theme', 'gv_setup' );

/**
 * Styles und Skripte laden.
 */
function gv_assets() {
	wp_enqueue_style( 'gastro-vorlage', GV_URI . '/assets/css/main.css', array(), GV_VERSION );
	wp_add_inline_style( 'gastro-vorlage', gv_css_variables() );
	wp_enqueue_script( 'gastro-vorlage', GV_URI . '/assets/js/theme.js', array(), GV_VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );
}
add_action( 'wp_enqueue_scripts', 'gv_assets' );

/**
 * Farben und Schrift als CSS-Variablen aus Preset und Customizer.
 *
 * @return string
 */
function gv_css_variables() {
	$t     = gv_theme_values();
	$fonts = gv_font_stacks();
	$head  = isset( $fonts[ $t['font'] ] ) ? $fonts[ $t['font'] ]['stack'] : $fonts['serif-classic']['stack'];

	$vars = array(
		'--gv-bg'         => $t['bg'],
		'--gv-surface'    => $t['surface'],
		'--gv-ink'        => $t['ink'],
		'--gv-muted'      => $t['muted'],
		'--gv-line'       => $t['line'],
		'--gv-accent'     => $t['accent'],
		'--gv-accent-ink' => $t['accent_ink'],
		'--gv-font-head'  => $head,
	);

	$css = ':root{';
	foreach ( $vars as $k => $v ) {
		$css .= $k . ':' . wp_strip_all_tags( $v ) . ';';
	}
	return $css . '}';
}

/**
 * Ein Fallback-Menü, solange kein eigenes Menü angelegt ist.
 */
function gv_fallback_menu() {
	$items = array(
		'#speisekarte' => __( 'Menu', 'gastro-vorlage' ),
		'#galerie'     => __( 'Gallery', 'gastro-vorlage' ),
		'#reservieren' => __( 'Reservations', 'gastro-vorlage' ),
		'#anfahrt'     => __( 'Directions', 'gastro-vorlage' ),
	);
	if ( gv_show( 'order' ) && ( get_theme_mod( 'gv_order_shortcode', '' ) || get_theme_mod( 'gv_order_url', '' ) ) ) {
		$items = array_slice( $items, 0, 1, true ) + array( '#bestellen' => __( 'Order online', 'gastro-vorlage' ) ) + array_slice( $items, 1, null, true );
	}
	echo '<ul class="gv-nav__list">';
	foreach ( $items as $href => $label ) {
		$url = is_front_page() ? $href : home_url( '/' ) . $href;
		printf( '<li><a href="%s">%s</a></li>', esc_url( $url ), esc_html( $label ) );
	}
	echo '</ul>';
}
