<?php
/**
 * Customizer: alle Einstellungen, die der Betreiber selbst ändert.
 *
 * Zu finden unter Design > Customizer > Restaurant.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Wochentage (0 = Montag).
 *
 * @return array
 */
function gv_weekdays() {
	return array(
		__( 'Monday', 'gastro-vorlage' ),
		__( 'Tuesday', 'gastro-vorlage' ),
		__( 'Wednesday', 'gastro-vorlage' ),
		__( 'Thursday', 'gastro-vorlage' ),
		__( 'Friday', 'gastro-vorlage' ),
		__( 'Saturday', 'gastro-vorlage' ),
		__( 'Sunday', 'gastro-vorlage' ),
	);
}

/**
 * Bereiche der Startseite, die ein- und ausgeschaltet werden können.
 *
 * @return array
 */
function gv_sections() {
	return array(
		'info'    => __( 'Info bar (hours, address, phone)', 'gastro-vorlage' ),
		'about'   => __( 'About us / page content', 'gastro-vorlage' ),
		'menu'    => __( 'Menu', 'gastro-vorlage' ),
		'gallery' => __( 'Gallery', 'gastro-vorlage' ),
		'reserve' => __( 'Reservations', 'gastro-vorlage' ),
		'order'   => __( 'Online ordering', 'gastro-vorlage' ),
		'map'     => __( 'Directions & map', 'gastro-vorlage' ),
	);
}

/**
 * Hex-Farbe oder leer (leer = Wert aus der Stil-Variante).
 *
 * @param string $value Wert.
 * @return string
 */
function gv_sanitize_color_or_empty( $value ) {
	return '' === $value ? '' : (string) sanitize_hex_color( $value );
}

/**
 * @param mixed $value Wert.
 * @return bool
 */
function gv_sanitize_bool( $value ) {
	return (bool) $value;
}

/**
 * Auswahl absichern.
 *
 * @param string               $value   Wert.
 * @param WP_Customize_Setting $setting Einstellung.
 * @return string
 */
function gv_sanitize_choice( $value, $setting ) {
	$control = $setting->manager->get_control( $setting->id );
	$choices = $control ? $control->choices : array();
	return array_key_exists( $value, $choices ) ? $value : $setting->default;
}

/**
 * Nur [shortcode]-Text zulassen.
 *
 * @param string $value Wert.
 * @return string
 */
function gv_sanitize_shortcode( $value ) {
	$value = trim( wp_strip_all_tags( $value ) );
	return preg_match( '/^\[[^\]]+\]$/', $value ) ? $value : '';
}

/**
 * Customizer registrieren.
 *
 * @param WP_Customize_Manager $wp Customizer.
 */
