# VN Custom Menu Element

A WordPress plugin that places any navigation menu inside page content, for sites built with the [Flatsome](https://uxthemes.com/) theme and its UX Builder. It can also load the linked pages into the current page without a full reload.

## Features

- **VN Custom Menu** element in UX Builder, and a `[vn_custom_menu]` shortcode.
- Works with any menu created under **Appearance > Menus**.
- Optional previous and next buttons that turn the menu into a horizontal scroller, with separate column counts for desktop, tablet and mobile.
- Options to hide the menu on mobile, tablet or desktop.
- Optional AJAX page loader:
  - Loads the content of a page into a container you choose.
  - Updates the hero image and title, the document title and the URL. The browser's Back and Forward buttons work.
  - Keeps loaded content in memory until the visitor leaves the page.
  - Runs Flatsome's scripts again on the loaded content, so accordions, tabs and sliders work.
  - Requests a new nonce and retries once when a cached page contains an expired one.
  - Returns only published pages that are not password protected.
- Scripts load only on pages that show a menu. The page loader script loads only when an AJAX menu is present.

## Requirements

- WordPress 5.0 or later
- PHP 7.4 or later
- Flatsome, for the UX Builder element. The shortcode is registered with any theme.

## Installation

1. Download this repository and place it in `wp-content/plugins/vn-custom-menu-element`.
2. Activate **VN Custom Menu Element** from the Plugins screen.

## Usage

### UX Builder

1. Open a page in UX Builder and add the **VN Custom Menu** element from the **Content** category.
2. Choose a menu and set the options.

The labels in the element panel are in Vietnamese. The plugin has no translation files yet.

### Shortcode

```
[vn_custom_menu menu="main-menu"]
```

A three-column scroller that shows one column on mobile:

```
[vn_custom_menu menu="main-menu" show_nav_buttons="true" columns="3" columns__sm="1"]
```

| Attribute | Default | Description |
| --- | --- | --- |
| `menu` | | Menu ID, slug or name. Required. Nothing is shown if the menu does not exist. |
| `class` | | Extra CSS classes, separated by spaces. |
| `show_nav_buttons` | `false` | Show previous and next buttons and scroll the menu horizontally. |
| `columns` | `4` | Columns on desktop, from 850px. Used when `show_nav_buttons` is on. |
| `columns__md` | same as `columns` | Columns on tablet, 700px to 849px. |
| `columns__sm` | same as `columns__md` | Columns on mobile, up to 699px. A value of 2 becomes 1 below 460px. |
| `hide_on_mobile` | `false` | Hide the menu below 550px. |
| `hide_on_tablet` | `false` | Hide the menu on tablet. With Flatsome active, this hides it on every screen below 850px. |
| `hide_on_desktop` | `false` | Hide the menu from 850px. |
| `enable_ajax_loader` | `false` | Turn on the AJAX page loader. |
| `content_selector` | see below | CSS selector of the container that receives the loaded content. |
| `hero_selector` | see below | CSS selector of the hero section to update. |

The previous and next buttons have no icon by default, because the icon font they were designed for is not included. Set your own on `.vn-custom-menu-wrapper .fb-icon-arrow::before`.

### AJAX page loader

1. Place the menu on the page that will display the content, for example `/programs/`.
2. In the menu, add custom links in the form `#path/to/page`. On `/programs/`, the link `#science` loads the page `/programs/science/`. If that page does not exist, it loads `/science/`.
3. Turn on the loader and point it to your own containers:

```
[vn_custom_menu menu="programs" enable_ajax_loader="true" content_selector=".my-content" hero_selector=".my-hero"]
```

Good to know:

- Always set `content_selector` and `hero_selector`. The built-in defaults match one specific page layout.
- The loader updates the first image and the `.title h1` heading inside the hero section.
- Going back to the page's original content does not restore the hero image and title.
- Paths can contain only letters, numbers, hyphens and slashes.
- One AJAX menu per page is supported. If there are more, only the first one is used.
- Links with a full URL open normally.
- Links inside an element with the class `curriculum-description` that point to a hash on the current page also use the loader.
- Submenus open on click only when `show_nav_buttons` is on.

### For developers

- `vn_menu_get_custom_content` (PHP filter): return content for a path that does not match a page. It receives `null`, the requested path and the current page path. Return an array with `content`, `title` and `featured_img`.
- `vnMenu:pageContentLoaded` (jQuery event on `document`): fires after content is loaded and receives the response data.

## Changelog

### 2.3.0

- Security: the page loader returns only published content that is not password protected. Updating from an earlier version is recommended.
- Load scripts only on pages that show a menu.
- Show nothing when the selected menu does not exist, instead of another menu.
- Fix the loading message covering content that loaded quickly.
- Fix duplicate requests and history entries for content that was already loaded.
- Fix submenu links, returning to the original content with the Back button, and retrying after an error.

### 2.2.0

- Display second-level submenus outside the scrolling area so that they are not cut off.
- Request a new nonce and retry when a cached page contains an expired one.

### 2.1.0

- Encode the page path in AJAX requests to avoid 403 errors from ModSecurity rules.

### 2.0.0

- Add the AJAX page loader, content caching and browser history support.

### 1.0.0

- Initial release.

## Author

Hoang Nam (https://github.com/vannamhh)

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).
