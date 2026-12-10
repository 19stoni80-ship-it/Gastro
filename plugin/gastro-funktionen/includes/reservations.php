<?php
/**
 * Tischreservierung.
 *
 * Ablauf: Gast sendet Anfrage → Restaurant bekommt E-Mail, Gast bekommt
 * Eingangsbestätigung → Restaurant klickt im Dashboard „Bestätigen“ oder
 * „Ablehnen“ → Gast bekommt die Antwort per E-Mail.
 *
 * @package gastro-funktionen
 */

defined( 'ABSPATH' ) || exit;

/**
 * Status-Bezeichnungen.
 *
 * @return array
 */
function gf_res_statuses() {
	return array(
		'new'       => __( 'New', 'gastro-funktionen' ),
		'confirmed' => __( 'Confirmed', 'gastro-funktionen' ),
		'declined'  => __( 'Declined', 'gastro-funktionen' ),
	);
}

/**
 * Inhaltstyp registrieren.
 */
function gf_res_register() {
	register_post_type(
		'gf_reservation',
		array(
			'labels'          => array(
				'name'          => __( 'Reservations', 'gastro-funktionen' ),
				'singular_name' => __( 'Reservation', 'gastro-funktionen' ),
				'edit_item'     => __( 'Reservation', 'gastro-funktionen' ),
				'not_found'     => __( 'No reservations yet.', 'gastro-funktionen' ),
				'search_items'  => __( 'Search reservations', 'gastro-funktionen' ),
			),
			'public'          => false,
			'show_ui'         => true,
			'menu_icon'       => 'dashicons-calendar-alt',
			'menu_position'   => 6,
			'supports'        => array( 'title' ),
			'capability_type' => 'post',
			'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'    => true,
		)
	);
}
add_action( 'init', 'gf_res_register' );

/**
 * Mögliche Uhrzeiten für ein Datum.
 *
 * @param string $date Datum Y-m-d.
 * @return string[] Uhrzeiten HH:MM.
 */
function gf_res_slots( $date ) {
	if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) ) {
		return array();
	}
	$tz       = wp_timezone();
	$now      = gf_now();
	$earliest = $now->modify( '+' . (int) gf_opt( 'res_lead_hours' ) . ' hours' );
	$latest   = $now->setTime( 23, 59 )->modify( '+' . (int) gf_opt( 'res_days_ahead' ) . ' days' );
	$interval = max( 10, (int) gf_opt( 'res_interval' ) );
	$before   = (int) gf_opt( 'res_last_before' );

	$day = DateTimeImmutable::createFromFormat( '!Y-m-d', $date, $tz );
	if ( ! $day || $day > $latest ) {
		return array();
	}

	$slots = array();
	foreach ( gf_open_ranges( $date ) as $range ) {
		list( $from, $to ) = $range;
		$from = (int) ( ceil( $from / $interval ) * $interval );
		for ( $m = $from; $m <= $to - $before; $m += $interval ) {
			if ( $m >= 24 * 60 ) {
				break;
			}
			$at = $day->modify( '+' . $m . ' minutes' );
			if ( $at >= $earliest ) {
				$slots[] = gf_hm( $m );
			}
		}
	}
	return array_values( array_unique( $slots ) );
}

/**
 * Nächster Tag mit freien Uhrzeiten.
 *
 * @return string Y-m-d oder ''.
 */
function gf_res_first_date() {
	$day = gf_now();
	for ( $i = 0; $i <= (int) gf_opt( 'res_days_ahead' ); $i++ ) {
		$d = $day->modify( '+' . $i . ' days' )->format( 'Y-m-d' );
		if ( gf_res_slots( $d ) ) {
			return $d;
		}
	}
	return '';
}

/**
 * REST-Endpunkt für die Uhrzeiten (wird vom Formular beim Datumswechsel abgefragt).
 */
function gf_res_rest() {
	register_rest_route(
		'gastro/v1',
		'/slots',
		array(
			'methods'             => 'GET',
			'permission_callback' => '__return_true',
			'args'                => array( 'date' => array( 'required' => true, 'type' => 'string' ) ),
			'callback'            => function ( WP_REST_Request $req ) {
				return rest_ensure_response( array( 'slots' => gf_res_slots( (string) $req['date'] ) ) );
			},
		)
	);
}
add_action( 'rest_api_init', 'gf_res_rest' );

