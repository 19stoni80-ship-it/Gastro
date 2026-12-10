<?php
/**
 * Tischreservierung. Das Formular kommt aus einem Plugin (Shortcode im Customizer).
 * Ohne Plugin: Telefon und E-Mail als Alternative.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_text  = gv_mod( 'gv_reserve_text', '' );
$gv_phone = get_theme_mod( 'gv_phone', '' );
$gv_email = get_theme_mod( 'gv_email', '' );
?>
<section id="reservieren" class="gv-section">
	<div class="gv-wrap gv-split">
		<div class="gv-split__side">
			<h2 class="gv-h2"><?php esc_html_e( 'Book a table', 'gastro-vorlage' ); ?></h2>
			<p class="gv-muted"><?php echo nl2br( esc_html( $gv_text ? $gv_text : __( 'We look forward to your visit. Book your table here or give us a call.', 'gastro-vorlage' ) ) ); ?></p>
		</div>
		<div class="gv-split__main gv-card">
			<?php if ( ! gv_shortcode_slot( 'gv_reserve_shortcode' ) ) : ?>
				<div class="gv-contact-cta">
					<?php if ( $gv_phone ) : ?>
						<a class="gv-btn gv-btn--lg" href="<?php echo esc_url( gv_tel_href( $gv_phone ) ); ?>"><?php echo gv_icon( 'phone' ); // phpcs:ignore WordPress.Security.EscapeOutput ?> <?php echo esc_html( $gv_phone ); ?></a>
					<?php endif; ?>
					<?php if ( $gv_email ) : ?>
						<a class="gv-btn gv-btn--lg gv-btn--ghost" href="mailto:<?php echo esc_attr( antispambot( $gv_email ) ); ?>"><?php echo gv_icon( 'mail' ); // phpcs:ignore WordPress.Security.EscapeOutput ?> <?php esc_html_e( 'Send email', 'gastro-vorlage' ); ?></a>
					<?php endif; ?>
				</div>
			<?php endif; ?>
		</div>
	</div>
</section>
