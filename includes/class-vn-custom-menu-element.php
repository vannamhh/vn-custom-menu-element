<?php
/**
 * Main Plugin Class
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
 * Class VN_Custom_Menu_Element
 *
 * Main plugin class that initializes all components.
 */
final class VN_Custom_Menu_Element {

	/**
	 * Plugin instance.
	 *
	 * @var VN_Custom_Menu_Element|null
	 */
	private static ?VN_Custom_Menu_Element $instance = null;

	/**
	 * Get plugin instance (Singleton pattern).
	 *
	 * @return VN_Custom_Menu_Element Plugin instance.
	 */
	public static function get_instance(): VN_Custom_Menu_Element {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor - private to enforce singleton.
	 */
	private function __construct() {
		new VN_Menu_Assets();
		new VN_Menu_Shortcode();
		new VN_Menu_UX_Builder();
		new VN_Menu_Ajax_Handler();

		add_action( 'init', array( $this, 'load_textdomain' ) );
	}

	/**
	 * Load plugin text domain for translations.
	 *
	 * @return void
	 */
	public function load_textdomain(): void {
		load_plugin_textdomain(
			'vn-custom-menu-element',
			false,
			dirname( plugin_basename( VN_MENU_PLUGIN_FILE ) ) . '/languages'
		);
	}
}
