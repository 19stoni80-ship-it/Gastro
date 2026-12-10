<?php
/**
 * Beispielinhalte per Knopfdruck: Design > Gastro-Vorlage.
 *
 * Legt für eine gewählte Variante Speisekarte, Startseite, Galerie- und
 * Impressum-Seite sowie Öffnungszeiten an. Alles, was hier angelegt wird,
 * ist markiert und lässt sich mit einem Klick wieder entfernen.
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Beispieldaten je Variante.
 *
 * @return array
 */
function gv_demo_data() {
	return array(
		'pizzeria' => array(
			'name'    => 'Pizzeria Bella Vista',
			'kind'    => 'Pizzeria · Holzofen',
			'tagline' => 'Neapolitanische Pizza aus dem Holzofen, hausgemachte Pasta und italienische Weine.',
			'menu'    => array(
				'Pizza'      => array( array( 'Margherita', 'Tomaten, Fior di Latte, Basilikum', 'A, G', '9.50', 'veg' ), array( 'Diavola', 'Tomaten, Mozzarella, scharfe Salami', 'A, G', '12.00', 'spicy' ), array( 'Quattro Formaggi', 'Vier Käsesorten', 'A, G', '13.50', 'veg' ) ),
				'Pasta'      => array( array( 'Spaghetti Carbonara', 'Guanciale, Ei, Pecorino', 'A, C, G', '12.50', '' ), array( 'Penne Arrabbiata', 'Tomaten, Knoblauch, Chili', 'A', '10.50', 'vegan spicy' ) ),
				'Vorspeisen' => array( array( 'Bruschetta', 'Tomaten, Basilikum, Olivenöl', 'A', '7.00', 'vegan' ), array( 'Vitello Tonnato', 'Kalbfleisch, Thunfischsauce', 'C, D', '12.00', '' ) ),
				'Desserts'   => array( array( 'Tiramisu', 'Hausgemacht', 'A, C, G', '6.50', 'veg' ), array( 'Panna Cotta', 'Mit Beerensauce', 'G', '5.50', 'veg' ) ),
			),
		),
		'taverne'  => array(
			'name'    => 'Taverne Olympia',
			'kind'    => 'Griechische Taverne',
			'tagline' => 'Griechische Küche vom Grill, frische Mezedes und Wein aus Hellas.',
			'menu'    => array(
				'Vom Grill' => array( array( 'Gyros-Teller', 'Mit Tzatziki, Pommes, Salat', 'G', '15.90', '' ), array( 'Souvlaki', 'Zwei Spieße vom Schwein', 'G', '16.50', '' ), array( 'Bifteki', 'Gefüllt mit Schafskäse', 'A, G', '16.90', '' ) ),
				'Mezedes'   => array( array( 'Tzatziki', 'Joghurt, Gurke, Knoblauch', 'G', '5.50', 'veg' ), array( 'Saganaki', 'Gebackener Schafskäse', 'A, G', '8.50', 'veg' ) ),
				'Salate'    => array( array( 'Choriatiki', 'Bauernsalat mit Feta', 'G', '10.50', 'veg' ) ),
				'Desserts'  => array( array( 'Baklava', 'Mit Walnüssen und Honig', 'A, H', '6.00', 'veg' ) ),
			),
		),
		'gasthaus' => array(
			'name'    => 'Gasthaus zur Linde',
			'kind'    => 'Österreichisches Gasthaus',
			'tagline' => 'Wiener Küche, regionale Zutaten und ein Gastgarten unter der Linde.',
			'menu'    => array(
				'Hauptspeisen' => array( array( 'Wiener Schnitzel vom Kalb', 'Mit Petersilkartoffeln', 'A, C, G', '22.50', '' ), array( 'Tafelspitz', 'Apfelkren, Schnittlauchsauce, Rösti', 'G, L', '21.00', '' ), array( 'Rindsgulasch', 'Mit Semmelknödel', 'A, C, G', '15.50', '' ) ),
				'Suppen'       => array( array( 'Frittatensuppe', 'Klare Rindsuppe', 'A, C, G, L', '5.00', '' ) ),
				'Vorspeisen'   => array( array( 'Gebackene Champignons', 'Mit Sauce Tartare', 'A, C, M', '9.50', 'veg' ) ),
				'Mehlspeisen'  => array( array( 'Kaiserschmarrn', 'Mit Zwetschkenröster', 'A, C, G', '11.00', 'veg' ), array( 'Apfelstrudel', 'Mit Vanillesauce', 'A, C, G', '6.50', 'veg' ) ),
			),
		),
		'asia'     => array(
			'name'    => 'Jade Garden',
			'kind'    => 'Asiatisches Restaurant',
			'tagline' => 'Kantonesische Klassiker, Dim Sum und Gerichte aus dem Wok.',
			'menu'    => array(
				'Dim Sum' => array( array( 'Har Gow', 'Garnelen-Teigtaschen, 4 Stück', 'A, B', '6.90', '' ), array( 'Siu Mai', 'Schwein und Garnele, 4 Stück', 'A, B, F', '6.50', '' ) ),
				'Wok'     => array( array( 'Gong Bao Huhn', 'Erdnüsse, Chili, Frühlingszwiebel', 'E, F', '14.50', 'spicy' ), array( 'Gebratene Nudeln', 'Mit Gemüse und Ei', 'A, C, F', '11.50', 'veg' ) ),
				'Ente'    => array( array( 'Knusprige Ente', 'Mit Pflaumensauce und Reis', 'A, F', '18.90', '' ) ),
				'Suppen'  => array( array( 'Wan-Tan-Suppe', 'Hausgemacht', 'A, C, F', '5.90', '' ) ),
			),
		),
	);
}

