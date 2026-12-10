<?php
/**
 * Online-Bestellung: Shortcode eines Bestell-Plugins oder Link zu einem externen Dienst.
 * Wird nur gezeigt, wenn eins von beiden eingetragen ist.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_sc  = get_theme_mod( 'gv_order_shortcode', '' );
$gv_url = get_theme_mod( 'gv_order_url', '' );
if ( '' === $gv_sc && '' === $gv_url ) {
	return;
}
$gv_text = gv_mod( 'gv_order_text', '' );
?>
<section id="bestellen" class="gv-section gv-band">
	<div class="gv-wrap">
		<h2 class="gv-h2"><?php esc_html_e( 'Order online', 'gastro-vorlage' ); ?></h2>
		<?php if ( $gv_text ) : ?>
			<p class="gv-muted"><?php echo nl2br( esc_html( $gv_text ) ); ?></p>
		<?php endif; ?>
		<?php if ( ! gv_shortcode_slot( 'gv_order_shortcode' ) ) : ?>
			<a class="gv-btn gv-btn--lg" href="<?php echo esc_url( $gv_url ); ?>" rel="noopener"><?php esc_html_e( 'Order now', 'gastro-vorlage' ); ?></a>
		<?php endif; ?>
	</div>
</section>
