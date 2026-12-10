<?php
/**
 * Speisekarte: Inhaltstyp "Gericht" und Taxonomie "Speisekategorie".
 *
 * Der Betreiber legt unter "Speisekarte" Gerichte an: Name, Beschreibung,
 * Preis, Allergene, Kennzeichen (vegetarisch, vegan, scharf), optional Foto
 * und Nummer. Die Reihenfolge steuert das Feld "Reihenfolge".
 *
 * @package gastro-vorlage
 */

defined( 'ABSPATH' ) || exit;

/**
 * Inhaltstyp und Taxonomie registrieren.
 */
function gv_register_menu_types() {
	register_post_type(
		'gv_dish',
		array(
			'labels'        => array(
				'name'          => __( 'Menu', 'gastro-vorlage' ),
				'singular_name' => __( 'Dish', 'gastro-vorlage' ),
				'add_new'       => __( 'Add dish', 'gastro-vorlage' ),
				'add_new_item'  => __( 'Add new dish', 'gastro-vorlage' ),
				'edit_item'     => __( 'Edit dish', 'gastro-vorlage' ),
				'all_items'     => __( 'All dishes', 'gastro-vorlage' ),
				'search_items'  => __( 'Search dishes', 'gastro-vorlage' ),
				'not_found'     => __( 'No dishes found.', 'gastro-vorlage' ),
			),
			'public'        => false,
			'show_ui'       => true,
			'show_in_rest'  => true,
			'menu_icon'     => 'dashicons-carrot',
			'menu_position' => 5,
			'supports'      => array( 'title', 'excerpt', 'thumbnail', 'page-attributes' ),
		)
	);

	register_taxonomy(
		'gv_dish_cat',
		'gv_dish',
		array(
			'labels'            => array(
				'name'          => __( 'Menu categories', 'gastro-vorlage' ),
				'singular_name' => __( 'Menu category', 'gastro-vorlage' ),
				'add_new_item'  => __( 'Add new category', 'gastro-vorlage' ),
				'edit_item'     => __( 'Edit category', 'gastro-vorlage' ),
				'menu_name'     => __( 'Categories', 'gastro-vorlage' ),
			),
			'public'            => false,
			'show_ui'           => true,
			'show_in_rest'      => true,
			'hierarchical'      => true,
			'show_admin_column' => true,
		)
	);

	$meta = array(
		'gv_price'     => 'string',
		'gv_number'    => 'string',
		'gv_allergens' => 'string',
		'gv_veg'       => 'boolean',
		'gv_vegan'     => 'boolean',
		'gv_spicy'     => 'boolean',
	);
	foreach ( $meta as $key => $type ) {
		register_post_meta(
			'gv_dish',
			$key,
			array(
				'type'          => $type,
				'single'        => true,
				'show_in_rest'  => true,
				'auth_callback' => function () {
					return current_user_can( 'edit_posts' );
				},
			)
		);
	}
	register_term_meta( 'gv_dish_cat', 'gv_order', array( 'type' => 'integer', 'single' => true, 'show_in_rest' => true ) );
}
add_action( 'init', 'gv_register_menu_types' );

/**
 * Beschriftung "Kurzbeschreibung" statt "Textauszug".
 *
 * @param string $text Text.
 * @return string
 */
function gv_title_placeholder( $text ) {
	return 'gv_dish' === get_post_type() ? __( 'Name of the dish', 'gastro-vorlage' ) : $text;
}
add_filter( 'enter_title_here', 'gv_title_placeholder' );

/**
 * Meta-Box für Preis, Allergene usw.
 */
function gv_dish_meta_box() {
	add_meta_box( 'gv_dish_details', __( 'Price & details', 'gastro-vorlage' ), 'gv_dish_meta_box_html', 'gv_dish', 'side', 'high' );
}
add_action( 'add_meta_boxes', 'gv_dish_meta_box' );

/**
 * @param WP_Post $post Gericht.
 */
