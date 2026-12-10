<?php
/**
 * Galerie: Inhalt der Seite "Galerie" (Adresse /galerie).
 * Der Betreiber fügt dort im Editor einen Galerie-Block mit Fotos ein.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_page = get_page_by_path( 'galerie' );
if ( $gv_page && function_exists( 'pll_get_post' ) ) {
	$gv_tr   = pll_get_post( $gv_page->ID );
	$gv_page = $gv_tr ? get_post( $gv_tr ) : $gv_page;
}
if ( ! $gv_page || '' === trim( $gv_page->post_content ) ) {
	if ( current_user_can( 'edit_pages' ) ) {
		echo '<section id="galerie" class="gv-section gv-band"><div class="gv-wrap"><p class="gv-muted">' . esc_html__( 'Gallery: create a page with the address "galerie" and add a gallery block. Only you can see this note.', 'gastro-vorlage' ) . '</p></div></section>';
	}
	return;
}
?>
<section id="galerie" class="gv-section gv-band">
	<div class="gv-wrap">
		<h2 class="gv-h2"><?php echo esc_html( get_the_title( $gv_page ) ); ?></h2>
		<div class="gv-content gv-gallery">
			<?php echo apply_filters( 'the_content', $gv_page->post_content ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		</div>
	</div>
</section>
