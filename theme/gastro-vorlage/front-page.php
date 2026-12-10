<?php
/**
 * Startseite: alle Bereiche untereinander.
 * Jeder Bereich lässt sich im Customizer unter "Bereiche ein-/ausblenden" abschalten.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

get_header();

get_template_part( 'template-parts/section', 'hero' );

foreach ( array( 'info', 'about', 'menu', 'gallery', 'reserve', 'order', 'map' ) as $gv_section ) {
	if ( gv_show( $gv_section ) ) {
		get_template_part( 'template-parts/section', $gv_section );
	}
}

get_footer();
