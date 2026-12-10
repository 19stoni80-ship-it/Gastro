<?php
/**
 * Mehrsprachigkeit: Zusammenarbeit mit Polylang (kostenloses Plugin).
 *
 * Ohne Polylang funktioniert alles einsprachig. Mit Polylang:
 * - Gerichte und Speisekategorien sind pro Sprache übersetzbar.
 * - Texte aus dem Customizer (Slogan, Hinweise, Öffnungszeiten-Notiz)
 *   erscheinen unter Sprachen > Übersetzungen und lassen sich dort übersetzen.
 * - In der Kopfzeile erscheint automatisch ein Sprachumschalter.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Customizer-Texte, die übersetzbar sein sollen.
 *
 * @return array Schlüssel => Bezeichnung.
 */
function gv_translatable_mods() {
	return array(
		'gv_tagline'      => __( 'Tagline', 'gastro-vorlage' ),
		'gv_kind'         => __( 'Type of restaurant', 'gastro-vorlage' ),
		'gv_hero_button'  => __( 'Hero button text', 'gastro-vorlage' ),
		'gv_hours_note'   => __( 'Opening hours note', 'gastro-vorlage' ),
		'gv_reserve_text' => __( 'Reservation text', 'gastro-vorlage' ),
		'gv_order_text'   => __( 'Order text', 'gastro-vorlage' ),
		'gv_allergen_note'=> __( 'Allergen note', 'gastro-vorlage' ),
	);
}

/**
 * Texte bei Polylang registrieren.
 */
function gv_register_strings() {
	if ( ! function_exists( 'pll_register_string' ) ) {
		return;
	}
	foreach ( gv_translatable_mods() as $key => $label ) {
		$value = get_theme_mod( $key, '' );
		if ( '' !== $value ) {
			pll_register_string( $key, $value, 'Gastro-Vorlage', true );
		}
	}
	for ( $d = 0; $d < 7; $d++ ) {
		$value = get_theme_mod( 'gv_hours_' . $d, '' );
		if ( '' !== $value ) {
			pll_register_string( 'gv_hours_' . $d, $value, 'Gastro-Vorlage' );
		}
	}
}
add_action( 'init', 'gv_register_strings' );

/**
 * Customizer-Text lesen, bei Polylang in der aktuellen Sprache.
 *
 * @param string $key     theme_mod-Schlüssel.
 * @param string $default Standardwert.
 * @return string
 */
function gv_mod( $key, $default = '' ) {
	$value = get_theme_mod( $key, $default );
	if ( '' !== $value && function_exists( 'pll__' ) ) {
		$value = pll__( $value );
	}
	return (string) $value;
}

/**
 * Gerichte und Speisekategorien bei Polylang als übersetzbar anmelden.
 *
 * @param array $types Inhaltstypen.
 * @return array
 */
function gv_pll_post_types( $types ) {
	$types['gv_dish'] = 'gv_dish';
	return $types;
}
add_filter( 'pll_get_post_types', 'gv_pll_post_types' );

/**
 * @param array $taxonomies Taxonomien.
 * @return array
 */
function gv_pll_taxonomies( $taxonomies ) {
	$taxonomies['gv_dish_cat'] = 'gv_dish_cat';
	return $taxonomies;
}
add_filter( 'pll_get_taxonomies', 'gv_pll_taxonomies' );

/**
 * Sprachumschalter (nur sichtbar, wenn Polylang aktiv ist und mehr als eine Sprache hat).
 */
function gv_language_switcher() {
	if ( ! function_exists( 'pll_the_languages' ) ) {
		return;
	}
	$langs = pll_the_languages( array( 'raw' => 1, 'hide_if_empty' => 0 ) );
	if ( empty( $langs ) || count( $langs ) < 2 ) {
		return;
	}
	echo '<ul class="gv-lang" aria-label="' . esc_attr__( 'Language', 'gastro-vorlage' ) . '">';
	foreach ( $langs as $lang ) {
		printf(
			'<li><a href="%1$s" lang="%2$s" hreflang="%2$s"%3$s>%4$s</a></li>',
			esc_url( $lang['url'] ),
			esc_attr( $lang['locale'] ? str_replace( '_', '-', $lang['locale'] ) : $lang['slug'] ),
			$lang['current_lang'] ? ' aria-current="true"' : '',
			esc_html( strtoupper( $lang['slug'] ) )
		);
	}
	echo '</ul>';
}
