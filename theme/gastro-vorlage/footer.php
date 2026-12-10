<?php
/**
 * Fußzeile.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_phone   = get_theme_mod( 'gv_phone', '' );
$gv_email   = get_theme_mod( 'gv_email', '' );
$gv_imprint = get_page_by_path( 'impressum' );
$gv_privacy = get_privacy_policy_url();
?>
</main>
<footer class="gv-footer">
	<div class="gv-wrap gv-footer__inner">
		<div class="gv-footer__col">
			<p class="gv-footer__name"><?php bloginfo( 'name' ); ?></p>
			<?php foreach ( gv_address_lines() as $gv_line ) : ?>
				<span><?php echo esc_html( $gv_line ); ?></span><br>
			<?php endforeach; ?>
		</div>
		<div class="gv-footer__col">
			<?php if ( $gv_phone ) : ?>
				<a href="<?php echo esc_url( gv_tel_href( $gv_phone ) ); ?>"><?php echo esc_html( $gv_phone ); ?></a><br>
			<?php endif; ?>
			<?php if ( $gv_email ) : ?>
				<a href="mailto:<?php echo esc_attr( antispambot( $gv_email ) ); ?>"><?php echo esc_html( antispambot( $gv_email ) ); ?></a>
			<?php endif; ?>
		</div>
		<nav class="gv-footer__col gv-footer__links" aria-label="<?php esc_attr_e( 'Footer links', 'gastro-vorlage' ); ?>">
			<?php
			if ( has_nav_menu( 'footer' ) ) {
				wp_nav_menu( array( 'theme_location' => 'footer', 'container' => false, 'depth' => 1 ) );
			} else {
				echo '<ul>';
				if ( $gv_imprint ) {
					printf( '<li><a href="%s">%s</a></li>', esc_url( get_permalink( $gv_imprint ) ), esc_html__( 'Imprint', 'gastro-vorlage' ) );
				}
				if ( $gv_privacy ) {
					printf( '<li><a href="%s">%s</a></li>', esc_url( $gv_privacy ), esc_html__( 'Privacy policy', 'gastro-vorlage' ) );
				}
				foreach ( array( 'gv_instagram' => 'Instagram', 'gv_facebook' => 'Facebook' ) as $gv_key => $gv_label ) {
					$gv_url = get_theme_mod( $gv_key, '' );
					if ( $gv_url ) {
						printf( '<li><a href="%s" rel="noopener">%s</a></li>', esc_url( $gv_url ), esc_html( $gv_label ) );
					}
				}
				echo '</ul>';
			}
			?>
		</nav>
	</div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
