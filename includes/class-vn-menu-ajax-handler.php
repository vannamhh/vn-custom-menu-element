<?php
/**
 * AJAX Handler Class
 *
 * @package VN_Custom_Menu_Element
 * @since 2.0.0
 */

declare(strict_types=1);

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class VN_Menu_Ajax_Handler
 *
 * Handles AJAX requests for page content loading.
 *
 * Ghi chú: admin-ajax.php đã tự gửi header nosniff + no-cache nên không cần
 * set lại ở đây.
 */
class VN_Menu_Ajax_Handler {

	/**
	 * Nonce action dùng chung cho JS và PHP.
	 */
	const NONCE_ACTION = 'vn_menu_page_loader_nonce';

	/**
	 * Định dạng path hợp lệ: các slug ASCII (a-z, 0-9, -) phân tách bằng "/".
	 * Giữ đồng bộ với PATH_PATTERN trong assets/js/page-loader.js.
	 */
	const PATH_PATTERN = '#^[a-z0-9\-]+(?:/[a-z0-9\-]+)*$#i';

	/**
	 * Độ dài tối đa của path.
	 */
	const MAX_PATH_LENGTH = 255;

	/**
	 * Constructor.
	 */
	public function __construct() {
		add_action( 'wp_ajax_vn_menu_load_page_content', array( $this, 'load_page_content' ) );
		add_action( 'wp_ajax_nopriv_vn_menu_load_page_content', array( $this, 'load_page_content' ) );

		// Endpoint cấp nonce mới (chạy qua admin-ajax.php nên không bị SiteGround cache).
		add_action( 'wp_ajax_vn_menu_get_nonce', array( $this, 'get_nonce' ) );
		add_action( 'wp_ajax_nopriv_vn_menu_get_nonce', array( $this, 'get_nonce' ) );
	}

	/**
	 * Trả về một nonce mới.
	 *
	 * Khi HTML trang bị cache trên SiteGround, nonce nhúng sẵn sẽ hết hạn và gây
	 * lỗi 403 invalid_nonce. Endpoint này đi qua admin-ajax.php (không bao giờ bị
	 * cache) nên luôn cấp được nonce hợp lệ cho phiên hiện tại.
	 *
	 * @return void
	 */
	public function get_nonce(): void {
		wp_send_json_success( array( 'nonce' => wp_create_nonce( self::NONCE_ACTION ) ) );
	}

	/**
	 * Load page content via AJAX.
	 *
	 * @return void
	 */
	public function load_page_content(): void {
		if ( ! check_ajax_referer( self::NONCE_ACTION, 'nonce', false ) ) {
			$this->send_error( 'invalid_nonce', __( 'Yêu cầu không hợp lệ.', 'vn-custom-menu-element' ), 403 );
		}

		$page_path = $this->get_requested_path();

		if ( null === $page_path ) {
			$this->send_error( 'invalid_path', __( 'Đường dẫn trang không hợp lệ.', 'vn-custom-menu-element' ), 400 );
		}

		$current_page = isset( $_POST['current_page'] ) ? sanitize_text_field( wp_unslash( $_POST['current_page'] ) ) : '';
		$content_data = $this->get_page_content_by_path( $page_path, $current_page );

		if ( ! $content_data ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
				error_log( 'VN Menu AJAX: Content not found for path: ' . $page_path . ' | Current page: ' . $current_page );
			}

			$this->send_error( 'not_found', __( 'Không tìm thấy nội dung.', 'vn-custom-menu-element' ), 404 );
		}

