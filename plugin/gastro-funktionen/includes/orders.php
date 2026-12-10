<?php
/**
 * Online-Bestellung zum Abholen oder Liefern.
 *
 * Die Gerichte kommen aus der Speisekarte des Themes (Inhaltstyp gv_dish).
 * Preise werden immer auf dem Server neu berechnet. Bezahlt wird bei Abholung
 * oder Lieferung (bar oder Karte).
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

/**
 * Status-Bezeichnungen.
 *
 * @return array
 */
function gf_ord_statuses() {
	return array(
		'new'       => __( 'New', 'gastro-funktionen' ),
		'accepted'  => __( 'Accepted', 'gastro-funktionen' ),
		'done'      => __( 'Completed', 'gastro-funktionen' ),
		'cancelled' => __( 'Cancelled', 'gastro-funktionen' ),
	);
}

/**
 * Inhaltstyp registrieren.
 */
function gf_ord_register() {
	register_post_type(
		'gf_order',
		array(
			'labels'        => array(
				'name'          => __( 'Orders', 'gastro-funktionen' ),
				'singular_name' => __( 'Order', 'gastro-funktionen' ),
				'edit_item'     => __( 'Order', 'gastro-funktionen' ),
				'not_found'     => __( 'No orders yet.', 'gastro-funktionen' ),
				'search_items'  => __( 'Search orders', 'gastro-funktionen' ),
			),
			'public'        => false,
			'show_ui'       => true,
			'menu_icon'     => 'dashicons-cart',
			'menu_position' => 7,
			'supports'      => array( 'title' ),
			'capabilities'  => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'  => true,
		)
	);
}
add_action( 'init', 'gf_ord_register' );

/**
 * Mögliche Abhol-/Lieferzeiten für heute.
 *
 * @return string[] HH:MM.
 */
function gf_ord_slots() {
	$now     = gf_now();
	$today   = $now->format( 'Y-m-d' );
	$nowmin  = (int) $now->format( 'G' ) * 60 + (int) $now->format( 'i' );
	$earlies = $nowmin + (int) gf_opt( 'ord_lead_minutes' );
	$slots   = array();
	foreach ( gf_open_ranges( $today ) as $range ) {
		list( $from, $to ) = $range;
		$start = max( $from + (int) gf_opt( 'ord_lead_minutes' ), $earlies );
		$start = (int) ( ceil( $start / 15 ) * 15 );
		for ( $m = $start; $m <= $to - 15 && $m < 24 * 60; $m += 15 ) {
			$slots[] = gf_hm( $m );
		}
	}
	return $slots;
}

/**
 * Bestellbare Gerichte, gruppiert nach Kategorie.
 *
 * @return array
 */
function gf_ord_menu() {
	if ( function_exists( 'gv_get_menu' ) ) {
		return gv_get_menu();
	}
	if ( ! post_type_exists( 'gv_dish' ) ) {
		return array();
	}
	$dishes = get_posts( array( 'post_type' => 'gv_dish', 'posts_per_page' => 300, 'orderby' => 'menu_order', 'order' => 'ASC' ) );
	return $dishes ? array( array( 'term' => (object) array( 'term_id' => 0, 'name' => __( 'Menu', 'gastro-funktionen' ) ), 'dishes' => $dishes ) ) : array();
}

/**
 * Shortcode [gastro_bestellung].
 *
 * @return string
 */
