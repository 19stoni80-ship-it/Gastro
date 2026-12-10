<?php
/**
 * Hilfsfunktionen für die Vorlagen.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Öffnungszeiten eines Tages (0 = Montag), leer = geschlossen.
 *
 * @param int $day Tag.
 * @return string
 */
function gv_hours( $day ) {
	$hours = trim( gv_mod( 'gv_hours_' . (int) $day ) );
	return (string) preg_replace( '/(\d)\s*-\s*(\d)/', '$1 – $2', $hours );
}

/**
 * Index des heutigen Tages in der Zeitzone der Website.
 *
 * @return int
 */
function gv_today() {
	return (int) wp_date( 'N' ) - 1;
}

/**
 * Sind überhaupt Öffnungszeiten eingetragen?
 *
 * @return bool
 */
function gv_has_hours() {
	for ( $d = 0; $d < 7; $d++ ) {
		if ( '' !== gv_hours( $d ) ) {
			return true;
		}
	}
	return false;
}

/**
 * Öffnungszeiten zusammengefasst: gleiche aufeinanderfolgende Tage werden gruppiert.
 *
 * @return array Liste aus [ 'label' => 'Mo – Fr', 'hours' => '...', 'today' => bool ].
 */
function gv_hours_grouped() {
	$days  = gv_weekdays();
	$today = gv_today();
	$rows  = array();
	$start = 0;
	for ( $d = 1; $d <= 7; $d++ ) {
		if ( 7 === $d || gv_hours( $d ) !== gv_hours( $start ) ) {
			$end    = $d - 1;
			$label  = $start === $end ? $days[ $start ] : $days[ $start ] . ' – ' . $days[ $end ];
			$hours  = gv_hours( $start );
			$rows[] = array(
				'label' => $label,
				'hours' => '' === $hours ? __( 'Closed', 'gastro-vorlage' ) : $hours,
				'today' => $today >= $start && $today <= $end,
			);
			$start = $d;
		}
	}
	return $rows;
}

/**
 * Adresse als Zeilen.
 *
 * @return string[]
 */
function gv_address_lines() {
	return array_values( array_filter( array( get_theme_mod( 'gv_street', '' ), get_theme_mod( 'gv_city', '' ) ) ) );
}

/**
 * Telefonnummer als tel:-Link.
 *
 * @param string $phone Nummer.
 * @return string
 */
function gv_tel_href( $phone ) {
	return 'tel:' . preg_replace( '/[^0-9+]/', '', $phone );
}

/**
 * Kleines Strich-Icon als SVG.
 *
 * @param string $name Icon-Name.
 * @return string
 */
function gv_icon( $name ) {
	$paths = array(
		'clock' => '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
		'pin'   => '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
		'phone' => '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
		'mail'  => '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
		'menu'  => '<path d="M4 7h16M4 12h16M4 17h16"/>',
		'close' => '<path d="M6 6l12 12M18 6 6 18"/>',
	);
	if ( ! isset( $paths[ $name ] ) ) {
		return '';
	}
	return '<svg class="gv-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $paths[ $name ] . '</svg>';
}

/**
 * Logo oder Name des Restaurants.
 */
function gv_brand() {
	echo '<a class="gv-brand" href="' . esc_url( home_url( '/' ) ) . '" rel="home">';
	if ( has_custom_logo() ) {
		echo wp_get_attachment_image( get_theme_mod( 'custom_logo' ), 'thumbnail', false, array( 'class' => 'gv-brand__logo', 'alt' => '' ) );
	} else {
		$name = get_bloginfo( 'name' );
		echo '<span class="gv-brand__mark" aria-hidden="true">' . esc_html( mb_substr( $name, 0, 1 ) ) . '</span>';
	}
	echo '<span class="gv-brand__name">' . esc_html( get_bloginfo( 'name' ) ) . '</span></a>';
}

/**
 * Karte mit Zwei-Klick-Lösung: OpenStreetMap wird erst nach Zustimmung geladen.
 * So werden ohne Klick keine Daten an Dritte übertragen (DSGVO).
 */