function gv_dish_meta_box_html( $post ) {
	wp_nonce_field( 'gv_dish_save', 'gv_dish_nonce' );
	$price     = get_post_meta( $post->ID, 'gv_price', true );
	$number    = get_post_meta( $post->ID, 'gv_number', true );
	$allergens = get_post_meta( $post->ID, 'gv_allergens', true );
	?>
	<p>
		<label for="gv_price"><strong><?php esc_html_e( 'Price (e.g. 12.50)', 'gastro-vorlage' ); ?></strong></label><br>
		<input type="text" id="gv_price" name="gv_price" value="<?php echo esc_attr( $price ); ?>" inputmode="decimal" style="width:100%">
	</p>
	<p>
		<label for="gv_number"><?php esc_html_e( 'Menu number (optional)', 'gastro-vorlage' ); ?></label><br>
		<input type="text" id="gv_number" name="gv_number" value="<?php echo esc_attr( $number ); ?>" style="width:100%">
	</p>
	<p>
		<label for="gv_allergens"><?php esc_html_e( 'Allergen codes (e.g. A, C, G)', 'gastro-vorlage' ); ?></label><br>
		<input type="text" id="gv_allergens" name="gv_allergens" value="<?php echo esc_attr( $allergens ); ?>" style="width:100%">
	</p>
	<p>
		<label><input type="checkbox" name="gv_veg" value="1" <?php checked( get_post_meta( $post->ID, 'gv_veg', true ) ); ?>> <?php esc_html_e( 'Vegetarian', 'gastro-vorlage' ); ?></label><br>
		<label><input type="checkbox" name="gv_vegan" value="1" <?php checked( get_post_meta( $post->ID, 'gv_vegan', true ) ); ?>> <?php esc_html_e( 'Vegan', 'gastro-vorlage' ); ?></label><br>
		<label><input type="checkbox" name="gv_spicy" value="1" <?php checked( get_post_meta( $post->ID, 'gv_spicy', true ) ); ?>> <?php esc_html_e( 'Spicy', 'gastro-vorlage' ); ?></label>
	</p>
	<p class="description"><?php esc_html_e( 'Short description: field "Excerpt". Order: field "Order" under "Dish attributes" (small numbers first).', 'gastro-vorlage' ); ?></p>
	<?php
}

/**
 * Meta-Felder speichern.
 *
 * @param int $post_id Gericht-ID.
 */