/**
 * Menüpunkt unter Design.
 */
function gv_demo_menu() {
	add_theme_page( __( 'Gastro template', 'gastro-vorlage' ), __( 'Gastro template', 'gastro-vorlage' ), 'edit_theme_options', 'gv-demo', 'gv_demo_page' );
}
add_action( 'admin_menu', 'gv_demo_menu' );

/**
 * Admin-Seite.
 */
function gv_demo_page() {
	$data  = gv_demo_data();
	$count = count( get_posts( array( 'post_type' => array( 'gv_dish', 'page' ), 'post_status' => 'any', 'meta_key' => 'gv_demo', 'fields' => 'ids', 'posts_per_page' => -1 ) ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Gastro template', 'gastro-vorlage' ); ?></h1>
		<?php if ( isset( $_GET['gv_done'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification ?>
			<div class="notice notice-success"><p><?php esc_html_e( 'Done.', 'gastro-vorlage' ); ?></p></div>
		<?php endif; ?>
		<h2><?php esc_html_e( 'Create sample content', 'gastro-vorlage' ); ?></h2>
		<p><?php esc_html_e( 'Creates a sample menu, a homepage, a gallery page, an imprint page with placeholders, and opening hours. Good for trying the theme or as a starting point for a new customer.', 'gastro-vorlage' ); ?></p>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="gv_demo_create">
			<?php wp_nonce_field( 'gv_demo_create' ); ?>
			<p>
				<label for="gv_variant"><?php esc_html_e( 'Variant', 'gastro-vorlage' ); ?></label>
				<select name="gv_variant" id="gv_variant">
					<?php foreach ( $data as $key => $d ) : ?>
						<option value="<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $d['name'] . ' (' . $d['kind'] . ')' ); ?></option>
					<?php endforeach; ?>
				</select>
			</p>
			<p><label><input type="checkbox" name="gv_set_name" value="1" checked> <?php esc_html_e( 'Also change the site title to the sample name', 'gastro-vorlage' ); ?></label></p>
			<?php submit_button( __( 'Create sample content', 'gastro-vorlage' ), 'primary', 'submit', false ); ?>
		</form>
		<?php if ( $count ) : ?>
			<h2><?php esc_html_e( 'Remove sample content', 'gastro-vorlage' ); ?></h2>
			<p><?php echo esc_html( sprintf( /* translators: %d: number of items */ __( '%d sample items exist. Removing deletes only them, not your own content.', 'gastro-vorlage' ), $count ) ); ?></p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="gv_demo_delete">
				<?php wp_nonce_field( 'gv_demo_delete' ); ?>
				<?php submit_button( __( 'Remove sample content', 'gastro-vorlage' ), 'delete', 'submit', false ); ?>
			</form>
		<?php endif; ?>
	</div>
	<?php
}

/**
 * Beispielinhalte anlegen.
 *
 * @param string $variant  Variante.
 * @param bool   $set_name Seitentitel setzen.
 */
function gv_demo_create( $variant, $set_name = true ) {
	$all = gv_demo_data();
	if ( ! isset( $all[ $variant ] ) ) {
		return;
	}
	$d = $all[ $variant ];

	gv_demo_delete();

	if ( $set_name ) {
		update_option( 'blogname', $d['name'] );
	}
	set_theme_mod( 'gv_preset', $variant );
	set_theme_mod( 'gv_kind', $d['kind'] );
	set_theme_mod( 'gv_tagline', $d['tagline'] );
	$hours = array( '', '11:30-14:30, 17:30-22:00', '11:30-14:30, 17:30-22:00', '11:30-14:30, 17:30-22:00', '11:30-14:30, 17:30-22:30', '11:30-22:30', '12:00-21:00' );
	foreach ( $hours as $i => $h ) {
		set_theme_mod( 'gv_hours_' . $i, $h );
	}
	if ( '' === get_theme_mod( 'gv_street', '' ) ) {
		set_theme_mod( 'gv_street', 'Musterstraße 1' );
		set_theme_mod( 'gv_city', '1010 Wien' );
		set_theme_mod( 'gv_phone', '+43 1 000 00 00' );
	}

	$order = 0;
	foreach ( $d['menu'] as $cat => $dishes ) {
		$term = term_exists( $cat, 'gv_dish_cat' );
		if ( ! $term ) {
			$term = wp_insert_term( $cat, 'gv_dish_cat' );
		}
		if ( is_wp_error( $term ) ) {
			continue;
		}
		$term_id = (int) $term['term_id'];
		update_term_meta( $term_id, 'gv_order', $order++ );
		update_term_meta( $term_id, 'gv_demo', 1 );

		foreach ( $dishes as $i => $dish ) {
			list( $name, $desc, $allergens, $price, $flags ) = $dish;
			$id = wp_insert_post(
				array(
					'post_type'    => 'gv_dish',
					'post_status'  => 'publish',
					'post_title'   => $name,
					'post_excerpt' => $desc,
					'menu_order'   => $i,
				)
			);
			if ( ! $id || is_wp_error( $id ) ) {
				continue;
			}
			wp_set_object_terms( $id, $term_id, 'gv_dish_cat' );
			update_post_meta( $id, 'gv_price', $price );
			update_post_meta( $id, 'gv_number', (string) ( $order * 10 + $i ) );
			update_post_meta( $id, 'gv_allergens', $allergens );
			update_post_meta( $id, 'gv_veg', false !== strpos( $flags, 'veg' ) );
			update_post_meta( $id, 'gv_vegan', false !== strpos( $flags, 'vegan' ) );
			update_post_meta( $id, 'gv_spicy', false !== strpos( $flags, 'spicy' ) );
			update_post_meta( $id, 'gv_demo', 1 );
		}
	}

	$pages = array(
		'start'     => array(
			'title'   => 'Startseite',
			'content' => "<!-- wp:heading -->\n<h2 class=\"wp-block-heading\">Willkommen</h2>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph -->\n<p>[Hier steht ein kurzer Text über das Restaurant: Geschichte, Küche, was es besonders macht. Diesen Text bearbeiten Sie unter Seiten &gt; Startseite.]</p>\n<!-- /wp:paragraph -->",
		),
		'galerie'   => array(
			'title'   => 'Galerie',
			'content' => "<!-- wp:paragraph -->\n<p>[Fügen Sie hier im Editor einen Galerie-Block mit Ihren Fotos ein und löschen Sie diesen Text.]</p>\n<!-- /wp:paragraph -->",
		),
		'impressum' => array(
			'title'   => 'Impressum',
			'content' => "<!-- wp:paragraph -->\n<p><strong>Offenlegung gemäß § 5 ECG und § 25 MedienG</strong></p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>[Firmenname / Name des Inhabers]<br>[Straße Nr.], [PLZ Ort], Österreich<br>Telefon: [Telefonnummer]<br>E-Mail: [E-Mail]</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>Unternehmensgegenstand: Gastronomie<br>UID-Nummer: [ATU…]<br>Firmenbuchnummer: [falls vorhanden]<br>Firmenbuchgericht: [falls vorhanden]<br>Gewerbebehörde: [Bezirkshauptmannschaft / Magistrat]<br>Kammer: Wirtschaftskammer [Bundesland], Fachgruppe Gastronomie<br>Berufsrecht: Gewerbeordnung, abrufbar unter www.ris.bka.gv.at</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>[Bitte vor Veröffentlichung alle Angaben prüfen und vervollständigen.]</p>\n<!-- /wp:paragraph -->",
		),
	);
	foreach ( $pages as $slug => $p ) {
		if ( get_page_by_path( $slug ) ) {
			continue;
		}
		$id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_name'    => $slug,
				'post_title'   => $p['title'],
				'post_content' => $p['content'],
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			update_post_meta( $id, 'gv_demo', 1 );
			if ( 'start' === $slug ) {
				update_option( 'show_on_front', 'page' );
				update_option( 'page_on_front', $id );
			}
		}
	}
}

/**
 * Alle markierten Beispielinhalte entfernen.
 */
function gv_demo_delete() {
	$ids = get_posts( array( 'post_type' => array( 'gv_dish', 'page' ), 'post_status' => 'any', 'meta_key' => 'gv_demo', 'fields' => 'ids', 'posts_per_page' => -1 ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	foreach ( $ids as $id ) {
		if ( (int) get_option( 'page_on_front' ) === (int) $id ) {
			update_option( 'show_on_front', 'posts' );
			update_option( 'page_on_front', 0 );
		}
		wp_delete_post( $id, true );
	}
	$terms = get_terms( array( 'taxonomy' => 'gv_dish_cat', 'hide_empty' => false, 'meta_key' => 'gv_demo', 'fields' => 'ids' ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	if ( ! is_wp_error( $terms ) ) {
		foreach ( $terms as $term_id ) {
			wp_delete_term( $term_id, 'gv_dish_cat' );
		}
	}
}

/**
 * Formular-Handler.
 */
function gv_demo_handle_create() {
	check_admin_referer( 'gv_demo_create' );
	if ( ! current_user_can( 'edit_theme_options' ) ) {
		wp_die( esc_html__( 'Not allowed.', 'gastro-vorlage' ) );
	}
	$variant = isset( $_POST['gv_variant'] ) ? sanitize_key( wp_unslash( $_POST['gv_variant'] ) ) : 'pizzeria';
	gv_demo_create( $variant, ! empty( $_POST['gv_set_name'] ) );
	wp_safe_redirect( admin_url( 'themes.php?page=gv-demo&gv_done=1' ) );
	exit;
}
add_action( 'admin_post_gv_demo_create', 'gv_demo_handle_create' );

/**
 * Formular-Handler.
 */
function gv_demo_handle_delete() {
	check_admin_referer( 'gv_demo_delete' );
	if ( ! current_user_can( 'edit_theme_options' ) ) {
		wp_die( esc_html__( 'Not allowed.', 'gastro-vorlage' ) );
	}
	gv_demo_delete();
	wp_safe_redirect( admin_url( 'themes.php?page=gv-demo&gv_done=1' ) );
	exit;
}
add_action( 'admin_post_gv_demo_delete', 'gv_demo_handle_delete' );

/**
 * Nach dem Aktivieren auf die Seite mit den Beispielinhalten hinweisen.
 */
function gv_activation_notice() {
	global $pagenow;
	if ( 'themes.php' === $pagenow && isset( $_GET['activated'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		printf(
			'<div class="notice notice-info is-dismissible"><p>%s <a href="%s">%s</a></p></div>',
			esc_html__( 'Gastro template is active.', 'gastro-vorlage' ),
			esc_url( admin_url( 'themes.php?page=gv-demo' ) ),
			esc_html__( 'Create sample content now', 'gastro-vorlage' )
		);
	}
}
add_action( 'admin_notices', 'gv_activation_notice' );