		wp_send_json_success( $content_data );
	}

	/**
	 * Gửi JSON lỗi và dừng request.
	 *
	 * @param string $code    Mã lỗi (JS dựa vào "invalid_nonce" để tự refresh nonce).
	 * @param string $message Thông báo cho người dùng.
	 * @param int    $status  HTTP status code.
	 * @return void
	 */
	private function send_error( string $code, string $message, int $status ): void {
		wp_send_json_error(
			array(
				'message' => $message,
				'code'    => $code,
			),
			$status
		);
	}

	/**
	 * Đọc và validate page_path từ request.
	 *
	 * Giá trị page_path được JS encode base64 (để tránh ModSecurity trên SiteGround).
	 * Vẫn chấp nhận path dạng thô để tương thích ngược.
	 *
	 * @return string|null Path hợp lệ hoặc null.
	 */
	private function get_requested_path(): ?string {
		// Nonce đã được kiểm tra trong load_page_content().
		// phpcs:ignore WordPress.Security.NonceVerification.Missing
		$raw = isset( $_POST['page_path'] ) ? sanitize_text_field( wp_unslash( $_POST['page_path'] ) ) : '';

		if ( '' === $raw || strlen( $raw ) > self::MAX_PATH_LENGTH * 2 ) {
			return null;
		}

		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode -- Chỉ decode path, không thực thi.
		$decoded = base64_decode( $raw, true );

		foreach ( array( $decoded, $raw ) as $candidate ) {
			if ( is_string( $candidate ) && $this->is_valid_path( $candidate ) ) {
				return $candidate;
			}
		}

		return null;
	}

	/**
	 * Kiểm tra path có đúng định dạng slug không.
	 *
	 * @param string $path Path cần kiểm tra.
	 * @return bool
	 */
	private function is_valid_path( string $path ): bool {
		return strlen( $path ) <= self::MAX_PATH_LENGTH && 1 === preg_match( self::PATH_PATTERN, $path );
	}

	/**
	 * Chỉ cho phép trả nội dung mà khách truy cập bình thường được phép xem.
	 *
	 * Hàm get_page_by_path() KHÔNG lọc theo post_status nên phải kiểm tra lại để
	 * tránh lộ trang nháp / riêng tư / đã xóa / có mật khẩu.
	 *
	 * @param WP_Post|null $post Post cần kiểm tra.
	 * @return bool
	 */
	private function is_public_post( ?WP_Post $post ): bool {
		return null !== $post
			&& 'publish' === $post->post_status
			&& is_post_type_viewable( $post->post_type )
			&& ! post_password_required( $post );
	}

	/**
	 * Tìm post theo path.
	 *
	 * Ưu tiên tìm kiếm theo thứ tự:
	 * 1. Kết hợp current_page path + page_path (để phân biệt context)
	 * 2. Tìm theo full page_path
	 * 3. Chỉ fallback theo slug nếu KHÔNG có current_page
	 *    (tránh trùng slug: dai-hoc/nghe-thuat vs cao-hoc/nghe-thuat)
	 *
	 * @param string $page_path    The page path (e.g., "dai-hoc/nghe-thuat").
	 * @param string $current_page The current page URL path.
	 * @return WP_Post|null
	 */
	private function find_post( string $page_path, string $current_page ): ?WP_Post {
		$candidates  = array();
		$parent_path = trim( (string) wp_parse_url( $current_page, PHP_URL_PATH ), '/' );

		// Bỏ tiền tố thư mục cài đặt (site cài trong thư mục con).
		$home_path = trim( (string) wp_parse_url( home_url(), PHP_URL_PATH ), '/' );
		if ( '' !== $home_path && 0 === strpos( $parent_path . '/', $home_path . '/' ) ) {
			$parent_path = trim( substr( $parent_path, strlen( $home_path ) ), '/' );
		}

		if ( '' !== $parent_path ) {
			$candidates[] = $parent_path . '/' . $page_path;
		}
		$candidates[] = $page_path;

		foreach ( $candidates as $path ) {
			$page = get_page_by_path( $path, OBJECT, 'page' );
			if ( $this->is_public_post( $page ) ) {
				return $page;
			}
		}

		if ( '' !== $current_page ) {
			return null;
		}

		$posts = get_posts(
			array(
				'name'                => basename( $page_path ),
				'post_type'           => array( 'page', 'post' ),
				'post_status'         => 'publish',
				'posts_per_page'      => 1,
				'no_found_rows'       => true,
				'ignore_sticky_posts' => true,
			)
		);

		return ( $posts && $this->is_public_post( $posts[0] ) ) ? $posts[0] : null;
	}

	/**
	 * Get page content by path.
	 *
	 * @param string $page_path    The page path (e.g., "dai-hoc/nghe-thuat").
	 * @param string $current_page The current page URL path.
	 * @return array|null Page content data or null if not found.
	 */
	private function get_page_content_by_path( string $page_path, string $current_page ): ?array {
		$page = $this->find_post( $page_path, $current_page );

		if ( ! $page ) {
			// Cho phép custom content types.
			$content_data = apply_filters( 'vn_menu_get_custom_content', null, $page_path, $current_page );

			return is_array( $content_data ) ? $content_data : null;
		}

		// Setup global $post để shortcode/block (get_the_ID(), ...) render đúng ngữ cảnh.
		global $post;
		$post = $page; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited
		setup_postdata( $post );

		$content = apply_filters( 'the_content', $page->post_content );

		wp_reset_postdata();

		return array(
			'content'      => $content,
			'title'        => get_the_title( $page ),
			'featured_img' => (string) get_the_post_thumbnail_url( $page, 'full' ),
			'id'           => $page->ID,
			'path'         => $page_path,
		);
	}
}
