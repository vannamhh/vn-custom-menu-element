# VN Custom Menu Element

**Version:** 2.3.0 | **Author:** VN | **Plugin URI:** https://wpmasterynow.com/

Plugin WordPress cho phép chèn menu vào bất kỳ vị trí nào trong nội dung trang thông qua Flatsome UX Builder với tính năng AJAX Page Loader.

## Tính năng

- ✅ Tạo element cho Flatsome UX Builder
- ✅ Chọn menu từ danh sách menu đã tạo trong Giao diện > Menus
- ✅ Thêm CSS class tùy chỉnh
- ✅ Tùy chọn responsive: Ẩn/hiện trên Mobile, Tablet, Desktop
- ✅ Hỗ trợ submenu với accordion style
- ✅ Tự động highlight menu item hiện tại
- ✅ **AJAX Page Loader**: Tải nội dung động không reload trang
- ✅ **Content Caching**: Lưu cache nội dung đã tải để tăng tốc
- ✅ **History API**: Hỗ trợ browser back/forward navigation
- ✅ **Flatsome Integration**: Tự động reinitialize Accordion, Tabs sau AJAX
- ✅ Chỉ load JS trên trang có menu
- ✅ Base64 encoding để bypass ModSecurity trên SiteGround
- ✅ AJAX chỉ trả nội dung public (không lộ draft/private/password)

## Cấu trúc Plugin

```
vn-custom-menu-element/
├── vn-custom-menu-element.php    # Main plugin file
├── includes/
│   ├── class-vn-custom-menu-element.php   # Main class (Singleton)
│   ├── class-vn-menu-shortcode.php        # Shortcode handler
│   ├── class-vn-menu-ux-builder.php       # UX Builder integration
│   ├── class-vn-menu-assets.php           # CSS/JS enqueuing
│   ├── class-vn-menu-ajax-handler.php     # AJAX endpoint
│   └── index.php                          # Security file
├── assets/
│   ├── css/
│   │   ├── style.css             # All plugin styles
│   │   └── index.php
│   ├── js/
│   │   ├── menu-navigation.js    # Menu scroll navigation
│   │   ├── page-loader.js        # AJAX page loader
│   │   └── index.php
│   └── index.php
├── README.md
└── index.php
```

## Cài đặt

1. Upload thư mục `vn-custom-menu-element` vào `/wp-content/plugins/`
2. Kích hoạt plugin trong WordPress Admin > Plugins
3. Plugin sẽ tự động đăng ký element với UX Builder

## Sử dụng

### Với UX Builder

1. Mở trang/bài viết bằng UX Builder
2. Tìm element "VN Custom Menu" trong danh sách Content
3. Kéo thả element vào vị trí mong muốn
4. Cấu hình:
   - **Chọn Menu**: Chọn menu từ dropdown
   - **CSS Class**: Thêm class tùy chỉnh (tùy chọn)
   - **AJAX Menu**: Bật để sử dụng AJAX Page Loader
   - **Content Container**: CSS selector để tải nội dung (mặc định: `.curriculum-description`)
   - **Hero Container**: CSS selector cho hero section (mặc định: `.northern-hero`)
   - **Tùy chọn Responsive**:
     - Ẩn trên Mobile
     - Ẩn trên Tablet
     - Ẩn trên Desktop

### Với Shortcode

```php
[vn_custom_menu menu="main-menu" class="curriculum-menu" enable_ajax_loader="true"]
```

