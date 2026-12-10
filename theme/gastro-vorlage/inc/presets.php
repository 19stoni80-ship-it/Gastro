<?php
/**
 * Stil-Varianten (Presets) und Schriften.
 *
 * Ein Preset liefert Farben und Schrift. Jeder Wert kann im Customizer
 * einzeln überschrieben werden.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Alle Stil-Varianten.
 *
 * @return array
 */
function gv_presets() {
	return array(
		'pizzeria' => array(
			'label'      => __( 'Pizzeria / Italian', 'gastro-vorlage' ),
			'bg'         => '#FBF7F1',
			'surface'    => '#FFFFFF',
			'ink'        => '#2A1F1A',
			'muted'      => '#6B5A50',
			'line'       => '#E8DED3',
			'accent'     => '#B3261E',
			'accent_ink' => '#FFFFFF',
			'font'       => 'serif-modern',
		),
		'taverne'  => array(
			'label'      => __( 'Greek taverna', 'gastro-vorlage' ),
			'bg'         => '#F4F7FA',
			'surface'    => '#FFFFFF',
			'ink'        => '#0F2A3D',
			'muted'      => '#4A6172',
			'line'       => '#D6E0E8',
			'accent'     => '#1F5F99',
			'accent_ink' => '#FFFFFF',
			'font'       => 'serif-classic',
		),
		'gasthaus' => array(
			'label'      => __( 'Austrian inn', 'gastro-vorlage' ),
			'bg'         => '#F6F3EA',
			'surface'    => '#FFFFFF',
			'ink'        => '#22301F',
			'muted'      => '#56614F',
			'line'       => '#E1DCCB',
			'accent'     => '#3F6B3A',
			'accent_ink' => '#FFFFFF',
			'font'       => 'serif-display',
		),
		'asia'     => array(
			'label'      => __( 'Asian restaurant (dark)', 'gastro-vorlage' ),
			'bg'         => '#16130F',
			'surface'    => '#221D17',
			'ink'        => '#F3EDE2',
			'muted'      => '#BDB3A4',
			'line'       => '#3D342A',
			'accent'     => '#D4A13A',
			'accent_ink' => '#16130F',
			'font'       => 'serif-classic',
		),
		'modern'   => array(
			'label'      => __( 'Modern / neutral', 'gastro-vorlage' ),
			'bg'         => '#FFFFFF',
			'surface'    => '#F5F5F4',
			'ink'        => '#1C1917',
			'muted'      => '#57534E',
			'line'       => '#E7E5E4',
			'accent'     => '#C2410C',
			'accent_ink' => '#FFFFFF',
			'font'       => 'sans',
		),
	);
}

/**
 * Schriften für Überschriften.
 *
 * Bewusst nur Systemschriften: keine Verbindung zu Google Fonts,
 * damit kein Datenschutzproblem (DSGVO) entsteht.
 *
 * @return array
 */
function gv_font_stacks() {
	return array(
		'serif-classic' => array(
			'label' => __( 'Classic serif', 'gastro-vorlage' ),
			'stack' => 'Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, serif',
		),
		'serif-modern'  => array(
			'label' => __( 'Elegant serif', 'gastro-vorlage' ),
			'stack' => '"Iowan Old Style", "Palatino Linotype", Palatino, "URW Palladio L", P052, Georgia, serif',
		),
		'serif-display' => array(
			'label' => __( 'Traditional serif', 'gastro-vorlage' ),
			'stack' => 'Didot, "Bodoni MT", "Book Antiqua", Garamond, "Times New Roman", serif',
		),
		'sans'          => array(
			'label' => __( 'Modern sans-serif', 'gastro-vorlage' ),
			'stack' => 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
		),
	);
}

/**
 * Felder, die das Preset vorgibt und der Customizer überschreiben kann.
 *
 * @return array
 */
function gv_style_keys() {
	return array( 'bg', 'surface', 'ink', 'muted', 'line', 'accent', 'accent_ink', 'font' );
}

/**
 * Aktive Werte: Preset plus Überschreibungen aus dem Customizer.
 *
 * @return array
 */
function gv_theme_values() {
	$presets = gv_presets();
	$key     = get_theme_mod( 'gv_preset', 'pizzeria' );
	$values  = isset( $presets[ $key ] ) ? $presets[ $key ] : $presets['pizzeria'];

	foreach ( gv_style_keys() as $k ) {
		$custom = get_theme_mod( 'gv_' . $k, '' );
		if ( '' !== $custom && null !== $custom ) {
			$values[ $k ] = $custom;
		}
	}
	return $values;
}
