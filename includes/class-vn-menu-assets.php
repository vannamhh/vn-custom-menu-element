<?php
/**
 * Assets Handler Class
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
 * Class VN_Menu_Assets
 *
 * Handles CSS and JavaScript enqueuing.
 *
 * CSS luôn được load trong <head> (tránh FOUC vì menu có thể nằm trong
 * Flatsome block ở header). JS chỉ được enqueue khi shortcode thực sự render
 * (xem VN_Menu_Shortcode) và được in ở footer.
 */
class VN_Menu_Assets {

	const STYLE_HANDLE       = 'vn-custom-menu-element';
	const NAV_HANDLE         = 'vn-custom-menu-navigation';
	const PAGE_LOADER_HANDLE = 'vn-custom-menu-page-loader';

	/**
	 * Constructor.
	 */
	public function __construct() {
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'register' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'enqueue_styles' ) );
	}

	/**
	 * Register CSS/JS (idempotent).
	 *
	 * @return void
	 */
	public static function register(): void {
		if ( wp_script_is( self::NAV_HANDLE, 'registered' ) ) {
			return;
		}

		wp_register_style(
			self::STYLE_HANDLE,
			VN_MENU_PLUGIN_URL . 'assets/css/style.css',
			array(),
			VN_MENU_VERSION
		);

		wp_register_script(
			self::NAV_HANDLE,
			VN_MENU_PLUGIN_URL . 'assets/js/menu-navigation.js',
			array(),
			VN_MENU_VERSION,
			true
		);

		wp_register_script(
			self::PAGE_LOADER_HANDLE,
			VN_MENU_PLUGIN_URL . 'assets/js/page-loader.js',
			array( 'jquery' ),
			VN_MENU_VERSION,
			true
		);

		wp_localize_script(
			self::PAGE_LOADER_HANDLE,
			'vnMenuPageLoader',
			array(
				'ajaxUrl' => admin_url( 'admin-ajax.php' ),
				'nonce'   => wp_create_nonce( VN_Menu_Ajax_Handler::NONCE_ACTION ),
				'i18n'    => array(
					'loading'   => __( 'Đang tải...', 'vn-custom-menu-element' ),
					'error'     => __( 'Đã xảy ra lỗi. Vui lòng thử lại sau.', 'vn-custom-menu-element' ),
					'hostError' => __( 'Lỗi bảo mật của hosting.', 'vn-custom-menu-element' ),
					'reload'    => __( 'Tải lại trang', 'vn-custom-menu-element' ),
					'showMore'  => __( 'Nhiều câu hỏi hơn', 'vn-custom-menu-element' ),
					'showLess'  => __( 'Thu gọn', 'vn-custom-menu-element' ),
				),
			)
		);
	}

	/**
	 * Enqueue CSS styles.
	 *
	 * @return void
	 */
	public static function enqueue_styles(): void {
		wp_enqueue_style( self::STYLE_HANDLE );
	}

	/**
	 * Enqueue JS cho menu (gọi từ shortcode khi render).
	 *
	 * @param bool $with_page_loader Có load AJAX page loader không.
	 * @return void
	 */
	public static function enqueue_scripts( bool $with_page_loader ): void {
		self::register();

		wp_enqueue_script( self::NAV_HANDLE );

		if ( $with_page_loader ) {
			wp_enqueue_script( self::PAGE_LOADER_HANDLE );
		}
	}
}
