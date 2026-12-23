<?php
/**
 * Plugin Name: VN Custom Menu Element
 * Plugin URI: https://wpmasterynow.com/
 * Description: Tạo element Flatsome UX Builder cho phép chèn menu vào bất kỳ vị trí nào trong nội dung trang với đầy đủ tùy chọn responsive và AJAX page loader.
 * Version: 2.3.0
 * Author: VN
 * Author URI: https://wpmasterynow.com/
 * Text Domain: vn-custom-menu-element
 * Domain Path: /languages
 * Requires at least: 5.0
 * Requires PHP: 7.4
 *
 * @package VN_Custom_Menu_Element
 * @changelog
 * 2.3.0 - Security: AJAX chỉ trả nội dung public (chặn draft/private/password); chỉ load JS khi trang có menu; sửa lỗi JS race condition & Flatsome re-init
 * 2.2.0 - Fix 403 invalid_nonce trên SiteGround: thêm endpoint cấp nonce mới + tự refresh & retry khi nonce hết hạn do cache
 * 2.1.0 - Added base64 encoding to bypass ModSecurity rules on SiteGround hosting
 */

declare(strict_types=1);

// Prevent direct access.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'VN_MENU_VERSION', '2.3.0' );
define( 'VN_MENU_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'VN_MENU_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'VN_MENU_PLUGIN_FILE', __FILE__ );

// Load plugin classes.
require_once VN_MENU_PLUGIN_DIR . 'includes/class-vn-custom-menu-element.php';
require_once VN_MENU_PLUGIN_DIR . 'includes/class-vn-menu-ajax-handler.php';
require_once VN_MENU_PLUGIN_DIR . 'includes/class-vn-menu-shortcode.php';
require_once VN_MENU_PLUGIN_DIR . 'includes/class-vn-menu-ux-builder.php';
require_once VN_MENU_PLUGIN_DIR . 'includes/class-vn-menu-assets.php';

// Start the plugin.
add_action( 'plugins_loaded', array( 'VN_Custom_Menu_Element', 'get_instance' ) );