/**
 * Shortcode [gastro_reservierung].
 *
 * @return string
 */
function gf_res_shortcode() {
	if ( ! gf_opt( 'res_enabled' ) ) {
		return '<p>' . esc_html__( 'Online reservations are currently not available. Please call us.', 'gastro-funktionen' ) . '</p>';
	}
	wp_enqueue_style( 'gastro-funktionen' );
	wp_enqueue_script( 'gastro-funktionen' );

	$state  = isset( $_GET['gf_res'] ) ? sanitize_key( wp_unslash( $_GET['gf_res'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
	$errors = $GLOBALS['gf_res_errors'] ?? array();
	$old    = $GLOBALS['gf_res_old'] ?? array();

	ob_start();
	if ( 'ok' === $state ) {
		echo gf_notice( 'success', esc_html__( 'Thank you! We have received your request and will confirm it by email as soon as possible.', 'gastro-funktionen' ) ); // phpcs:ignore WordPress.Security.EscapeOutput
		return ob_get_clean();
	}
	if ( $errors ) {
		echo gf_notice( 'error', '<p>' . esc_html__( 'Please check your entries:', 'gastro-funktionen' ) . '</p><ul><li>' . implode( '</li><li>', array_map( 'esc_html', $errors ) ) . '</li></ul>' ); // phpcs:ignore WordPress.Security.EscapeOutput
	}

	$date  = $old['date'] ?? gf_res_first_date();
	$slots = gf_res_slots( $date );
	$min   = gf_now()->format( 'Y-m-d' );
	$max   = gf_now()->modify( '+' . (int) gf_opt( 'res_days_ahead' ) . ' days' )->format( 'Y-m-d' );
	$v     = function ( $k, $d = '' ) use ( $old ) {
		return isset( $old[ $k ] ) ? $old[ $k ] : $d;
	};
	?>
	<form class="gf-form gf-res" method="post" action="#reservieren" data-gf-res data-rest="<?php echo esc_url( rest_url( 'gastro/v1/slots' ) ); ?>" novalidate>
		<?php wp_nonce_field( 'gf_res', 'gf_res_nonce' ); ?>
		<input type="hidden" name="gf_action" value="reservation">
		<div class="gf-hp" aria-hidden="true"><label>Website <input type="text" name="gf_website" tabindex="-1" autocomplete="off"></label></div>
		<div class="gf-grid">
			<p class="gf-field">
				<label for="gf-date"><?php esc_html_e( 'Date', 'gastro-funktionen' ); ?></label>
				<input type="date" id="gf-date" name="gf_date" required min="<?php echo esc_attr( $min ); ?>" max="<?php echo esc_attr( $max ); ?>" value="<?php echo esc_attr( $date ); ?>">
			</p>
			<p class="gf-field">
				<label for="gf-time"><?php esc_html_e( 'Time', 'gastro-funktionen' ); ?></label>
				<select id="gf-time" name="gf_time" required data-empty="<?php esc_attr_e( 'Closed on this day', 'gastro-funktionen' ); ?>">
					<?php if ( ! $slots ) : ?>
						<option value=""><?php esc_html_e( 'Closed on this day', 'gastro-funktionen' ); ?></option>
					<?php endif; ?>
					<?php foreach ( $slots as $s ) : ?>
						<option value="<?php echo esc_attr( $s ); ?>" <?php selected( $v( 'time' ), $s ); ?>><?php echo esc_html( $s ); ?></option>
					<?php endforeach; ?>
				</select>
			</p>
			<p class="gf-field">
				<label for="gf-guests"><?php esc_html_e( 'Guests', 'gastro-funktionen' ); ?></label>
				<select id="gf-guests" name="gf_guests" required>
					<?php for ( $g = 1; $g <= max( 1, (int) gf_opt( 'res_max_guests' ) ); $g++ ) : ?>
						<option value="<?php echo (int) $g; ?>" <?php selected( (int) $v( 'guests', 2 ), $g ); ?>><?php echo (int) $g; ?></option>
					<?php endfor; ?>
				</select>
			</p>
			<p class="gf-field">
				<label for="gf-name"><?php esc_html_e( 'Name', 'gastro-funktionen' ); ?></label>
				<input type="text" id="gf-name" name="gf_name" required autocomplete="name" value="<?php echo esc_attr( $v( 'name' ) ); ?>">
			</p>
			<p class="gf-field">
				<label for="gf-email"><?php esc_html_e( 'Email', 'gastro-funktionen' ); ?></label>
				<input type="email" id="gf-email" name="gf_email" required autocomplete="email" value="<?php echo esc_attr( $v( 'email' ) ); ?>">
			</p>
			<p class="gf-field">
				<label for="gf-phone"><?php esc_html_e( 'Phone', 'gastro-funktionen' ); ?></label>
				<input type="tel" id="gf-phone" name="gf_phone" required autocomplete="tel" value="<?php echo esc_attr( $v( 'phone' ) ); ?>">
			</p>
			<p class="gf-field gf-field--wide">
				<label for="gf-note"><?php esc_html_e( 'Message (optional)', 'gastro-funktionen' ); ?></label>
				<textarea id="gf-note" name="gf_note" rows="3"><?php echo esc_textarea( $v( 'note' ) ); ?></textarea>
			</p>
		</div>
		<p class="gf-check">
			<label><input type="checkbox" name="gf_consent" value="1" required <?php checked( (bool) $v( 'consent' ) ); ?>>
			<?php echo wp_kses_post( sprintf( /* translators: %s: link to privacy policy */ __( 'I agree that my details are used to process my reservation. More in the %s.', 'gastro-funktionen' ), gf_privacy_link() ) ); ?></label>
		</p>
		<p><button type="submit" class="gv-btn gv-btn--lg gf-btn"><?php esc_html_e( 'Send request', 'gastro-funktionen' ); ?></button></p>
		<p class="gf-small"><?php echo esc_html( sprintf( /* translators: %d: max guests */ __( 'For groups of more than %d people, please call us.', 'gastro-funktionen' ), (int) gf_opt( 'res_max_guests' ) ) ); ?></p>
	</form>
	<?php
	return ob_get_clean();
}
add_shortcode( 'gastro_reservierung', 'gf_res_shortcode' );

/**
 * Formular verarbeiten.
 */
function gf_res_handle() {
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ( $_POST['gf_action'] ?? '' ) !== 'reservation' ) { // phpcs:ignore WordPress.Security.NonceVerification
		return;
	}
	$errors = array();
	if ( ! isset( $_POST['gf_res_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['gf_res_nonce'] ) ), 'gf_res' ) ) {
		$errors[] = __( 'The form has expired. Please try again.', 'gastro-funktionen' );
	}
	if ( ! empty( $_POST['gf_website'] ) ) {
		return; // Spam-Falle.
	}
	$d = array(
		'date'    => sanitize_text_field( wp_unslash( $_POST['gf_date'] ?? '' ) ),
		'time'    => sanitize_text_field( wp_unslash( $_POST['gf_time'] ?? '' ) ),
		'guests'  => (int) ( $_POST['gf_guests'] ?? 0 ),
		'name'    => sanitize_text_field( wp_unslash( $_POST['gf_name'] ?? '' ) ),
		'email'   => sanitize_email( wp_unslash( $_POST['gf_email'] ?? '' ) ),
		'phone'   => sanitize_text_field( wp_unslash( $_POST['gf_phone'] ?? '' ) ),
		'note'    => sanitize_textarea_field( wp_unslash( $_POST['gf_note'] ?? '' ) ),
		'consent' => ! empty( $_POST['gf_consent'] ),
	);

	if ( ! in_array( $d['time'], gf_res_slots( $d['date'] ), true ) ) {
		$errors[] = __( 'Please choose a date and a time when we are open.', 'gastro-funktionen' );
	}
	if ( $d['guests'] < 1 || $d['guests'] > (int) gf_opt( 'res_max_guests' ) ) {
		$errors[] = __( 'Please choose the number of guests.', 'gastro-funktionen' );
	}
	if ( '' === $d['name'] ) {
		$errors[] = __( 'Please enter your name.', 'gastro-funktionen' );
	}
	if ( ! is_email( $d['email'] ) ) {
		$errors[] = __( 'Please enter a valid email address.', 'gastro-funktionen' );
	}
	if ( strlen( preg_replace( '/\D/', '', $d['phone'] ) ) < 6 ) {
		$errors[] = __( 'Please enter your phone number.', 'gastro-funktionen' );
	}
	if ( ! $d['consent'] ) {
		$errors[] = __( 'Please agree to the processing of your data.', 'gastro-funktionen' );
	}
	if ( ! $errors && gf_rate_limited( 'res', 5, HOUR_IN_SECONDS ) ) {
		$errors[] = __( 'Too many requests. Please call us.', 'gastro-funktionen' );
	}
	if ( $errors ) {
		$GLOBALS['gf_res_errors'] = $errors;
		$GLOBALS['gf_res_old']    = $d;
		return;
	}

	$date_label = date_i18n( get_option( 'date_format' ), strtotime( $d['date'] . ' 12:00:00' ) );
	$id         = wp_insert_post(
		array(
			'post_type'   => 'gf_reservation',
			'post_status' => 'publish',
			'post_title'  => sprintf( '%s – %s %s – %d', $d['name'], $date_label, $d['time'], $d['guests'] ),
		)
	);
	if ( ! $id || is_wp_error( $id ) ) {
		$GLOBALS['gf_res_errors'] = array( __( 'Something went wrong. Please call us.', 'gastro-funktionen' ) );
		$GLOBALS['gf_res_old']    = $d;
		return;
	}
	foreach ( array( 'date', 'time', 'guests', 'name', 'email', 'phone', 'note' ) as $k ) {
		update_post_meta( $id, '_gf_' . $k, $d[ $k ] );
	}
	update_post_meta( $id, '_gf_status', 'new' );
	update_post_meta( $id, '_gf_datetime', $d['date'] . ' ' . $d['time'] );

	$summary = gf_res_summary( $id );
	gf_mail(
		gf_notify_email(),
		sprintf( /* translators: 1: date, 2: time, 3: guests */ __( 'New reservation request: %1$s, %2$s, %3$d guests', 'gastro-funktionen' ), $date_label, $d['time'], $d['guests'] ),
		$summary . "\n\n" . __( 'Confirm or decline:', 'gastro-funktionen' ) . "\n" . admin_url( 'edit.php?post_type=gf_reservation' ),
		$d['email']
	);
	gf_mail(
		$d['email'],
		__( 'We have received your reservation request', 'gastro-funktionen' ),
		sprintf( /* translators: %s: name */ __( 'Hello %s,', 'gastro-funktionen' ), $d['name'] ) . "\n\n" . __( 'thank you for your request. We will confirm it by email as soon as possible.', 'gastro-funktionen' ) . "\n\n" . $summary
	);

	$back = wp_get_referer() ? wp_get_referer() : home_url( '/' );
	wp_safe_redirect( add_query_arg( 'gf_res', 'ok', remove_query_arg( array( 'gf_res', 'gf_ord' ), strtok( $back, '#' ) ) ) . '#reservieren' );
	exit;
}
add_action( 'template_redirect', 'gf_res_handle' );

/**
 * Zusammenfassung als Text.
 *
 * @param int $id Reservierung.
 * @return string
 */
function gf_res_summary( $id ) {
	$m    = function ( $k ) use ( $id ) {
		return (string) get_post_meta( $id, '_gf_' . $k, true );
	};
	$date = date_i18n( get_option( 'date_format' ), strtotime( $m( 'date' ) . ' 12:00:00' ) );
	$out  = __( 'Date', 'gastro-funktionen' ) . ': ' . $date . "\n"
		. __( 'Time', 'gastro-funktionen' ) . ': ' . $m( 'time' ) . "\n"
		. __( 'Guests', 'gastro-funktionen' ) . ': ' . $m( 'guests' ) . "\n"
		. __( 'Name', 'gastro-funktionen' ) . ': ' . $m( 'name' ) . "\n"
		. __( 'Phone', 'gastro-funktionen' ) . ': ' . $m( 'phone' ) . "\n"
		. __( 'Email', 'gastro-funktionen' ) . ': ' . $m( 'email' );
	if ( $m( 'note' ) ) {
		$out .= "\n" . __( 'Message', 'gastro-funktionen' ) . ': ' . $m( 'note' );
	}
	return $out;
}

/**
 * Admin-Spalten.
 *
 * @param array $cols Spalten.
 * @return array
 */
function gf_res_columns( $cols ) {
	return array(
		'cb'        => $cols['cb'],
		'title'     => __( 'Guest', 'gastro-funktionen' ),
		'gf_when'   => __( 'Date & time', 'gastro-funktionen' ),
		'gf_guests' => __( 'Guests', 'gastro-funktionen' ),
		'gf_phone'  => __( 'Phone', 'gastro-funktionen' ),
		'gf_status' => __( 'Status', 'gastro-funktionen' ),
		'date'      => __( 'Received', 'gastro-funktionen' ),
	);
}
add_filter( 'manage_gf_reservation_posts_columns', 'gf_res_columns' );

/**
 * @param string $col Spalte.
 * @param int    $id  Reservierung.
 */
function gf_res_column( $col, $id ) {
	switch ( $col ) {
		case 'gf_when':
			echo esc_html( date_i18n( get_option( 'date_format' ), strtotime( get_post_meta( $id, '_gf_date', true ) . ' 12:00:00' ) ) . ', ' . get_post_meta( $id, '_gf_time', true ) );
			break;
		case 'gf_guests':
			echo (int) get_post_meta( $id, '_gf_guests', true );
			break;
		case 'gf_phone':
			$p = get_post_meta( $id, '_gf_phone', true );
			echo '<a href="' . esc_url( 'tel:' . preg_replace( '/[^0-9+]/', '', $p ) ) . '">' . esc_html( $p ) . '</a>';
			break;
		case 'gf_status':
			$s = get_post_meta( $id, '_gf_status', true );
			$l = gf_res_statuses();
			echo '<span class="gf-status gf-status--' . esc_attr( $s ) . '">' . esc_html( $l[ $s ] ?? $s ) . '</span>';
			break;
	}
}
add_action( 'manage_gf_reservation_posts_custom_column', 'gf_res_column', 10, 2 );

/**
 * Nach Datum der Reservierung sortieren (neueste Anfragen bleiben oben, wenn nicht anders gewählt).
 *
 * @param WP_Query $q Abfrage.
 */
function gf_res_admin_query( $q ) {
	if ( ! is_admin() || ! $q->is_main_query() || 'gf_reservation' !== $q->get( 'post_type' ) ) {
		return;
	}
	if ( 'upcoming' === ( $_GET['gf_view'] ?? '' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		$q->set( 'meta_key', '_gf_datetime' );
		$q->set( 'orderby', 'meta_value' );
		$q->set( 'order', 'ASC' );
		$q->set( 'meta_query', array( array( 'key' => '_gf_datetime', 'value' => gf_now()->format( 'Y-m-d' ), 'compare' => '>=' ) ) );
	}
}
add_action( 'pre_get_posts', 'gf_res_admin_query' );

/**
 * Ansicht „Kommende“ über der Liste.
 *
 * @param array $views Ansichten.
 * @return array
 */
function gf_res_views( $views ) {
	$url              = admin_url( 'edit.php?post_type=gf_reservation&gf_view=upcoming' );
	$current          = 'upcoming' === ( $_GET['gf_view'] ?? '' ) ? ' class="current" aria-current="page"' : ''; // phpcs:ignore WordPress.Security.NonceVerification
	$views['upcoming'] = '<a href="' . esc_url( $url ) . '"' . $current . '>' . esc_html__( 'Upcoming (by date)', 'gastro-funktionen' ) . '</a>';
	return $views;
}
add_filter( 'views_edit-gf_reservation', 'gf_res_views' );

/**
 * Zeilen-Aktionen: Bestätigen / Ablehnen.
 *
 * @param array   $actions Aktionen.
 * @param WP_Post $post    Reservierung.
 * @return array
 */
function gf_res_row_actions( $actions, $post ) {
	if ( 'gf_reservation' !== $post->post_type ) {
		return $actions;
	}
	unset( $actions['inline hide-if-no-js'] );
	foreach ( array( 'confirmed' => __( 'Confirm', 'gastro-funktionen' ), 'declined' => __( 'Decline', 'gastro-funktionen' ) ) as $status => $label ) {
		if ( get_post_meta( $post->ID, '_gf_status', true ) === $status ) {
			continue;
		}
		$url                        = wp_nonce_url( admin_url( 'admin-post.php?action=gf_res_status&status=' . $status . '&id=' . $post->ID ), 'gf_res_status_' . $post->ID );
		$actions[ 'gf_' . $status ] = '<a href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
	}
	return $actions;
}
add_filter( 'post_row_actions', 'gf_res_row_actions', 10, 2 );

/**
 * Status ändern und Gast benachrichtigen.
 */
function gf_res_status_handle() {
	$id     = (int) ( $_GET['id'] ?? 0 );
	$status = sanitize_key( wp_unslash( $_GET['status'] ?? '' ) );
	check_admin_referer( 'gf_res_status_' . $id );
	if ( ! current_user_can( 'edit_post', $id ) || ! isset( gf_res_statuses()[ $status ] ) ) {
		wp_die( esc_html__( 'Not allowed.', 'gastro-funktionen' ) );
	}
	update_post_meta( $id, '_gf_status', $status );

	$email = get_post_meta( $id, '_gf_email', true );
	$name  = get_post_meta( $id, '_gf_name', true );
	if ( is_email( $email ) ) {
		if ( 'confirmed' === $status ) {
			gf_mail( $email, __( 'Your reservation is confirmed', 'gastro-funktionen' ), sprintf( /* translators: %s: name */ __( 'Hello %s,', 'gastro-funktionen' ), $name ) . "\n\n" . __( 'we are happy to confirm your reservation. We look forward to your visit!', 'gastro-funktionen' ) . "\n\n" . gf_res_summary( $id ), gf_notify_email() );
		} elseif ( 'declined' === $status ) {
			gf_mail( $email, __( 'Your reservation request', 'gastro-funktionen' ), sprintf( /* translators: %s: name */ __( 'Hello %s,', 'gastro-funktionen' ), $name ) . "\n\n" . __( 'unfortunately we are fully booked at the requested time. Please call us, we will be happy to find another time.', 'gastro-funktionen' ) . "\n\n" . gf_res_summary( $id ), gf_notify_email() );
		}
	}
	wp_safe_redirect( wp_get_referer() ? wp_get_referer() : admin_url( 'edit.php?post_type=gf_reservation' ) );
	exit;
}
add_action( 'admin_post_gf_res_status', 'gf_res_status_handle' );

/**
 * Details-Box auf der Bearbeiten-Seite.
 */
function gf_res_meta_box() {
	add_meta_box(
		'gf_res_details',
		__( 'Details', 'gastro-funktionen' ),
		function ( $post ) {
			echo '<pre style="white-space:pre-wrap;font:inherit">' . esc_html( gf_res_summary( $post->ID ) ) . '</pre>';
			$s = get_post_meta( $post->ID, '_gf_status', true );
			echo '<p><strong>' . esc_html__( 'Status', 'gastro-funktionen' ) . ':</strong> ' . esc_html( gf_res_statuses()[ $s ] ?? $s ) . '</p>';
			foreach ( array( 'confirmed' => __( 'Confirm', 'gastro-funktionen' ), 'declined' => __( 'Decline', 'gastro-funktionen' ) ) as $status => $label ) {
				$url = wp_nonce_url( admin_url( 'admin-post.php?action=gf_res_status&status=' . $status . '&id=' . $post->ID ), 'gf_res_status_' . $post->ID );
				echo '<a class="button' . ( 'confirmed' === $status ? ' button-primary' : '' ) . '" href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a> ';
			}
		},
		'gf_reservation',
		'normal',
		'high'
	);
}
add_action( 'add_meta_boxes', 'gf_res_meta_box' );

/**
 * Zähler für neue Anfragen am Menüpunkt.
 */
function gf_res_menu_count() {
	global $menu;
	$new = get_posts( array( 'post_type' => 'gf_reservation', 'meta_key' => '_gf_status', 'meta_value' => 'new', 'fields' => 'ids', 'posts_per_page' => 99 ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	if ( ! $new || ! is_array( $menu ) ) {
		return;
	}
	foreach ( $menu as $i => $item ) {
		if ( isset( $item[2] ) && 'edit.php?post_type=gf_reservation' === $item[2] ) {
			$menu[ $i ][0] .= ' <span class="awaiting-mod"><span class="pending-count">' . count( $new ) . '</span></span>'; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		}
	}
}
add_action( 'admin_menu', 'gf_res_menu_count', 99 );
