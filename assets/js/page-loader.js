/**
 * VN Menu Page Loader - Load page content via AJAX
 *
 * @package VN_Custom_Menu_Element
 * @author Hoang Nam
 * @version 2.3.0
 *
 * HƯỚNG DẪN:
 * - Link hash (#dai-hoc/nghe-thuat) -> Load content via AJAX
 * - Link full URL -> Chuyển trang bình thường
 */

(function ($) {
    'use strict';

    // Exit early if localized data is not available.
    if (typeof vnMenuPageLoader === 'undefined') {
        return;
    }

    var config = vnMenuPageLoader;
    var i18n = config.i18n || {};

    // Giữ đồng bộ với VN_Menu_Ajax_Handler::PATH_PATTERN.
    var PATH_PATTERN = /^[a-z0-9-]+(\/[a-z0-9-]+)*$/i;

    var FADE_OUT_MS = 300;
    var FADE_IN_MS = 400;
    var REINIT_DELAY_MS = 100;
    var AUTO_CLOSE_DELAY_MS = 1800;
    var EXPANDABLE_INITIAL_SHOW = 10;

    // Vùng chứa các link nội dung có thể load bằng AJAX.
    var CONTENT_LINK_SCOPE = '.curriculum-description';

    // Selectors - content/hero có thể override từ data attributes.
    var menuSelector = '.ajax-menu';
    var contentSelector = '.curriculum-description .col-inner';
    var heroSelector = '.northern-hero';

    // Cache nội dung (key là pathname + pagePath).
    var contentCache = {};

    var currentPath = null;
    var currentPagePathname = null;
    var isLoading = false;
    var initialContent = null;
    var initialTitle = document.title;

    /* ------------------------------------------------------------------
     * Helpers
     * ------------------------------------------------------------------ */

    function isValidPath(path) {
        return typeof path === 'string' && PATH_PATTERN.test(path);
    }

    function getCacheKey(pagePath) {
        return window.location.pathname + '|' + pagePath;
    }

    function getMenu() {
        return document.querySelector(menuSelector);
    }

    function wait(ms) {
        var dfd = $.Deferred();
        setTimeout(dfd.resolve, ms);
        return dfd.promise();
    }

    /**
     * Lấy text thuần từ chuỗi HTML (DOMParser không thực thi script/onerror).
     */
    function htmlToText(html) {
        return new DOMParser().parseFromString(String(html), 'text/html').body.textContent || '';
    }

    /**
     * Các vùng chứa link của ajax menu (menu + portal submenu cấp 2).
     */
    function getMenuRoots() {
        return [getMenu(), document.getElementById('vn-submenu-portal')].filter(Boolean);
    }

    /**
     * Tìm link trong menu theo hash (an toàn với ký tự đặc biệt trong selector).
     */
    function findMenuLink(hash) {
        var selector = 'a[href="' + CSS.escape(hash) + '"]';
        var roots = getMenuRoots();

        for (var i = 0; i < roots.length; i++) {
            var link = roots[i].querySelector(selector);
            if (link) {
                return link;
            }
        }
        return null;
    }

    /**
     * Link có thuộc ajax menu không (kể cả submenu cấp 2 đã bị
     * menu-navigation.js chuyển sang #vn-submenu-portal).
     */
    function isAjaxMenuLink(link) {
        var menu = getMenu();
        if (!menu) {
            return false;
        }
        if (menu.contains(link)) {
            return true;
        }
        var portalSub = link.closest('#vn-submenu-portal > .sub-menu');
        return !!(portalSub && portalSub._topLevelItem && menu.contains(portalSub._topLevelItem));
    }

    /**
     * Kiểm tra 2 URLs có cùng page không
     */
    function isSamePage(url1, url2) {
        try {
            var urlObj1 = new URL(url1, window.location.origin);
            var urlObj2 = new URL(url2, window.location.origin);

            return urlObj1.origin === urlObj2.origin &&
                urlObj1.pathname === urlObj2.pathname;
        } catch (e) {
            return false;
        }
    }

    /**
     * Cập nhật active class cho menu link (null = bỏ active).
     */
    function setActiveMenuLink(pagePath) {
        getMenuRoots().forEach(function (root) {
            root.querySelectorAll('a.active').forEach(function (a) {
                a.classList.remove('active');
            });
        });

        var activeLink = pagePath ? findMenuLink('#' + pagePath) : null;
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    /* ------------------------------------------------------------------
     * AJAX
     * ------------------------------------------------------------------ */

    /**
     * Kiểm tra phản hồi 403 có phải do nonce hết hạn không.
     */
    function isInvalidNonceError(xhr) {
        var json = xhr && xhr.responseJSON;

        if (!json && xhr && xhr.responseText) {
            try {
                json = JSON.parse(xhr.responseText);
            } catch (e) {
                return false;
            }
        }

        return !!(json && json.data && json.data.code === 'invalid_nonce');
    }

    /**
     * Lấy nonce mới từ admin-ajax.php (không bị cache) và cập nhật vào config.
     *
     * @return {Promise}
     */
    function refreshNonce() {
        return $.post(config.ajaxUrl, { action: 'vn_menu_get_nonce' }).then(function (response) {
            if (response && response.success && response.data && response.data.nonce) {
                config.nonce = response.data.nonce;
                return;
            }
            return $.Deferred().reject().promise();
        });
    }

    /**
     * Gửi AJAX request lấy nội dung trang.
     * Tự refresh nonce + retry 1 lần nếu nonce hết hạn (trang bị cache).
     *
     * @param {string}  pagePath   - Đường dẫn trang (đã validate)
     * @param {boolean} allowRetry - Cho phép retry khi gặp invalid_nonce
     * @return {Promise} resolve(data) | reject({xhr, message})
     */
    function fetchContent(pagePath, allowRetry) {
        var dfd = $.Deferred();

        $.ajax({
            url: config.ajaxUrl,
            type: 'POST',
            dataType: 'json',
            data: {
                action: 'vn_menu_load_page_content',
                // Encode base64 để bypass ModSecurity rules trên SiteGround.
                page_path: btoa(pagePath),
                current_page: window.location.pathname,
                nonce: config.nonce
            }
        }).done(function (response) {
            if (response && response.success && response.data && response.data.content) {
                dfd.resolve(response.data);
            } else {
                dfd.reject({ message: response && response.data && response.data.message });
            }
        }).fail(function (xhr) {
            if (allowRetry && xhr.status === 403 && isInvalidNonceError(xhr)) {
                refreshNonce()
                    .done(function () {
                        fetchContent(pagePath, false).then(dfd.resolve, dfd.reject);
                    })
                    .fail(function () {
                        dfd.reject({ xhr: xhr });
                    });
                return;
            }

            var json = xhr.responseJSON;
            dfd.reject({ xhr: xhr, message: json && json.data && json.data.message });
        });

        return dfd.promise();
    }

    /* ------------------------------------------------------------------
     * Render
     * ------------------------------------------------------------------ */

    /**
     * Load page content via AJAX
     *
     * @param {string} pagePath    - Đường dẫn trang (ví dụ: "dai-hoc/nghe-thuat")
     * @param {string} historyMode - 'push' (mặc định) | 'replace' | 'none'
     */
    function loadPageContent(pagePath, historyMode) {
        var pathname = window.location.pathname;

        if (!isValidPath(pagePath) || isLoading || (currentPath === pagePath && currentPagePathname === pathname)) {
            return;
        }

        var targetContainer = document.querySelector(contentSelector);
        if (!targetContainer) {
            return;
        }

        isLoading = true;
        currentPath = pagePath;
        currentPagePathname = pathname;

        setActiveMenuLink(pagePath);

        // Fade-out container và hero.
        var heroSection = document.querySelector(heroSelector);
        targetContainer.classList.add('ajax-fade-out');
        if (heroSection) {
            heroSection.classList.add('ajax-hero-fade-out');
        }

        var cacheKey = getCacheKey(pagePath);
        var request = contentCache[cacheKey]
            ? $.Deferred().resolve(contentCache[cacheKey]).promise()
            : fetchContent(pagePath, true).done(function (data) {
                contentCache[cacheKey] = data;
            });
        var fadeOut = wait(FADE_OUT_MS);

        // Request chậm hơn animation -> hiện loading indicator.
        fadeOut.done(function () {
            if (request.state() === 'pending') {
                showLoading(targetContainer);
            }
        });

        // Chỉ render khi cả animation fade-out lẫn request đều xong.
        $.when(request, fadeOut)
            .done(function (data) {
                renderContent(data, pagePath, targetContainer, heroSection, historyMode || 'push');
            })
            .fail(function (error) {
                // Cho phép click lại để thử lần nữa.
                currentPath = null;
                renderError(error || {}, pagePath, targetContainer, heroSection);
            })
            .always(function () {
                isLoading = false;
            });
    }

    function showLoading(targetContainer) {
        var box = document.createElement('div');
        box.className = 'vn-loading-content';
        box.innerHTML = '<i class="icon-spinner"></i> ';
        box.appendChild(document.createTextNode(i18n.loading || ''));

        targetContainer.innerHTML = '';
        targetContainer.appendChild(box);
        targetContainer.classList.remove('ajax-fade-out');
        targetContainer.classList.add('ajax-fade-in');
    }

    function renderContent(data, pagePath, targetContainer, heroSection, historyMode) {
        targetContainer.innerHTML = data.content || '';

        updateFeaturedImage(data.featured_img);
        updateHeroTitle(data.title);
        applyFadeInEffect(targetContainer, heroSection);
        updateUrlAndTitle(pagePath, data.title, historyMode);
        reinitFlatsomeComponents(targetContainer);

        $(document).trigger('vnMenu:pageContentLoaded', [data]);
    }

    /**
     * Hiển thị thông báo lỗi khi AJAX thất bại.
     */
    function renderError(error, pagePath, targetContainer, heroSection) {
        var xhr = error.xhr;

        if (window.console && console.error) {
            console.error('VN Menu AJAX Error:', {
                status: xhr && xhr.status,
                statusText: xhr && xhr.statusText,
                response: xhr && xhr.responseText,
                pagePath: pagePath
            });
        }

        var box = document.createElement('div');
        box.className = 'vn-error-content';

        var message = document.createElement('p');
        message.textContent = error.message || i18n.error || '';
        box.appendChild(message);

        // Lỗi 403 có thể do ModSecurity của hosting -> gợi ý tải lại trang.
        if (xhr && xhr.status === 403) {
            var note = document.createElement('small');
            var reload = document.createElement('a');

            reload.href = window.location.pathname + window.location.search;
            reload.textContent = i18n.reload || '';
            reload.addEventListener('click', function (e) {
                e.preventDefault();
                window.location.reload();
            });

            note.appendChild(document.createTextNode((i18n.hostError || '') + ' '));
            note.appendChild(reload);

            var p = document.createElement('p');
            p.appendChild(note);
            box.appendChild(p);
        }

        targetContainer.innerHTML = '';
        targetContainer.appendChild(box);
        applyFadeInEffect(targetContainer, heroSection);
    }

    /**
     * Áp dụng fade-in effect cho content và hero section
     */
    function applyFadeInEffect(targetContainer, heroSection) {
        targetContainer.classList.remove('ajax-fade-out');
        if (heroSection) {
            heroSection.classList.remove('ajax-hero-fade-out');
        }

        targetContainer.classList.add('ajax-fade-in');

        setTimeout(function () {
            targetContainer.classList.remove('ajax-fade-in');
        }, FADE_IN_MS);
    }

    /**
     * Re-initialize Flatsome components sau khi load AJAX content
     */
    function reinitFlatsomeComponents(container) {
        var $container = $(container);

        setTimeout(function () {
            if (typeof Flatsome !== 'undefined' && typeof Flatsome.attach === 'function') {
                // Chạy lại toàn bộ behaviors của Flatsome (accordion, tabs, lightbox, slider...).
                Flatsome.attach(container);
            } else {
                initFallbackAccordions($container);
                initFallbackTabs($container);
            }

            // Trigger lazy load images.
            if (typeof $.fn.lazyload !== 'undefined') {
                $container.find('img[data-src]').lazyload();
            }

            initExpandableAccordions($container);

            if (window.ExpandableContent && typeof window.ExpandableContent.refresh === 'function') {
                window.ExpandableContent.refresh();
            }

            // Trigger custom events.
            $(document).trigger('flatsome-init-after', [$container]);
            $container.trigger('flatsome-ready');
        }, REINIT_DELAY_MS);
    }

    /**
     * Accordion fallback khi không có Flatsome.attach.
     */
    function initFallbackAccordions($container) {
        $container.find('.accordion .accordion-title').off('click').on('click', function (e) {
            e.preventDefault();

            var $title = $(this);
            var $item = $title.parent('.accordion-item');
            var $parentAccordion = $item.closest('.accordion');

            if ($title.hasClass('active')) {
                $title.removeClass('active');
                $item.find('.accordion-inner').slideUp(200);
                return;
            }

            if (!$parentAccordion.hasClass('accordion-multiple')) {
                $parentAccordion.find('.accordion-title.active').each(function () {
                    $(this).removeClass('active').parent('.accordion-item').find('.accordion-inner').slideUp(200);
                });
            }

            $title.addClass('active');
            $item.find('.accordion-inner').slideDown(200);
        });
    }

    /**
     * Tabs fallback khi không có Flatsome.attach.
     */
    function initFallbackTabs($container) {
        $container.find('.tabbed-content').each(function () {
            var $tabs = $(this);

            $tabs.find('.nav-tabs a').off('click').on('click', function (e) {
                e.preventDefault();
                var $link = $(this);

                $link.parent().addClass('active').siblings().removeClass('active');
                $tabs.find('.tab-panels .panel').removeClass('active');
                $tabs.find($link.attr('href')).addClass('active');
            });
        });
    }

    /**
     * Re-initialize expandable accordions
     */
    function initExpandableAccordions($container) {
        $container.find('.expandable-accordion').each(function () {
            var $accordionGroup = $(this);

            if ($accordionGroup.data('expandable-initialized')) {
                return;
            }

            var $items = $accordionGroup.children('.accordion-item');

            if ($items.length <= EXPANDABLE_INITIAL_SHOW) {
                return;
            }

            var $hiddenItems = $items
                .slice(EXPANDABLE_INITIAL_SHOW)
                .wrapAll('<div class="hidden-accordion-items" style="display: none;"></div>')
                .parent();

            var $buttonWrapper = $(
                '<div class="wrapper-button"><button type="button" class="load-more-accordion"><span class="icon-plus"></span><span class="button-label"></span></button></div>'
            );
            var $label = $buttonWrapper.find('.button-label').text(i18n.showMore);

            $accordionGroup.after($buttonWrapper);

            $buttonWrapper.find('.load-more-accordion').on('click', function (e) {
                e.preventDefault();

                var isActive = $(this).toggleClass('active').hasClass('active');
                $label.text(isActive ? i18n.showLess : i18n.showMore);
                $hiddenItems.slideToggle();
            });

            $accordionGroup.data('expandable-initialized', true);
        });
    }

    /**
     * Cập nhật featured image
     */
    function updateFeaturedImage(imageUrl) {
        if (!imageUrl) {
            return;
        }

        var heroImg = document.querySelector(heroSelector + ' img');
        if (!heroImg) {
            return;
        }

        heroImg.src = imageUrl;

        if (heroImg.hasAttribute('srcset')) {
            heroImg.setAttribute('srcset', imageUrl);
        }

        if (heroImg.hasAttribute('data-src')) {
            heroImg.setAttribute('data-src', imageUrl);
        }
    }

    /**
     * Cập nhật tiêu đề hero.
     * Title là HTML từ get_the_title() nên gán trực tiếp (không decode thêm
     * một lần nữa - tránh biến "&lt;tag&gt;" thành thẻ HTML thật).
     */
    function updateHeroTitle(title) {
        if (!title) {
            return;
        }

        var heroTitle = document.querySelector(heroSelector + ' .title h1');
        if (heroTitle) {
            heroTitle.innerHTML = title;
        }
    }

    /**
     * Cập nhật URL và tiêu đề trang
     *
     * @param {string} path        - Hash path
     * @param {string} title       - Tiêu đề (HTML) từ server
     * @param {string} historyMode - 'push' | 'replace' | 'none'
     */
    function updateUrlAndTitle(path, title, historyMode) {
        var hash = '#' + path;
        var text = title ? htmlToText(title) : '';

        if (!text) {
            var link = findMenuLink(hash);
            text = link ? link.textContent.trim() : '';
        }

        if (text) {
            document.title = text;
        }

        if (historyMode === 'none') {
            return;
        }

        var newUrl = window.location.pathname + window.location.search + hash;
        var method = historyMode === 'replace' ? 'replaceState' : 'pushState';

        history[method]({ pagePath: path }, document.title, newUrl);
    }

    /* ------------------------------------------------------------------
     * Events
     * ------------------------------------------------------------------ */

    /**
     * Xử lý click (event delegation, capture phase để không bị chặn bởi
     * stopPropagation của menu-navigation.js).
     */
    function handleDocumentClick(e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
            return;
        }

        var link = e.target.closest ? e.target.closest('a[href]') : null;
        if (!link) {
            return;
        }

        var href = link.getAttribute('href');

        // Hash link trong ajax menu.
        if (isAjaxMenuLink(link)) {
            if (href.charAt(0) === '#' && isValidPath(href.substring(1))) {
                e.preventDefault();
                loadPageContent(href.substring(1));
            }
            return;
        }

        // Link trong nội dung trỏ về chính trang hiện tại với hash.
        if (!link.closest(CONTENT_LINK_SCOPE) || href.indexOf('#') === -1) {
            return;
        }

        var linkUrl;
        try {
            linkUrl = new URL(href, window.location.origin);
        } catch (err) {
            return;
        }

        if (!isSamePage(linkUrl.href, window.location.href) || linkUrl.hash.length <= 1) {
            return;
        }

        e.preventDefault();
        loadPageContent(linkUrl.hash.substring(1));
    }

    /**
     * Xử lý sự kiện Back/Forward
     */
    function handlePopState(event) {
        var state = event.state;

        if (state && state.pagePath) {
            loadPageContent(state.pagePath, 'none');
            return;
        }

        var hashPath = window.location.hash.substring(1);
        if (hashPath) {
            loadPageContent(hashPath, 'none');
            return;
        }

        // Quay về trạng thái ban đầu (không có hash) -> khôi phục nội dung gốc.
        var targetContainer = document.querySelector(contentSelector);
        if (targetContainer && initialContent !== null && !isLoading) {
            targetContainer.innerHTML = initialContent;
            reinitFlatsomeComponents(targetContainer);
        }

        document.title = initialTitle;

        currentPath = null;
        setActiveMenuLink(null);
    }

    /**
     * Xử lý khi hash thay đổi (người dùng sửa URL / link ngoài menu).
     */
    function handleHashChange() {
        var hashPath = window.location.hash.substring(1);

        if (hashPath) {
            loadPageContent(hashPath, 'replace');
        }
    }

    /**
     * Khởi tạo auto-close cho submenu
     */
    function initSubmenuAutoClose(menuContainer) {
        var closeTimeouts = new WeakMap();

        function clearCloseTimeout(menuItem) {
            if (closeTimeouts.has(menuItem)) {
                clearTimeout(closeTimeouts.get(menuItem));
                closeTimeouts.delete(menuItem);
            }
        }

        menuContainer.querySelectorAll('li.menu-item-has-children, li.has-dropdown').forEach(function (menuItem) {
            var submenu = menuItem.querySelector('ul.sub-menu, .nav-dropdown, ul.children');
            if (!submenu) {
                return;
            }

            menuItem.addEventListener('mouseleave', function () {
                var isOpen = menuItem.classList.contains('current-dropdown') ||
                    menuItem.classList.contains('active') ||
                    menuItem.classList.contains('open');

                if (!isOpen) {
                    return;
                }

                clearCloseTimeout(menuItem);

                closeTimeouts.set(menuItem, setTimeout(function () {
                    menuItem.classList.remove('current-dropdown', 'active', 'open', 'is-open');
                    submenu.style.display = '';
                    submenu.classList.remove('open', 'active', 'is-open');
                    closeTimeouts.delete(menuItem);
                }, AUTO_CLOSE_DELAY_MS));
            });

            menuItem.addEventListener('mouseenter', function () {
                clearCloseTimeout(menuItem);
            });
        });
    }

    /**
     * Khởi tạo page loader
     */
    function initPageLoader() {
        var menuContainer = getMenu();
        if (!menuContainer) {
            return;
        }

        // Initialize selectors from data attributes.
        if (menuContainer.dataset.contentSelector) {
            contentSelector = menuContainer.dataset.contentSelector;
        }
        if (menuContainer.dataset.heroSelector) {
            heroSelector = menuContainer.dataset.heroSelector;
        }

        var targetContainer = document.querySelector(contentSelector);
        if (targetContainer) {
            targetContainer.classList.add('ajax-fade-transition');
            initialContent = targetContainer.innerHTML;
        }

        document.addEventListener('click', handleDocumentClick, true);
        window.addEventListener('popstate', handlePopState);
        window.addEventListener('hashchange', handleHashChange);

        initSubmenuAutoClose(menuContainer);

        // Xử lý hash khi tải trang (replace để không tạo history entry trùng).
        var initialPath = window.location.hash.substring(1);
        if (initialPath) {
            loadPageContent(initialPath, 'replace');
        }
    }

    $(initPageLoader);

})(jQuery);
