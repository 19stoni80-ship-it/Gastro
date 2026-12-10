<?php
/**
 * "Über uns": Inhalt der Seite, die als Startseite festgelegt ist.
 * Wird nur gezeigt, wenn die Seite Text hat.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

if ( 'page' !== get_option( 'show_on_front' ) ) {
	return;
}
$gv_page = get_post( (int) get_option( 'page_on_front' ) );
if ( ! $gv_page || '' === trim( $gv_page->post_content ) ) {
	return;
}
?>
<section id="ueber-uns" class="gv-section">
	<div class="gv-wrap gv-content">
		<?php echo apply_filters( 'the_content', $gv_page->post_content ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	</div>
</section>
