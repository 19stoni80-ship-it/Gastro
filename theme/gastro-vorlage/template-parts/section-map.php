<?php
/**
 * Anfahrt: Adresse, Öffnungszeiten und Karte.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_phone = get_theme_mod( 'gv_phone', '' );
$gv_email = get_theme_mod( 'gv_email', '' );
$gv_note  = gv_mod( 'gv_hours_note', '' );
?>
<section id="anfahrt" class="gv-section">
	<div class="gv-wrap gv-split">
		<div class="gv-split__side">
			<h2 class="gv-h2"><?php esc_html_e( 'Directions', 'gastro-vorlage' ); ?></h2>
			<address class="gv-address">
				<?php foreach ( gv_address_lines() as $gv_line ) : ?>
					<?php echo esc_html( $gv_line ); ?><br>
				<?php endforeach; ?>
				<?php if ( $gv_phone ) : ?>
					<a href="<?php echo esc_url( gv_tel_href( $gv_phone ) ); ?>"><?php echo esc_html( $gv_phone ); ?></a><br>
				<?php endif; ?>
				<?php if ( $gv_email ) : ?>
					<a href="mailto:<?php echo esc_attr( antispambot( $gv_email ) ); ?>"><?php echo esc_html( antispambot( $gv_email ) ); ?></a>
				<?php endif; ?>
			</address>
			<?php if ( gv_has_hours() ) : ?>
				<h3 class="gv-h3"><?php esc_html_e( 'Opening hours', 'gastro-vorlage' ); ?></h3>
				<dl class="gv-hours">
					<?php foreach ( gv_hours_grouped() as $gv_row ) : ?>
						<div class="gv-hours__row<?php echo $gv_row['today'] ? ' is-today' : ''; ?>">
							<dt><?php echo esc_html( $gv_row['label'] ); ?></dt>
							<dd><?php echo esc_html( $gv_row['hours'] ); ?></dd>
						</div>
					<?php endforeach; ?>
				</dl>
				<?php if ( $gv_note ) : ?>
					<p class="gv-muted"><?php echo nl2br( esc_html( $gv_note ) ); ?></p>
				<?php endif; ?>
			<?php endif; ?>
		</div>
		<div class="gv-split__main">
			<?php gv_map(); ?>
		</div>
	</div>
</section>