function gv_customize_register( $wp ) {
	$wp->add_panel(
		'gv_panel',
		array(
			'title'       => __( 'Restaurant', 'gastro-vorlage' ),
			'description' => __( 'Everything about your restaurant: look, texts, opening hours, contact.', 'gastro-vorlage' ),
			'priority'    => 20,
		)
	);

	$add = function ( $section, $id, $label, $args = array() ) use ( $wp ) {
		$args = wp_parse_args(
			$args,
			array(
				'type'     => 'text',
				'default'  => '',
				'sanitize' => 'sanitize_text_field',
				'desc'     => '',
				'choices'  => array(),
			)
		);
		$wp->add_setting(
			$id,
			array(
				'default'           => $args['default'],
				'sanitize_callback' => $args['sanitize'],
				'transport'         => 'refresh',
			)
		);
		$control = array(
			'section'     => $section,
			'label'       => $label,
			'description' => $args['desc'],
		);
		if ( 'color' === $args['type'] ) {
			$wp->add_control( new WP_Customize_Color_Control( $wp, $id, $control ) );
		} elseif ( 'media' === $args['type'] ) {
			$control['mime_type'] = 'image';
			$wp->add_control( new WP_Customize_Media_Control( $wp, $id, $control ) );
		} else {
			$control['type'] = $args['type'];
			if ( $args['choices'] ) {
				$control['choices'] = $args['choices'];
			}
			$wp->add_control( $id, $control );
		}
	};

	/* Stil */
	$wp->add_section( 'gv_style', array( 'title' => __( 'Look: style, colours, font', 'gastro-vorlage' ), 'panel' => 'gv_panel', 'priority' => 10 ) );
	$preset_choices = array();
	foreach ( gv_presets() as $k => $p ) {
		$preset_choices[ $k ] = $p['label'];
	}
	$add( 'gv_style', 'gv_preset', __( 'Style', 'gastro-vorlage' ), array( 'type' => 'select', 'default' => 'pizzeria', 'sanitize' => 'gv_sanitize_choice', 'choices' => $preset_choices, 'desc' => __( 'Sets colours and font. You can change single colours below.', 'gastro-vorlage' ) ) );
	$font_choices = array( '' => __( '(as in style)', 'gastro-vorlage' ) );
	foreach ( gv_font_stacks() as $k => $f ) {
		$font_choices[ $k ] = $f['label'];
	}
	$add( 'gv_style', 'gv_font', __( 'Heading font', 'gastro-vorlage' ), array( 'type' => 'select', 'sanitize' => 'gv_sanitize_choice', 'choices' => $font_choices ) );
	$colors = array(
		'gv_accent'     => __( 'Accent colour (buttons)', 'gastro-vorlage' ),
		'gv_accent_ink' => __( 'Text on accent colour', 'gastro-vorlage' ),
		'gv_bg'         => __( 'Background', 'gastro-vorlage' ),
		'gv_surface'    => __( 'Background of boxes', 'gastro-vorlage' ),
		'gv_ink'        => __( 'Text colour', 'gastro-vorlage' ),
		'gv_muted'      => __( 'Secondary text colour', 'gastro-vorlage' ),
		'gv_line'       => __( 'Lines', 'gastro-vorlage' ),
	);
	foreach ( $colors as $id => $label ) {
		$add( 'gv_style', $id, $label, array( 'type' => 'color', 'sanitize' => 'gv_sanitize_color_or_empty', 'desc' => __( 'Leave empty to use the style colour.', 'gastro-vorlage' ) ) );
	}

	/* Startbereich */
	$wp->add_section( 'gv_hero', array( 'title' => __( 'Hero section', 'gastro-vorlage' ), 'panel' => 'gv_panel', 'priority' => 20 ) );
	$add( 'gv_hero', 'gv_kind', __( 'Type of restaurant', 'gastro-vorlage' ), array( 'desc' => __( 'Small line above the name, e.g. "Pizzeria · wood-fired oven".', 'gastro-vorlage' ) ) );
	$add( 'gv_hero', 'gv_tagline', __( 'Tagline', 'gastro-vorlage' ), array( 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ) );
	$add( 'gv_hero', 'gv_hero_image', __( 'Hero photo', 'gastro-vorlage' ), array( 'type' => 'media', 'sanitize' => 'absint' ) );
	$add( 'gv_hero', 'gv_hero_button', __( 'Hero button text', 'gastro-vorlage' ), array( 'desc' => __( 'Empty = "Book a table".', 'gastro-vorlage' ) ) );

	/* Kontakt */
	$wp->add_section( 'gv_contact', array( 'title' => __( 'Contact & address', 'gastro-vorlage' ), 'panel' => 'gv_panel', 'priority' => 30 ) );
	$add( 'gv_contact', 'gv_street', __( 'Street and number', 'gastro-vorlage' ) );
	$add( 'gv_contact', 'gv_city', __( 'Postcode and city', 'gastro-vorlage' ) );
	$add( 'gv_contact', 'gv_phone', __( 'Phone', 'gastro-vorlage' ) );
	$add( 'gv_contact', 'gv_email', __( 'Email', 'gastro-vorlage' ), array( 'type' => 'email', 'sanitize' => 'sanitize_email' ) );
	$add( 'gv_contact', 'gv_map_query', __( 'Address for the map', 'gastro-vorlage' ), array( 'desc' => __( 'Empty = street and city from above.', 'gastro-vorlage' ) ) );
	$add( 'gv_contact', 'gv_map_coords', __( 'Map coordinates (optional)', 'gastro-vorlage' ), array( 'desc' => __( 'Only if the map shows the wrong place. Format: 48.2082, 16.3738', 'gastro-vorlage' ) ) );
	$add( 'gv_contact', 'gv_instagram', 'Instagram', array( 'type' => 'url', 'sanitize' => 'esc_url_raw' ) );
	$add( 'gv_contact', 'gv_facebook', 'Facebook', array( 'type' => 'url', 'sanitize' => 'esc_url_raw' ) );

	/* Öffnungszeiten */
	$wp->add_section(
		'gv_hours',
		array(
			'title'       => __( 'Opening hours', 'gastro-vorlage' ),
			'panel'       => 'gv_panel',
			'priority'    => 40,
			'description' => __( 'Format: 11:30-14:30, 17:30-22:00. Leave a day empty if you are closed.', 'gastro-vorlage' ),
		)
	);
	foreach ( gv_weekdays() as $i => $day ) {
		$add( 'gv_hours', 'gv_hours_' . $i, $day );
	}
	$add( 'gv_hours', 'gv_hours_note', __( 'Note (e.g. holidays)', 'gastro-vorlage' ), array( 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ) );

	/* Speisekarte */
	$wp->add_section( 'gv_menu', array( 'title' => __( 'Menu settings', 'gastro-vorlage' ), 'panel' => 'gv_panel', 'priority' => 50 ) );
	$add( 'gv_menu', 'gv_currency', __( 'Currency symbol', 'gastro-vorlage' ), array( 'default' => '€' ) );
	$add( 'gv_menu', 'gv_show_numbers', __( 'Show menu numbers', 'gastro-vorlage' ), array( 'type' => 'checkbox', 'default' => false, 'sanitize' => 'gv_sanitize_bool' ) );
	$add( 'gv_menu', 'gv_allergen_note', __( 'Allergen note', 'gastro-vorlage' ), array( 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field', 'desc' => __( 'Shown below the menu. Empty = standard text about the 14 EU allergens.', 'gastro-vorlage' ) ) );

	/* Reservierung & Bestellung */
	$wp->add_section(
		'gv_booking',
		array(
			'title'       => __( 'Reservations & ordering', 'gastro-vorlage' ),
			'panel'       => 'gv_panel',
			'priority'    => 60,
			'description' => __( 'Paste the shortcode of your reservation or ordering plugin here. Without a shortcode, guests see your phone number and email.', 'gastro-vorlage' ),
		)
	);
	$add( 'gv_booking', 'gv_reserve_text', __( 'Reservation text', 'gastro-vorlage' ), array( 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ) );
	$add( 'gv_booking', 'gv_reserve_shortcode', __( 'Reservation shortcode', 'gastro-vorlage' ), array( 'sanitize' => 'gv_sanitize_shortcode' ) );
	$add( 'gv_booking', 'gv_order_text', __( 'Order text', 'gastro-vorlage' ), array( 'type' => 'textarea', 'sanitize' => 'sanitize_textarea_field' ) );
	$add( 'gv_booking', 'gv_order_shortcode', __( 'Ordering shortcode', 'gastro-vorlage' ), array( 'sanitize' => 'gv_sanitize_shortcode' ) );
	$add( 'gv_booking', 'gv_order_url', __( 'Or link to an external ordering service', 'gastro-vorlage' ), array( 'type' => 'url', 'sanitize' => 'esc_url_raw' ) );

	/* Bereiche */
	$wp->add_section( 'gv_layout', array( 'title' => __( 'Show / hide sections', 'gastro-vorlage' ), 'panel' => 'gv_panel', 'priority' => 70 ) );
	foreach ( gv_sections() as $key => $label ) {
		$add( 'gv_layout', 'gv_show_' . $key, $label, array( 'type' => 'checkbox', 'default' => true, 'sanitize' => 'gv_sanitize_bool' ) );
	}
}
add_action( 'customize_register', 'gv_customize_register' );

/**
 * Ist ein Bereich eingeschaltet?
 *
 * @param string $key Bereich.
 * @return bool
 */
function gv_show( $key ) {
	return (bool) get_theme_mod( 'gv_show_' . $key, true );
}
