<?php
/**
 * Speisekarte mit Kategorie-Reitern.
 * Ohne JavaScript werden alle Kategorien untereinander gezeigt.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

$gv_menu    = gv_get_menu();
$gv_numbers = (bool) get_theme_mod( 'gv_show_numbers', false );
?>
<section id="speisekarte" class="gv-section">
	<div class="gv-wrap">
		<h2 class="gv-h2"><?php esc_html_e( 'Menu', 'gastro-vorlage' ); ?></h2>
		<?php if ( ! $gv_menu ) : ?>
			<p class="gv-muted"><?php esc_html_e( 'No dishes yet. Add them in the dashboard under "Menu".', 'gastro-vorlage' ); ?></p>
		<?php else : ?>
			<div class="gv-tabs" role="tablist" aria-label="<?php esc_attr_e( 'Menu categories', 'gastro-vorlage' ); ?>" hidden>
				<?php foreach ( $gv_menu as $gv_i => $gv_cat ) : ?>
					<button type="button" role="tab" class="gv-tab" id="gv-tab-<?php echo (int) $gv_cat['term']->term_id; ?>" aria-controls="gv-cat-<?php echo (int) $gv_cat['term']->term_id; ?>" aria-selected="<?php echo 0 === $gv_i ? 'true' : 'false'; ?>" tabindex="<?php echo 0 === $gv_i ? '0' : '-1'; ?>"><?php echo esc_html( $gv_cat['term']->name ); ?></button>
				<?php endforeach; ?>
			</div>
			<?php foreach ( $gv_menu as $gv_cat ) : ?>
				<div class="gv-menu-cat" id="gv-cat-<?php echo (int) $gv_cat['term']->term_id; ?>" role="tabpanel" aria-labelledby="gv-tab-<?php echo (int) $gv_cat['term']->term_id; ?>">
					<h3 class="gv-menu-cat__title"><?php echo esc_html( $gv_cat['term']->name ); ?></h3>
					<?php if ( $gv_cat['term']->description ) : ?>
						<p class="gv-muted"><?php echo esc_html( $gv_cat['term']->description ); ?></p>
					<?php endif; ?>
					<ul class="gv-dishes">
						<?php
						foreach ( $gv_cat['dishes'] as $gv_dish ) :
							$gv_id     = $gv_dish->ID;
							$gv_price  = get_post_meta( $gv_id, 'gv_price', true );
							$gv_num    = get_post_meta( $gv_id, 'gv_number', true );
							$gv_all    = get_post_meta( $gv_id, 'gv_allergens', true );
							$gv_badges = array();
							if ( get_post_meta( $gv_id, 'gv_vegan', true ) ) {
								$gv_badges[] = __( 'vegan', 'gastro-vorlage' );
							} elseif ( get_post_meta( $gv_id, 'gv_veg', true ) ) {
								$gv_badges[] = __( 'vegetarian', 'gastro-vorlage' );
							}
							if ( get_post_meta( $gv_id, 'gv_spicy', true ) ) {
								$gv_badges[] = __( 'spicy', 'gastro-vorlage' );
							}
							?>
							<li class="gv-dish">
								<?php if ( has_post_thumbnail( $gv_dish ) ) : ?>
									<?php echo get_the_post_thumbnail( $gv_dish, 'gv-dish', array( 'class' => 'gv-dish__img', 'loading' => 'lazy' ) ); ?>
								<?php endif; ?>
								<div class="gv-dish__body">
									<p class="gv-dish__name">
										<?php if ( $gv_numbers && $gv_num ) : ?>
											<span class="gv-dish__num"><?php echo esc_html( $gv_num ); ?></span>
										<?php endif; ?>
										<?php echo esc_html( get_the_title( $gv_dish ) ); ?>
										<?php foreach ( $gv_badges as $gv_badge ) : ?>
											<span class="gv-badge"><?php echo esc_html( $gv_badge ); ?></span>
										<?php endforeach; ?>
									</p>
									<?php if ( $gv_dish->post_excerpt ) : ?>
										<p class="gv-dish__desc"><?php echo esc_html( $gv_dish->post_excerpt ); ?></p>
									<?php endif; ?>
									<?php if ( $gv_all ) : ?>
										<p class="gv-dish__allergens"><?php echo esc_html( sprintf( /* translators: %s: allergen codes */ __( 'Allergens: %s', 'gastro-vorlage' ), $gv_all ) ); ?></p>
									<?php endif; ?>
								</div>
								<?php if ( '' !== $gv_price ) : ?>
									<p class="gv-dish__price"><?php echo esc_html( gv_format_price( $gv_price ) ); ?></p>
								<?php endif; ?>
							</li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endforeach; ?>
			<p class="gv-allergen-note"><?php echo esc_html( gv_allergen_note() ); ?></p>
		<?php endif; ?>
	</div>
</section>
