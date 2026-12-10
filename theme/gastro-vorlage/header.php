<?php
/**
 * Kopfzeile.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="gv-skip" href="#inhalt"><?php esc_html_e( 'Skip to content', 'gastro-vorlage' ); ?></a>
<header class="gv-header">
	<div class="gv-wrap gv-header__inner">
		<?php gv_brand(); ?>
		<button type="button" class="gv-nav-toggle" aria-expanded="false" aria-controls="gv-nav">
			<?php echo gv_icon( 'menu' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<span class="screen-reader-text"><?php esc_html_e( 'Menu', 'gastro-vorlage' ); ?></span>
		</button>
		<nav id="gv-nav" class="gv-nav" aria-label="<?php esc_attr_e( 'Main navigation', 'gastro-vorlage' ); ?>">
			<?php
			wp_nav_menu(
				array(
					'theme_location' => 'primary',
					'container'      => false,
					'menu_class'     => 'gv-nav__list',
					'fallback_cb'    => 'gv_fallback_menu',
					'depth'          => 1,
				)
			);
			gv_language_switcher();
			?>
		</nav>
		<?php if ( gv_show( 'reserve' ) ) : ?>
			<a class="gv-btn gv-header__cta" href="<?php echo esc_url( ( is_front_page() ? '' : home_url( '/' ) ) . '#reservieren' ); ?>"><?php esc_html_e( 'Book a table', 'gastro-vorlage' ); ?></a>
		<?php endif; ?>
	</div>
</header>
<main id="inhalt">
