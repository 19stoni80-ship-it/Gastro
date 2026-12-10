<?php
/**
 * Infoleiste: heute geöffnet, Adresse, Telefon.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_today = gv_hours( gv_today() );
$gv_addr  = gv_address_lines();
$gv_phone = get_theme_mod( 'gv_phone', '' );
?>
<section class="gv-band gv-info" aria-label="<?php esc_attr_e( 'Quick info', 'gastro-vorlage' ); ?>">
	<div class="gv-wrap gv-info__grid">
		<?php if ( gv_has_hours() ) : ?>
			<div class="gv-info__item">
				<?php echo gv_icon( 'clock' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div><span class="gv-info__label"><?php esc_html_e( 'Today', 'gastro-vorlage' ); ?></span>
				<strong><?php echo esc_html( '' === $gv_today ? __( 'Closed', 'gastro-vorlage' ) : $gv_today ); ?></strong></div>
			</div>
		<?php endif; ?>
		<?php if ( $gv_addr ) : ?>
			<div class="gv-info__item">
				<?php echo gv_icon( 'pin' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div><span class="gv-info__label"><?php esc_html_e( 'Address', 'gastro-vorlage' ); ?></span>
				<a href="#anfahrt"><strong><?php echo esc_html( implode( ', ', $gv_addr ) ); ?></strong></a></div>
			</div>
		<?php endif; ?>
		<?php if ( $gv_phone ) : ?>
			<div class="gv-info__item">
				<?php echo gv_icon( 'phone' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div><span class="gv-info__label"><?php esc_html_e( 'Phone', 'gastro-vorlage' ); ?></span>
				<a href="<?php echo esc_url( gv_tel_href( $gv_phone ) ); ?>"><strong><?php echo esc_html( $gv_phone ); ?></strong></a></div>
			</div>
		<?php endif; ?>
	</div>
</section>
