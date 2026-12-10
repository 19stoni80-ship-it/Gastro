<?php
/**
 * Startbereich mit Name, Slogan, Buttons und Foto.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_img    = (int) get_theme_mod( 'gv_hero_image', 0 );
$gv_kind   = gv_mod( 'gv_kind' );
$gv_tag    = gv_mod( 'gv_tagline', get_bloginfo( 'description' ) );
$gv_button = gv_mod( 'gv_hero_button' );
?>
<section class="gv-hero">
	<div class="gv-wrap gv-hero__inner">
		<div class="gv-hero__text">
			<?php if ( $gv_kind ) : ?>
				<p class="gv-eyebrow"><?php echo esc_html( $gv_kind ); ?></p>
			<?php endif; ?>
			<h1 class="gv-hero__title"><?php bloginfo( 'name' ); ?></h1>
			<?php if ( $gv_tag ) : ?>
				<p class="gv-hero__lead"><?php echo nl2br( esc_html( $gv_tag ) ); ?></p>
			<?php endif; ?>
			<div class="gv-actions">
				<?php if ( gv_show( 'reserve' ) ) : ?>
					<a class="gv-btn gv-btn--lg" href="#reservieren"><?php echo esc_html( $gv_button ? $gv_button : __( 'Book a table', 'gastro-vorlage' ) ); ?></a>
				<?php endif; ?>
				<?php if ( gv_show( 'menu' ) ) : ?>
					<a class="gv-btn gv-btn--lg gv-btn--ghost" href="#speisekarte"><?php esc_html_e( 'View menu', 'gastro-vorlage' ); ?></a>
				<?php endif; ?>
			</div>
		</div>
		<div class="gv-hero__media">
			<?php
			if ( $gv_img ) {
				echo wp_get_attachment_image( $gv_img, 'large', false, array( 'class' => 'gv-hero__img', 'fetchpriority' => 'high', 'loading' => 'eager' ) );
			} else {
				echo '<div class="gv-placeholder">' . esc_html__( 'Hero photo: choose one in the Customizer', 'gastro-vorlage' ) . '</div>';
			}
			?>
		</div>
	</div>
</section>