**Parameters:**
- `menu` (required): ID, slug hoặc tên menu. Menu không tồn tại → không render gì.
- `class` (optional): CSS class tùy chỉnh (nhiều class cách nhau bởi khoảng trắng). Thêm class `ajax-menu` tương đương `enable_ajax_loader="true"`.
- `enable_ajax_loader` (optional): true/false - Bật AJAX Page Loader
- `content_selector` (optional): CSS selector vùng nội dung (mặc định `.curriculum-description .col-inner`)
- `hero_selector` (optional): CSS selector hero section (mặc định `.northern-hero`)
- `show_nav_buttons` (optional): true/false - Hiện nút prev/next, menu cuộn ngang
- `columns`, `columns__md`, `columns__sm` (optional): Số cột desktop / tablet / mobile khi bật nav buttons
- `hide_on_mobile`, `hide_on_tablet`, `hide_on_desktop` (optional): true/false

**Ví dụ:**

```php
// Menu cơ bản
[vn_custom_menu menu="main-menu"]

// Menu AJAX dạng slider 2 cột (1 cột trên mobile)
[vn_custom_menu menu="curriculum-menu" class="curriculum-menu ajax-menu" show_nav_buttons="true" columns="2" columns__sm="1"]

// Menu AJAX với custom containers
[vn_custom_menu menu="my-menu" enable_ajax_loader="true" content_selector=".my-content" hero_selector=".my-hero"]

// Menu ẩn trên mobile
[vn_custom_menu menu="desktop-menu" hide_on_mobile="true"]
```

## AJAX Page Loader

### Cách hoạt động

1. Khi user click vào menu link hoặc link trong nội dung:
   - Kiểm tra link có phải cùng page với hash không
   - Nếu đúng, lấy hash path (ví dụ: `#chuong-trinh/toan-hoc`)
   - Gửi AJAX request để lấy nội dung từ page path
   - Cập nhật nội dung với hiệu ứng fade
   - Cập nhật browser URL với History API

2. Cache:
   - Nội dung được cache trong session
   - Click lại link đã cache sẽ lấy từ cache ngay lập tức

### Link Format

Menu link cần có format:
```
https://your-site.com/page-slug/#path/to/content
```

Trong đó:
- `page-slug` là slug của trang hiện tại
- `#path/to/content` là đường dẫn đến page cần load nội dung

### CSS Classes

- `.ajax-menu` - Đánh dấu menu sử dụng AJAX (tự động thêm khi ajax="true")
- `.ajax-fade-transition` - Container có hiệu ứng fade
- `.ajax-fade-out` - Class thêm khi đang fade out
- `.ajax-fade-in` - Class thêm khi đang fade in
- `.ajax-hero-fade-out` - Class cho hero fade effect

## Tùy chỉnh CSS

Plugin đã bao gồm CSS đầy đủ cho menu và AJAX animations. Để tùy chỉnh thêm:

```scss
// Tùy chỉnh menu
.vn-custom-menu-wrapper {
    .vn-menu-list {
        // Custom styles
    }
}

// Tùy chỉnh AJAX animations
.ajax-fade-transition {
    transition-duration: 0.5s; // Thay đổi thời gian animation
}

// Tùy chỉnh curriculum menu
.curriculum-menu {
    --height-menu: 10rem; // Thay đổi chiều cao menu
    --brand-primary: #your-color;
}
```

## CSS Classes có sẵn

### Menu Classes
- `.vn-custom-menu-wrapper` - Container chính
- `.vn-custom-menu` - Nav element
- `.vn-menu-list` - UL menu list
- `.sub-menu` - Submenu
- `.current-menu-item` - Menu item hiện tại
- `.current-menu-ancestor` - Parent của menu item hiện tại
- `.menu-item-has-children` - Menu item có submenu

### Curriculum Menu Classes
- `.curriculum-menu` - Style đặc biệt cho curriculum
- `.camp-menu` - Variant cho camp menu

### AJAX Classes
- `.ajax-menu` - Đánh dấu menu AJAX
- `.ajax-fade-transition` - Container có hiệu ứng fade
- `.ajax-fade-out` - Fade out animation
- `.ajax-fade-in` - Fade in animation

### Responsive Classes
- `.hide-for-small` - Ẩn trên mobile
- `.hide-for-medium` - Ẩn trên tablet
- `.hide-for-large` - Ẩn trên desktop

