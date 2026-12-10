<?php
/**
 * Standardvorlage für Seiten, Beiträge und Archive.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<section class="gv-section">
	<div class="gv-wrap gv-content">
		<?php if ( is_home() || is_archive() || is_search() ) : ?>
			<h1 class="gv-h2"><?php echo esc_html( is_search() ? sprintf( /* translators: %s: search term */ __( 'Search results for "%s"', 'gastro-vorlage' ), get_search_query() ) : ( is_archive() ? wp_strip_all_tags( get_the_archive_title() ) : __( 'News', 'gastro-vorlage' ) ) ); ?></h1>
		<?php endif; ?>
		<?php if ( have_posts() ) : ?>
			<?php
			while ( have_posts() ) :
				the_post();
				?>
				<article id="post-<?php the_ID(); ?>" <?php post_class( 'gv-entry' ); ?>>
					<?php if ( is_singular() ) : ?>
						<h1 class="gv-h2"><?php the_title(); ?></h1>
						<?php the_content(); ?>
					<?php else : ?>
						<h2 class="gv-h3"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
						<p class="gv-muted"><?php echo esc_html( get_the_date() ); ?></p>
						<?php the_excerpt(); ?>
					<?php endif; ?>
				</article>
			<?php endwhile; ?>
			<?php the_posts_pagination(); ?>
		<?php else : ?>
			<p><?php esc_html_e( 'Nothing found.', 'gastro-vorlage' ); ?></p>
		<?php endif; ?>
	</div>
</section>
<?php
get_footer();
