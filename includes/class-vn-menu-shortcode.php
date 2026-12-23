<?php
/**
 * Shortcode Handler Class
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
 * Class VN_Menu_Shortcode
 *
 * Handles shortcode registration and rendering.
 */
class VN_Menu_Shortcode {

	/**
	 * Default shortcode attributes.
	 */
	const DEFAULTS = array(
		'menu'               => '',
		'class'              => '',
		'hide_on_mobile'     => 'false',
		'hide_on_tablet'     => 'false',
		'hide_on_desktop'    => 'false',
		'show_nav_buttons'   => 'false',
		'columns'            => '4',
		'columns__md'        => '',
		'columns__sm'        => '',
		'enable_ajax_loader' => 'false',
		'content_selector'   => '.curriculum-description .col-inner',
		'hero_selector'      => '.northern-hero',
	);

	/**
	 * Map attribute ẩn/hiện => class responsive của Flatsome.
	 */
	const RESPONSIVE_CLASSES = array(
		'hide_on_mobile'  => 'hide-for-small',
		'hide_on_tablet'  => 'hide-for-medium',
		'hide_on_desktop' => 'hide-for-large',
	);

	/**
	 * Class đánh dấu menu dùng AJAX page loader.
	 */
	const AJAX_CLASS = 'ajax-menu';

	/**
	 * Constructor.
	 */
	public function __construct() {
		add_shortcode( 'vn_custom_menu', array( $this, 'render_menu_shortcode' ) );
	}

	/**
	 * Render menu shortcode.
	 *
	 * @param array|string $atts Shortcode attributes.
	 * @return string HTML output.
	 */
	public function render_menu_shortcode( $atts ): string {
		$atts = shortcode_atts( self::DEFAULTS, is_array( $atts ) ? $atts : array(), 'vn_custom_menu' );
		// Menu không tồn tại -> không render (tránh wp_nav_menu fallback sang menu khác).
		$menu = wp_get_nav_menu_object( sanitize_text_field( $atts['menu'] ) );

		if ( ! $menu ) {
			return '';
		}

		$show_nav_buttons = $this->to_bool( $atts['show_nav_buttons'] );
		$columns          = absint( $atts['columns'] );
		$columns_md       = absint( $atts['columns__md'] );
		$columns_md       = $columns_md > 0 ? $columns_md : $columns;
		$columns_sm       = absint( $atts['columns__sm'] );
		$columns_sm       = $columns_sm > 0 ? $columns_sm : $columns_md;
		$use_columns      = $show_nav_buttons && $columns > 0;

		$menu_list_class = 'vn-menu-list';
		if ( $use_columns ) {
			$menu_list_class .= sprintf( ' large-columns-%d medium-columns-%d small-columns-%d', $columns, $columns_md, $columns_sm );
		}

		$menu_html = wp_nav_menu(
			array(
				'menu'            => $menu->term_id,
				'container'       => 'nav',
				'container_class' => $show_nav_buttons ? 'vn-custom-menu vn-menu-viewport' : 'vn-custom-menu',
				'menu_class'      => $menu_list_class,
				'echo'            => false,
				'fallback_cb'     => false,
			)
		);

		if ( empty( $menu_html ) ) {
			return '';
		}

		$classes = $this->build_container_classes( $atts );
		$is_ajax = in_array( self::AJAX_CLASS, $classes, true );

		// Chỉ load JS khi trang thực sự có menu.
		VN_Menu_Assets::enqueue_scripts( $is_ajax );

		$attributes = array( 'class' => implode( ' ', $classes ) );

		if ( $use_columns ) {
			$attributes['style'] = sprintf( '--vn-cols-lg:%d;--vn-cols-md:%d;--vn-cols-sm:%d', $columns, $columns_md, $columns_sm );
		}

		if ( $is_ajax ) {
			$attributes['data-content-selector'] = sanitize_text_field( $atts['content_selector'] );
			$attributes['data-hero-selector']    = sanitize_text_field( $atts['hero_selector'] );
		}

		$prev_button = '';
		$next_button = '';

		if ( $show_nav_buttons ) {
			$prev_button = $this->render_arrow( 'vn-prev', __( 'Previous', 'vn-custom-menu-element' ) );
			$next_button = $this->render_arrow( 'vn-next', __( 'Next', 'vn-custom-menu-element' ) );
		}

		return sprintf(
			'<div%s>%s%s%s</div>',
			$this->render_attributes( $attributes ),
			$prev_button,
			$menu_html,
			$next_button
		);
	}

	/**
	 * Build wrapper classes.
	 *
	 * @param array $atts Parsed shortcode attributes.
	 * @return string[] Sanitized, unique class names.
	 */
	private function build_container_classes( array $atts ): array {
		$classes = array( 'vn-custom-menu-wrapper' );

		if ( $this->to_bool( $atts['enable_ajax_loader'] ) ) {
			$classes[] = self::AJAX_CLASS;
		}

		// Custom classes (nhiều class cách nhau bởi khoảng trắng).
		$custom  = preg_split( '/\s+/', (string) $atts['class'], -1, PREG_SPLIT_NO_EMPTY );
		$classes = array_merge( $classes, array_map( 'sanitize_html_class', $custom ) );

		foreach ( self::RESPONSIVE_CLASSES as $att => $class ) {
			if ( $this->to_bool( $atts[ $att ] ) ) {
				$classes[] = $class;
			}
		}

		return array_values( array_unique( array_filter( $classes ) ) );
	}

	/**
	 * Render navigation arrow button.
	 *
	 * @param string $direction Direction class (vn-prev|vn-next).
	 * @param string $label     Accessible label.
	 * @return string
	 */
	private function render_arrow( string $direction, string $label ): string {
		return sprintf(
			'<button type="button" class="vn-arrow %s fb-icon" aria-label="%s"><span class="fb-icon-arrow"></span></button>',
			esc_attr( $direction ),
			esc_attr( $label )
		);
	}

	/**
	 * Render HTML attributes (đã escape).
	 *
	 * @param array<string,string> $attributes Attribute name => value.
	 * @return string
	 */
	private function render_attributes( array $attributes ): string {
		$html = '';
		foreach ( $attributes as $name => $value ) {
			$html .= sprintf( ' %s="%s"', esc_attr( $name ), esc_attr( $value ) );
		}
		return $html;
	}

	/**
	 * Convert shortcode value ("true", "1", "yes"...) to bool.
	 *
	 * @param mixed $value Raw value.
	 * @return bool
	 */
	private function to_bool( $value ): bool {
		return filter_var( $value, FILTER_VALIDATE_BOOLEAN );
	}
}