## Responsive Breakpoints

- **Mobile**: < 550px
- **Tablet**: 550px - 849px
- **Desktop**: ≥ 850px

## Yêu cầu

- WordPress 5.0 trở lên
- PHP 7.4 trở lên
- Flatsome theme (cho UX Builder)
- jQuery (được WordPress tự động load)

## Security Features

- WordPress nonce verification cho AJAX requests
- Input sanitization với `sanitize_text_field()`
- Output escaping với `esc_html()`, `esc_attr()`, `esc_url()`
- Direct file access prevention
- **[v2.1.0]** Base64 encoding để bypass ModSecurity rules
- **[v2.1.0]** Security headers (X-Content-Type-Options, X-Frame-Options)

## 🛡️ Hosting Compatibility

### SiteGround Hosting
Plugin tự động xử lý ModSecurity rules của SiteGround:
- Base64 encoding cho page paths trong AJAX requests
- Enhanced error logging cho debugging
- Fallback mechanism khi AJAX bị chặn

**Gặp lỗi 403?** Nonce hết hạn do cache sẽ được tự refresh; nếu vẫn lỗi, kiểm tra ModSecurity/WAF của hosting.

## Tác giả

**VN**  
Website: [https://wpmasterynow.com/](https://wpmasterynow.com/)

## Hỗ trợ

Nếu bạn gặp vấn đề hoặc có câu hỏi:
1. Enable WP_DEBUG để xem error logs
2. Kiểm tra browser console (DevTools F12)
3. Liên hệ qua website

## Changelog

### 2.3.0 - 2026-09-23
- **SECURITY:** AJAX endpoint chỉ trả trang/bài đã publish, không có mật khẩu (trước đây `get_page_by_path()` trả cả draft/private/trash)
- **SECURITY:** Error message render bằng textContent; hash URL được escape khi dùng trong selector
- **FIXED:** Race condition hiển thị "Đang tải..." đè lên nội dung khi response nhanh
- **FIXED:** Nội dung đã cache vẫn gửi AJAX + pushState 2 lần
- **FIXED:** `Flatsome.plugin()` gọi sai (ghi đè `$.fn.accordion`) → dùng `Flatsome.attach()`
- **FIXED:** Click link submenu trong portal / back về trang gốc làm trống nội dung / không retry được sau lỗi
- **FIXED:** Menu không tồn tại bị WordPress fallback sang menu khác
- **PERF:** JS chỉ load khi shortcode render; page-loader chỉ load khi có `ajax-menu`; event delegation thay cho gắn listener từng link + MutationObserver
- **REFACTOR:** CSS columns dùng CSS variables (giảm ~250 dòng); bỏ code chết (examples.php, getters, flush_rewrite_rules, data-menu-selector, header thừa)

### 2.1.0 - 2026-01-02
- **FIXED:** Lỗi 403 Forbidden trên SiteGround hosting
- Thêm base64 encoding cho page paths để bypass ModSecurity
- Enhanced error logging với detailed debug info
- Thêm security headers (X-Content-Type-Options, X-Frame-Options)
- Better error messages hiển thị cho users
- Fallback mechanism khi AJAX request bị chặn
- Tạo comprehensive troubleshooting guide
- Backward compatibility với non-encoded requests

### 2.0.0 - 2025-01-xx
- Tái cấu trúc plugin với OOP pattern
- Thêm AJAX Page Loader với content caching
- Thêm History API support (back/forward navigation)
- Tích hợp Flatsome Accordion/Tabs reinitialize
- Thêm curriculum-menu styles
- Thêm fade animations cho AJAX transitions
- Cải thiện security với nonce verification
- Modular class structure

### 1.0.0 - 2025-11-04
- Phiên bản đầu tiên
- Tích hợp UX Builder element
- Hỗ trợ responsive
- Shortcode với đầy đủ tùy chọn