function gf_ord_shortcode() {
	if ( ! gf_opt( 'ord_enabled' ) ) {
		return '';
	}
	wp_enqueue_style( 'gastro-funktionen' );
	wp_enqueue_script( 'gastro-funktionen' );

	$state = isset( $_GET['gf_ord'] ) ? sanitize_key( wp_unslash( $_GET['gf_ord'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
	if ( 'ok' === $state ) {
		return gf_notice( 'success', esc_html__( 'Thank you for your order! You will receive a confirmation by email.', 'gastro-funktionen' ) );
	}

	$menu = gf_ord_menu();
	if ( ! $menu ) {
		return '<p>' . esc_html__( 'The menu is not available yet.', 'gastro-funktionen' ) . '</p>';
	}
	$slots = gf_ord_slots();
	if ( ! $slots ) {
		return gf_notice( 'info', esc_html__( 'We are not taking online orders right now. You can order during our opening hours.', 'gastro-funktionen' ) );
	}

	$errors   = $GLOBALS['gf_ord_errors'] ?? array();
	$old      = $GLOBALS['gf_ord_old'] ?? array();
	$v        = function ( $k, $d = '' ) use ( $old ) {
		return isset( $old[ $k ] ) ? $old[ $k ] : $d;
	};
	$qty      = (array) $v( 'qty', array() );
	$pickup   = (bool) gf_opt( 'ord_pickup' );
	$delivery = (bool) gf_opt( 'ord_delivery' );
	$mode     = $v( 'mode', $pickup ? 'pickup' : 'delivery' );
	$note     = (string) gf_opt( 'ord_note' );

	ob_start();
	if ( $errors ) {
		echo gf_notice( 'error', '<p>' . esc_html__( 'Please check your order:', 'gastro-funktionen' ) . '</p><ul><li>' . implode( '</li><li>', array_map( 'esc_html', $errors ) ) . '</li></ul>' ); // phpcs:ignore WordPress.Security.EscapeOutput
	}
	?>
	<form class="gf-form gf-ord" method="post" action="#bestellen" data-gf-ord
		data-fee="<?php echo esc_attr( gf_amount( gf_opt( 'ord_delivery_fee' ) ) ); ?>"
		data-free="<?php echo esc_attr( gf_amount( gf_opt( 'ord_free_from' ) ) ); ?>"
		data-min="<?php echo esc_attr( gf_amount( gf_opt( 'ord_min_value' ) ) ); ?>"
		data-currency="<?php echo esc_attr( get_theme_mod( 'gv_currency', '€' ) ); ?>"
		data-decimal="<?php echo esc_attr( 0 === strpos( determine_locale(), 'en' ) ? '.' : ',' ); ?>"
		data-min-msg="<?php esc_attr_e( 'Minimum order value for delivery: %s', 'gastro-funktionen' ); ?>">
		<?php wp_nonce_field( 'gf_ord', 'gf_ord_nonce' ); ?>
		<input type="hidden" name="gf_action" value="order">
		<div class="gf-hp" aria-hidden="true"><label>Website <input type="text" name="gf_website" tabindex="-1" autocomplete="off"></label></div>
		<?php if ( $note ) : ?>
			<p class="gf-small"><?php echo nl2br( esc_html( $note ) ); ?></p>
		<?php endif; ?>

		<div class="gf-ord__layout">
			<div class="gf-ord__menu">
				<?php foreach ( $menu as $cat ) : ?>
					<fieldset class="gf-ord__cat">
						<legend><?php echo esc_html( $cat['term']->name ); ?></legend>
						<?php
						foreach ( $cat['dishes'] as $dish ) :
							$price = gf_amount( get_post_meta( $dish->ID, 'gv_price', true ) );
							if ( $price <= 0 ) {
								continue;
							}
							$fid = 'gf-q-' . $dish->ID;
							?>
							<div class="gf-item" data-price="<?php echo esc_attr( $price ); ?>">
								<label class="gf-item__name" for="<?php echo esc_attr( $fid ); ?>">
									<?php echo esc_html( get_the_title( $dish ) ); ?>
									<?php if ( $dish->post_excerpt ) : ?>
										<span class="gf-item__desc"><?php echo esc_html( $dish->post_excerpt ); ?></span>
									<?php endif; ?>
								</label>
								<span class="gf-item__price"><?php echo esc_html( gf_money( $price ) ); ?></span>
								<input class="gf-item__qty" type="number" id="<?php echo esc_attr( $fid ); ?>" name="gf_qty[<?php echo (int) $dish->ID; ?>]" min="0" max="50" step="1" inputmode="numeric" value="<?php echo (int) ( $qty[ $dish->ID ] ?? 0 ); ?>">
							</div>
						<?php endforeach; ?>
					</fieldset>
				<?php endforeach; ?>
			</div>

			<div class="gf-ord__checkout">
				<div class="gf-summary" aria-live="polite" hidden>
					<p class="gf-summary__title"><?php esc_html_e( 'Your order', 'gastro-funktionen' ); ?></p>
					<ul class="gf-summary__lines"></ul>
					<p class="gf-summary__row gf-summary__fee" hidden><span><?php esc_html_e( 'Delivery fee', 'gastro-funktionen' ); ?></span><span></span></p>
					<p class="gf-summary__row gf-summary__total"><span><?php esc_html_e( 'Total', 'gastro-funktionen' ); ?></span><span></span></p>
					<p class="gf-small gf-summary__min" hidden></p>
				</div>

				<?php if ( $pickup && $delivery ) : ?>
					<fieldset class="gf-field">
						<legend><?php esc_html_e( 'Pickup or delivery', 'gastro-funktionen' ); ?></legend>
						<div class="gf-seg">
							<label><input type="radio" name="gf_mode" value="pickup" <?php checked( $mode, 'pickup' ); ?>> <?php esc_html_e( 'Pickup', 'gastro-funktionen' ); ?></label>
							<label><input type="radio" name="gf_mode" value="delivery" <?php checked( $mode, 'delivery' ); ?>> <?php esc_html_e( 'Delivery', 'gastro-funktionen' ); ?></label>
						</div>
					</fieldset>
				<?php else : ?>
					<input type="hidden" name="gf_mode" value="<?php echo esc_attr( $pickup ? 'pickup' : 'delivery' ); ?>">
				<?php endif; ?>

				<p class="gf-field">
					<label for="gf-o-time"><?php esc_html_e( 'Time', 'gastro-funktionen' ); ?></label>
					<select id="gf-o-time" name="gf_time">
						<option value="asap"><?php esc_html_e( 'As soon as possible', 'gastro-funktionen' ); ?></option>
						<?php foreach ( $slots as $s ) : ?>
							<option value="<?php echo esc_attr( $s ); ?>" <?php selected( $v( 'time' ), $s ); ?>><?php echo esc_html( $s ); ?></option>
						<?php endforeach; ?>
					</select>
				</p>
				<p class="gf-field"><label for="gf-o-name"><?php esc_html_e( 'Name', 'gastro-funktionen' ); ?></label><input type="text" id="gf-o-name" name="gf_name" required autocomplete="name" value="<?php echo esc_attr( $v( 'name' ) ); ?>"></p>
				<p class="gf-field"><label for="gf-o-phone"><?php esc_html_e( 'Phone', 'gastro-funktionen' ); ?></label><input type="tel" id="gf-o-phone" name="gf_phone" required autocomplete="tel" value="<?php echo esc_attr( $v( 'phone' ) ); ?>"></p>
				<p class="gf-field"><label for="gf-o-email"><?php esc_html_e( 'Email', 'gastro-funktionen' ); ?></label><input type="email" id="gf-o-email" name="gf_email" required autocomplete="email" value="<?php echo esc_attr( $v( 'email' ) ); ?>"></p>

				<?php if ( $delivery ) : ?>
					<div class="gf-delivery" data-gf-delivery>
						<p class="gf-field"><label for="gf-o-street"><?php esc_html_e( 'Street and number', 'gastro-funktionen' ); ?></label><input type="text" id="gf-o-street" name="gf_street" autocomplete="street-address" value="<?php echo esc_attr( $v( 'street' ) ); ?>"></p>
						<p class="gf-field"><label for="gf-o-zip"><?php esc_html_e( 'Postcode', 'gastro-funktionen' ); ?></label><input type="text" id="gf-o-zip" name="gf_zip" autocomplete="postal-code" inputmode="numeric" value="<?php echo esc_attr( $v( 'zip' ) ); ?>"></p>
						<p class="gf-field"><label for="gf-o-city"><?php esc_html_e( 'City', 'gastro-funktionen' ); ?></label><input type="text" id="gf-o-city" name="gf_city" autocomplete="address-level2" value="<?php echo esc_attr( $v( 'city' ) ); ?>"></p>
					</div>
				<?php endif; ?>

				<p class="gf-field"><label for="gf-o-note"><?php esc_html_e( 'Notes (optional)', 'gastro-funktionen' ); ?></label><textarea id="gf-o-note" name="gf_note" rows="2"><?php echo esc_textarea( $v( 'note' ) ); ?></textarea></p>

				<?php
				$pays = array_filter(
					array(
						'cash' => gf_opt( 'ord_pay_cash' ) ? __( 'Cash', 'gastro-funktionen' ) : '',
						'card' => gf_opt( 'ord_pay_card' ) ? __( 'Card', 'gastro-funktionen' ) : '',
					)
				);
				if ( $pays ) :
					?>
					<fieldset class="gf-field">
						<legend><?php esc_html_e( 'Payment on pickup / delivery', 'gastro-funktionen' ); ?></legend>
						<div class="gf-seg">
							<?php foreach ( $pays as $k => $label ) : ?>
								<label><input type="radio" name="gf_pay" value="<?php echo esc_attr( $k ); ?>" <?php checked( $v( 'pay', key( $pays ) ), $k ); ?>> <?php echo esc_html( $label ); ?></label>
							<?php endforeach; ?>
						</div>
					</fieldset>
				<?php endif; ?>

				<p class="gf-check">
					<label><input type="checkbox" name="gf_consent" value="1" required <?php checked( (bool) $v( 'consent' ) ); ?>>
					<?php echo wp_kses_post( sprintf( /* translators: %s: link to privacy policy */ __( 'I agree that my details are used to process my order. More in the %s.', 'gastro-funktionen' ), gf_privacy_link() ) ); ?></label>
				</p>
				<p><button type="submit" class="gv-btn gv-btn--lg gf-btn"><?php esc_html_e( 'Place order', 'gastro-funktionen' ); ?></button></p>
				<p class="gf-small"><?php esc_html_e( 'Your order is binding once we confirm it. You pay on pickup or delivery.', 'gastro-funktionen' ); ?></p>
			</div>
		</div>
	</form>
	<?php
	return ob_get_clean();
}
add_shortcode( 'gastro_bestellung', 'gf_ord_shortcode' );

/**
 * Bestellung verarbeiten.
 */
function gf_ord_handle() {
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ( $_POST['gf_action'] ?? '' ) !== 'order' ) { // phpcs:ignore WordPress.Security.NonceVerification
		return;
	}
	if ( ! empty( $_POST['gf_website'] ) ) {
		return;
	}
	$errors = array();
	if ( ! isset( $_POST['gf_ord_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['gf_ord_nonce'] ) ), 'gf_ord' ) ) {
		$errors[] = __( 'The form has expired. Please try again.', 'gastro-funktionen' );
	}

	$qty_in = isset( $_POST['gf_qty'] ) && is_array( $_POST['gf_qty'] ) ? wp_unslash( $_POST['gf_qty'] ) : array(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
	$qty    = array();
	foreach ( $qty_in as $id => $q ) {
		$q = (int) $q;
		if ( $q > 0 ) {
			$qty[ (int) $id ] = min( 50, $q );
		}
	}
	$d = array(
		'qty'     => $qty,
		'mode'    => 'delivery' === ( $_POST['gf_mode'] ?? '' ) ? 'delivery' : 'pickup',
		'time'    => sanitize_text_field( wp_unslash( $_POST['gf_time'] ?? 'asap' ) ),
		'name'    => sanitize_text_field( wp_unslash( $_POST['gf_name'] ?? '' ) ),
		'phone'   => sanitize_text_field( wp_unslash( $_POST['gf_phone'] ?? '' ) ),
		'email'   => sanitize_email( wp_unslash( $_POST['gf_email'] ?? '' ) ),
		'street'  => sanitize_text_field( wp_unslash( $_POST['gf_street'] ?? '' ) ),
		'zip'     => sanitize_text_field( wp_unslash( $_POST['gf_zip'] ?? '' ) ),
		'city'    => sanitize_text_field( wp_unslash( $_POST['gf_city'] ?? '' ) ),
		'note'    => sanitize_textarea_field( wp_unslash( $_POST['gf_note'] ?? '' ) ),
		'pay'     => 'card' === ( $_POST['gf_pay'] ?? '' ) ? 'card' : 'cash',
		'consent' => ! empty( $_POST['gf_consent'] ),
	);

	// Positionen mit Preisen aus der Datenbank.
	$items    = array();
	$subtotal = 0.0;
	foreach ( $qty as $id => $q ) {
		$dish = get_post( $id );
		if ( ! $dish || 'gv_dish' !== $dish->post_type || 'publish' !== $dish->post_status ) {
			continue;
		}
		$price = gf_amount( get_post_meta( $id, 'gv_price', true ) );
		if ( $price <= 0 ) {
			continue;
		}
		$items[]   = array( 'id' => $id, 'name' => get_the_title( $dish ), 'qty' => $q, 'price' => $price );
		$subtotal += $price * $q;
	}
	if ( ! $items ) {
		$errors[] = __( 'Please choose at least one dish.', 'gastro-funktionen' );
	}

	$mode_ok = 'delivery' === $d['mode'] ? gf_opt( 'ord_delivery' ) : gf_opt( 'ord_pickup' );
	if ( ! $mode_ok ) {
		$errors[] = __( 'This option is not available.', 'gastro-funktionen' );
	}
	$slots = gf_ord_slots();
	if ( ! $slots ) {
		$errors[] = __( 'We are not taking online orders right now.', 'gastro-funktionen' );
	} elseif ( 'asap' !== $d['time'] && ! in_array( $d['time'], $slots, true ) ) {
		$errors[] = __( 'Please choose a valid time.', 'gastro-funktionen' );
	}

	$fee = 0.0;
	if ( 'delivery' === $d['mode'] ) {
		if ( '' === $d['street'] || '' === $d['zip'] || '' === $d['city'] ) {
			$errors[] = __( 'Please enter your delivery address.', 'gastro-funktionen' );
		}
		$zips = array_filter( array_map( 'trim', explode( ',', (string) gf_opt( 'ord_postcodes' ) ) ) );
		if ( $zips && '' !== $d['zip'] && ! in_array( $d['zip'], $zips, true ) ) {
			$errors[] = __( 'Unfortunately we do not deliver to this postcode. You are welcome to pick up your order.', 'gastro-funktionen' );
		}
		$min = gf_amount( gf_opt( 'ord_min_value' ) );
		if ( $items && $subtotal < $min ) {
			/* translators: %s: amount */
			$errors[] = sprintf( __( 'Minimum order value for delivery: %s', 'gastro-funktionen' ), gf_money( $min ) );
		}
		$free = gf_amount( gf_opt( 'ord_free_from' ) );
		$fee  = ( $free > 0 && $subtotal >= $free ) ? 0.0 : gf_amount( gf_opt( 'ord_delivery_fee' ) );
	}
	if ( '' === $d['name'] ) {
		$errors[] = __( 'Please enter your name.', 'gastro-funktionen' );
	}
	if ( strlen( preg_replace( '/\D/', '', $d['phone'] ) ) < 6 ) {
		$errors[] = __( 'Please enter your phone number.', 'gastro-funktionen' );
	}
	if ( ! is_email( $d['email'] ) ) {
		$errors[] = __( 'Please enter a valid email address.', 'gastro-funktionen' );
	}
	if ( ! $d['consent'] ) {
		$errors[] = __( 'Please agree to the processing of your data.', 'gastro-funktionen' );
	}
	if ( ! $errors && gf_rate_limited( 'ord', 5, HOUR_IN_SECONDS ) ) {
		$errors[] = __( 'Too many orders. Please call us.', 'gastro-funktionen' );
	}
	if ( $errors ) {
		$GLOBALS['gf_ord_errors'] = $errors;
		$GLOBALS['gf_ord_old']    = $d;
		return;
	}

	$total = $subtotal + $fee;
	$id    = wp_insert_post(
		array(
			'post_type'   => 'gf_order',
			'post_status' => 'publish',
			'post_title'  => $d['name'],
		)
	);
	if ( ! $id || is_wp_error( $id ) ) {
		$GLOBALS['gf_ord_errors'] = array( __( 'Something went wrong. Please call us.', 'gastro-funktionen' ) );
		$GLOBALS['gf_ord_old']    = $d;
		return;
	}
	wp_update_post( array( 'ID' => $id, 'post_title' => sprintf( '#%d – %s – %s', $id, $d['name'], gf_money( $total ) ) ) );
	foreach ( array( 'mode', 'time', 'name', 'phone', 'email', 'street', 'zip', 'city', 'note', 'pay' ) as $k ) {
		update_post_meta( $id, '_gf_' . $k, $d[ $k ] );
	}
	update_post_meta( $id, '_gf_items', $items );
	update_post_meta( $id, '_gf_subtotal', $subtotal );
	update_post_meta( $id, '_gf_fee', $fee );
	update_post_meta( $id, '_gf_total', $total );
	update_post_meta( $id, '_gf_status', 'new' );

	$summary = gf_ord_summary( $id );
	gf_mail(
		gf_notify_email(),
		/* translators: 1: order number, 2: pickup/delivery */
		sprintf( __( 'New order #%1$d (%2$s)', 'gastro-funktionen' ), $id, 'delivery' === $d['mode'] ? __( 'Delivery', 'gastro-funktionen' ) : __( 'Pickup', 'gastro-funktionen' ) ),
		$summary . "\n\n" . admin_url( 'post.php?action=edit&post=' . $id ),
		$d['email']
	);
	gf_mail(
		$d['email'],
		/* translators: %d: order number */
		sprintf( __( 'Your order #%d', 'gastro-funktionen' ), $id ),
		sprintf( /* translators: %s: name */ __( 'Hello %s,', 'gastro-funktionen' ), $d['name'] ) . "\n\n" . __( 'thank you for your order. We will confirm it shortly.', 'gastro-funktionen' ) . "\n\n" . $summary
	);

	$back = wp_get_referer() ? wp_get_referer() : home_url( '/' );
	wp_safe_redirect( add_query_arg( 'gf_ord', 'ok', remove_query_arg( array( 'gf_res', 'gf_ord' ), strtok( $back, '#' ) ) ) . '#bestellen' );
	exit;
}
add_action( 'template_redirect', 'gf_ord_handle' );

/**
 * Bestellung als Text.
 *
 * @param int $id Bestellung.
 * @return string
 */
function gf_ord_summary( $id ) {
	$m     = function ( $k ) use ( $id ) {
		return get_post_meta( $id, '_gf_' . $k, true );
	};
	$lines = array();
	foreach ( (array) $m( 'items' ) as $it ) {
		$lines[] = sprintf( '%d × %s  %s', $it['qty'], $it['name'], gf_money( $it['price'] * $it['qty'] ) );
	}
	$out = sprintf( /* translators: %d: order number */ __( 'Order #%d', 'gastro-funktionen' ), $id ) . "\n\n" . implode( "\n", $lines ) . "\n";
	if ( (float) $m( 'fee' ) > 0 ) {
		$out .= __( 'Delivery fee', 'gastro-funktionen' ) . ': ' . gf_money( $m( 'fee' ) ) . "\n";
	}
	$out .= __( 'Total', 'gastro-funktionen' ) . ': ' . gf_money( $m( 'total' ) ) . "\n\n";
	$out .= ( 'delivery' === $m( 'mode' ) ? __( 'Delivery', 'gastro-funktionen' ) : __( 'Pickup', 'gastro-funktionen' ) ) . ', ';
	$out .= ( 'asap' === $m( 'time' ) ? __( 'As soon as possible', 'gastro-funktionen' ) : $m( 'time' ) ) . "\n";
	$out .= __( 'Payment', 'gastro-funktionen' ) . ': ' . ( 'card' === $m( 'pay' ) ? __( 'Card', 'gastro-funktionen' ) : __( 'Cash', 'gastro-funktionen' ) ) . "\n\n";
	$out .= $m( 'name' ) . "\n" . $m( 'phone' ) . "\n" . $m( 'email' );
	if ( 'delivery' === $m( 'mode' ) ) {
		$out .= "\n" . $m( 'street' ) . "\n" . $m( 'zip' ) . ' ' . $m( 'city' );
	}
	if ( $m( 'note' ) ) {
		$out .= "\n\n" . __( 'Notes', 'gastro-funktionen' ) . ': ' . $m( 'note' );
	}
	return $out;
}

/**
 * Admin-Spalten.
 *
 * @param array $cols Spalten.
 * @return array
 */
function gf_ord_columns( $cols ) {
	return array(
		'cb'        => $cols['cb'],
		'title'     => __( 'Order', 'gastro-funktionen' ),
		'gf_mode'   => __( 'Type & time', 'gastro-funktionen' ),
		'gf_phone'  => __( 'Phone', 'gastro-funktionen' ),
		'gf_status' => __( 'Status', 'gastro-funktionen' ),
		'date'      => __( 'Received', 'gastro-funktionen' ),
	);
}
add_filter( 'manage_gf_order_posts_columns', 'gf_ord_columns' );

/**
 * @param string $col Spalte.
 * @param int    $id  Bestellung.
 */
function gf_ord_column( $col, $id ) {
	switch ( $col ) {
		case 'gf_mode':
			$t = get_post_meta( $id, '_gf_time', true );
			echo esc_html( ( 'delivery' === get_post_meta( $id, '_gf_mode', true ) ? __( 'Delivery', 'gastro-funktionen' ) : __( 'Pickup', 'gastro-funktionen' ) ) . ', ' . ( 'asap' === $t ? __( 'As soon as possible', 'gastro-funktionen' ) : $t ) );
			break;
		case 'gf_phone':
			$p = get_post_meta( $id, '_gf_phone', true );
			echo '<a href="' . esc_url( 'tel:' . preg_replace( '/[^0-9+]/', '', $p ) ) . '">' . esc_html( $p ) . '</a>';
			break;
		case 'gf_status':
			$s = get_post_meta( $id, '_gf_status', true );
			echo '<span class="gf-status gf-status--' . esc_attr( $s ) . '">' . esc_html( gf_ord_statuses()[ $s ] ?? $s ) . '</span>';
			break;
	}
}
add_action( 'manage_gf_order_posts_custom_column', 'gf_ord_column', 10, 2 );

/**
 * Zeilen-Aktionen.
 *
 * @param array   $actions Aktionen.
 * @param WP_Post $post    Bestellung.
 * @return array
 */
function gf_ord_row_actions( $actions, $post ) {
	if ( 'gf_order' !== $post->post_type ) {
		return $actions;
	}
	unset( $actions['inline hide-if-no-js'] );
	$current = get_post_meta( $post->ID, '_gf_status', true );
	foreach ( gf_ord_actions() as $status => $label ) {
		if ( $current === $status ) {
			continue;
		}
		$url                        = wp_nonce_url( admin_url( 'admin-post.php?action=gf_ord_status&status=' . $status . '&id=' . $post->ID ), 'gf_ord_status_' . $post->ID );
		$actions[ 'gf_' . $status ] = '<a href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
	}
	return $actions;
}
add_filter( 'post_row_actions', 'gf_ord_row_actions', 10, 2 );

/**
 * Aktionen für Bestellungen.
 *
 * @return array
 */
function gf_ord_actions() {
	return array(
		'accepted'  => __( 'Accept', 'gastro-funktionen' ),
		'done'      => __( 'Mark completed', 'gastro-funktionen' ),
		'cancelled' => __( 'Cancel', 'gastro-funktionen' ),
	);
}

/**
 * Status ändern und Kunden benachrichtigen.
 */
function gf_ord_status_handle() {
	$id     = (int) ( $_GET['id'] ?? 0 );
	$status = sanitize_key( wp_unslash( $_GET['status'] ?? '' ) );
	check_admin_referer( 'gf_ord_status_' . $id );
	if ( ! current_user_can( 'edit_post', $id ) || ! isset( gf_ord_statuses()[ $status ] ) ) {
		wp_die( esc_html__( 'Not allowed.', 'gastro-funktionen' ) );
	}
	update_post_meta( $id, '_gf_status', $status );
	$email = get_post_meta( $id, '_gf_email', true );
	$hello = sprintf( /* translators: %s: name */ __( 'Hello %s,', 'gastro-funktionen' ), get_post_meta( $id, '_gf_name', true ) ) . "\n\n";
	if ( is_email( $email ) && 'accepted' === $status ) {
		/* translators: %d: order number */
		gf_mail( $email, sprintf( __( 'Order #%d confirmed', 'gastro-funktionen' ), $id ), $hello . __( 'we have accepted your order and are preparing it now.', 'gastro-funktionen' ) . "\n\n" . gf_ord_summary( $id ), gf_notify_email() );
	} elseif ( is_email( $email ) && 'cancelled' === $status ) {
		/* translators: %d: order number */
		gf_mail( $email, sprintf( __( 'Order #%d cancelled', 'gastro-funktionen' ), $id ), $hello . __( 'unfortunately we cannot fulfil your order. Please call us if you have any questions.', 'gastro-funktionen' ) . "\n\n" . gf_ord_summary( $id ), gf_notify_email() );
	}
	wp_safe_redirect( wp_get_referer() ? wp_get_referer() : admin_url( 'edit.php?post_type=gf_order' ) );
	exit;
}
add_action( 'admin_post_gf_ord_status', 'gf_ord_status_handle' );

/**
 * Details-Box.
 */
function gf_ord_meta_box() {
	add_meta_box(
		'gf_ord_details',
		__( 'Details', 'gastro-funktionen' ),
		function ( $post ) {
			echo '<pre style="white-space:pre-wrap;font:inherit">' . esc_html( gf_ord_summary( $post->ID ) ) . '</pre>';
			$s = get_post_meta( $post->ID, '_gf_status', true );
			echo '<p><strong>' . esc_html__( 'Status', 'gastro-funktionen' ) . ':</strong> ' . esc_html( gf_ord_statuses()[ $s ] ?? $s ) . '</p>';
			foreach ( gf_ord_actions() as $status => $label ) {
				$url = wp_nonce_url( admin_url( 'admin-post.php?action=gf_ord_status&status=' . $status . '&id=' . $post->ID ), 'gf_ord_status_' . $post->ID );
				echo '<a class="button' . ( 'accepted' === $status ? ' button-primary' : '' ) . '" href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a> ';
			}
		},
		'gf_order',
		'normal',
		'high'
	);
}
add_action( 'add_meta_boxes', 'gf_ord_meta_box' );

/**
 * Zähler für neue Bestellungen am Menüpunkt.
 */
function gf_ord_menu_count() {
	global $menu;
	$new = get_posts( array( 'post_type' => 'gf_order', 'meta_key' => '_gf_status', 'meta_value' => 'new', 'fields' => 'ids', 'posts_per_page' => 99 ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	if ( ! $new || ! is_array( $menu ) ) {
		return;
	}
	foreach ( $menu as $i => $item ) {
		if ( isset( $item[2] ) && 'edit.php?post_type=gf_order' === $item[2] ) {
			$menu[ $i ][0] .= ' <span class="awaiting-mod"><span class="pending-count">' . count( $new ) . '</span></span>'; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		}
	}
}
add_action( 'admin_menu', 'gf_ord_menu_count', 99 );

/**
 * Bestellungen nach 90 Tagen automatisch löschen (Datensparsamkeit), Reservierungen ebenso.
 */
function gf_cleanup() {
	$old = get_posts(
		array(
			'post_type'      => array( 'gf_order', 'gf_reservation' ),
			'post_status'    => 'any',
			'fields'         => 'ids',
			'posts_per_page' => 200,
			'date_query'     => array( array( 'before' => '90 days ago' ) ),
		)
	);
	foreach ( $old as $id ) {
		wp_delete_post( $id, true );
	}
}
add_action( 'gf_daily_cleanup', 'gf_cleanup' );

/**
 * Tägliche Bereinigung einplanen.
 */
function gf_schedule_cleanup() {
	if ( ! wp_next_scheduled( 'gf_daily_cleanup' ) ) {
		wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'gf_daily_cleanup' );
	}
}
add_action( 'init', 'gf_schedule_cleanup' );