function gv_dish_save( $post_id ) {
	if ( ! isset( $_POST['gv_dish_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['gv_dish_nonce'] ) ), 'gv_dish_save' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	foreach ( array( 'gv_price', 'gv_number', 'gv_allergens' ) as $key ) {
		$value = isset( $_POST[ $key ] ) ? sanitize_text_field( wp_unslash( $_POST[ $key ] ) ) : '';
		if ( 'gv_price' === $key ) {
			$value = str_replace( ',', '.', preg_replace( '/[^0-9,.]/', '', $value ) );
		}
		if ( 'gv_allergens' === $key ) {
			$value = strtoupper( $value );
		}
		update_post_meta( $post_id, $key, $value );
	}
	foreach ( array( 'gv_veg', 'gv_vegan', 'gv_spicy' ) as $key ) {
		update_post_meta( $post_id, $key, ! empty( $_POST[ $key ] ) );
	}
}
add_action( 'save_post_gv_dish', 'gv_dish_save' );

/**
 * Feld "Reihenfolge" für Kategorien.
 */
function gv_cat_order_field_add() {
	?>
	<div class="form-field">
		<label for="gv_order"><?php esc_html_e( 'Order', 'gastro-vorlage' ); ?></label>
		<input type="number" name="gv_order" id="gv_order" value="0">
		<p><?php esc_html_e( 'Small numbers are shown first.', 'gastro-vorlage' ); ?></p>
	</div>
	<?php
}
add_action( 'gv_dish_cat_add_form_fields', 'gv_cat_order_field_add' );

/**
 * @param WP_Term $term Kategorie.
 */
function gv_cat_order_field_edit( $term ) {
	?>
	<tr class="form-field">
		<th scope="row"><label for="gv_order"><?php esc_html_e( 'Order', 'gastro-vorlage' ); ?></label></th>
		<td>
			<input type="number" name="gv_order" id="gv_order" value="<?php echo esc_attr( (int) get_term_meta( $term->term_id, 'gv_order', true ) ); ?>">
			<p class="description"><?php esc_html_e( 'Small numbers are shown first.', 'gastro-vorlage' ); ?></p>
		</td>
	</tr>
	<?php
}
add_action( 'gv_dish_cat_edit_form_fields', 'gv_cat_order_field_edit' );

/**
 * @param int $term_id Kategorie-ID.
 */
function gv_cat_order_save( $term_id ) {
	if ( isset( $_POST['gv_order'] ) && current_user_can( 'manage_categories' ) ) { // phpcs:ignore WordPress.Security.NonceVerification -- WordPress prüft das Nonce des Formulars.
		update_term_meta( $term_id, 'gv_order', (int) $_POST['gv_order'] ); // phpcs:ignore WordPress.Security.NonceVerification
	}
}
add_action( 'created_gv_dish_cat', 'gv_cat_order_save' );
add_action( 'edited_gv_dish_cat', 'gv_cat_order_save' );

/**
 * Admin-Spalten: Preis.
 *
 * @param array $cols Spalten.
 * @return array
 */
function gv_dish_columns( $cols ) {
	$new = array();
	foreach ( $cols as $k => $v ) {
		$new[ $k ] = $v;
		if ( 'title' === $k ) {
			$new['gv_price'] = __( 'Price', 'gastro-vorlage' );
		}
	}
	return $new;
}
add_filter( 'manage_gv_dish_posts_columns', 'gv_dish_columns' );

/**
 * @param string $col     Spalte.
 * @param int    $post_id Gericht-ID.
 */
function gv_dish_column_value( $col, $post_id ) {
	if ( 'gv_price' === $col ) {
		echo esc_html( gv_format_price( get_post_meta( $post_id, 'gv_price', true ) ) );
	}
}
add_action( 'manage_gv_dish_posts_custom_column', 'gv_dish_column_value', 10, 2 );

/**
 * Speisekarte nach Kategorie gruppiert laden.
 *
 * @return array Liste aus [ 'term' => WP_Term, 'dishes' => WP_Post[] ].
 */
function gv_get_menu() {
	$terms = get_terms(
		array(
			'taxonomy'   => 'gv_dish_cat',
			'hide_empty' => true,
			'parent'     => 0,
		)
	);
	if ( is_wp_error( $terms ) ) {
		return array();
	}
	usort(
		$terms,
		function ( $a, $b ) {
			return (int) get_term_meta( $a->term_id, 'gv_order', true ) <=> (int) get_term_meta( $b->term_id, 'gv_order', true );
		}
	);

	$menu = array();
	foreach ( $terms as $term ) {
		$dishes = get_posts(
			array(
				'post_type'      => 'gv_dish',
				'posts_per_page' => 200,
				'orderby'        => array( 'menu_order' => 'ASC', 'title' => 'ASC' ),
				'tax_query'      => array( // phpcs:ignore WordPress.DB.SlowDBQuery
					array(
						'taxonomy' => 'gv_dish_cat',
						'terms'    => $term->term_id,
					),
				),
			)
		);
		if ( $dishes ) {
			$menu[] = array( 'term' => $term, 'dishes' => $dishes );
		}
	}
	return $menu;
}

/**
 * Preis im österreichisch/deutschen Format.
 *
 * @param string $price Preis wie gespeichert (12.5).
 * @return string
 */
function gv_format_price( $price ) {
	if ( '' === $price || null === $price ) {
		return '';
	}
	$symbol = get_theme_mod( 'gv_currency', '€' );
	$en = 0 === strpos( determine_locale(), 'en' );
	return $symbol . ' ' . number_format( (float) $price, 2, $en ? '.' : ',', $en ? ',' : '.' );
}
