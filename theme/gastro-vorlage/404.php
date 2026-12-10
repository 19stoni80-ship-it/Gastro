<?php
/**
 * Seite nicht gefunden.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<section class="gv-section">
	<div class="gv-wrap gv-content">
		<h1 class="gv-h2"><?php esc_html_e( 'Page not found', 'gastro-vorlage' ); ?></h1>
		<p><a class="gv-btn" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Back to the homepage', 'gastro-vorlage' ); ?></a></p>
	</div>
</section>
<?php
get_footer();