function gv_map() {
	$query = trim( get_theme_mod( 'gv_map_query', '' ) );
	if ( '' === $query ) {
		$query = implode( ', ', gv_address_lines() );
	}
	if ( '' === $query ) {
		echo '<div class="gv-map gv-map--empty"><p>' . esc_html__( 'Enter your address in the Customizer to show the map.', 'gastro-vorlage' ) . '</p></div>';
		return;
	}
	$coords = gv_map_coords( $query );
	$route  = 'https://www.openstreetmap.org/search?query=' . rawurlencode( $query );
	$gmaps = 'https://www.google.com/maps/dir/?api=1&destination=' . rawurlencode( $query );
	?>
	<div class="gv-map" data-gv-map<?php echo $coords ? ' data-lat="' . esc_attr( $coords[0] ) . '" data-lon="' . esc_attr( $coords[1] ) . '"' : ''; ?> data-title="<?php esc_attr_e( 'Map', 'gastro-vorlage' ); ?>">
		<div class="gv-map__consent">
			<?php if ( $coords ) : ?>
				<p><?php esc_html_e( 'When you load the map, data is transferred to OpenStreetMap.', 'gastro-vorlage' ); ?></p>
				<button type="button" class="gv-btn" data-gv-map-load><?php esc_html_e( 'Load map', 'gastro-vorlage' ); ?></button>
			<?php endif; ?>
			<p class="gv-map__links">
				<a href="<?php echo esc_url( $gmaps ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'Route in Google Maps', 'gastro-vorlage' ); ?></a>
				· <a href="<?php echo esc_url( $route ); ?>" target="_blank" rel="noopener">OpenStreetMap</a>
			</p>
		</div>
	</div>
	<?php
}

/**
 * Standardtext zu Allergenen (österreichische Allergeninformationsverordnung / EU-LMIV).
 *
 * @return string
 */
function gv_allergen_note() {
	$note = gv_mod( 'gv_allergen_note' );
	if ( '' !== $note ) {
		return $note;
	}
	return __( 'Allergens: A gluten, B crustaceans, C eggs, D fish, E peanuts, F soy, G milk/lactose, H nuts, L celery, M mustard, N sesame, O sulphites, P lupins, R molluscs. Please ask our staff for more information.', 'gastro-vorlage' );
}

/**
 * Inhalt eines Shortcode-Felds ausgeben, falls gesetzt.
 *
 * @param string $key theme_mod-Schlüssel.
 * @return bool True, wenn etwas ausgegeben wurde.
 */
function gv_shortcode_slot( $key ) {
	$sc = get_theme_mod( $key, '' );
	if ( '' === $sc ) {
		return false;
	}
	echo do_shortcode( $sc ); // phpcs:ignore WordPress.Security.EscapeOutput -- Ausgabe des Plugins.
	return true;
}

/**
 * Koordinaten zur Adresse: manuell aus dem Customizer oder einmalig über
 * OpenStreetMap Nominatim ermittelt und dauerhaft gespeichert.
 * Die Abfrage läuft vom Server aus, nicht im Browser der Gäste.
 *
 * @param string $query Adresse.
 * @return array|null [ lat, lon ] oder null.
 */
function gv_map_coords( $query ) {
	$manual = trim( get_theme_mod( 'gv_map_coords', '' ) );
	if ( preg_match( '/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/', $manual, $m ) ) {
		return array( (float) $m[1], (float) $m[2] );
	}
	$cache = get_option( 'gv_geocode', array() );
	$hash  = md5( $query );
	if ( isset( $cache[ $hash ] ) ) {
		return $cache[ $hash ] ? $cache[ $hash ] : null;
	}
	if ( get_transient( 'gv_geocode_wait' ) ) {
		return null;
	}
	set_transient( 'gv_geocode_wait', 1, MINUTE_IN_SECONDS );
	$res = wp_remote_get(
		add_query_arg( array( 'format' => 'json', 'limit' => 1, 'q' => $query ), 'https://nominatim.openstreetmap.org/search' ),
		array(
			'timeout' => 8,
			'headers' => array( 'User-Agent' => 'WordPress theme gastro-vorlage; ' . home_url( '/' ) ),
		)
	);
	$coords = null;
	if ( ! is_wp_error( $res ) && 200 === wp_remote_retrieve_response_code( $res ) ) {
		$data = json_decode( wp_remote_retrieve_body( $res ), true );
		if ( ! empty( $data[0]['lat'] ) ) {
			$coords = array( (float) $data[0]['lat'], (float) $data[0]['lon'] );
		}
	}
	if ( ! is_wp_error( $res ) ) {
		$cache[ $hash ] = $coords ? $coords : false;
		update_option( 'gv_geocode', $cache, false );
	}
	return $coords;
}
