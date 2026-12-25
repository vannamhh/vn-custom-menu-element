/**
 * VN Custom Menu Navigation
 * - Horizontal scrolling cho menu có nút điều hướng
 * - Accordion submenu bằng click + DOM portal cho submenu cấp 2
 *
 * @package VN_Custom_Menu_Element
 * @author Hoang Nam
 * @version 2.3.0
 */

(function () {
  "use strict";

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  // ============================================
  // Horizontal scroll navigation
  // ============================================
  function initMenuNavigation() {
    document.querySelectorAll(".vn-custom-menu-wrapper").forEach(function (wrapper) {
      const viewport = wrapper.querySelector(".vn-menu-viewport");
      const prevBtn = wrapper.querySelector(".vn-prev");
      const nextBtn = wrapper.querySelector(".vn-next");

      if (!viewport || !prevBtn || !nextBtn) {
        return;
      }

      function scrollMenu(direction) {
        const firstItem = viewport.querySelector("li");
        const list = viewport.querySelector(".vn-menu-list");
        if (!firstItem || !list) {
          return;
        }

        // Chiều rộng item + gap.
        const gap = parseInt(window.getComputedStyle(list).gap, 10) || 0;
        const scrollAmount = firstItem.offsetWidth + gap;

        viewport.scrollBy({
          left: direction === "next" ? scrollAmount : -scrollAmount,
          behavior: "smooth",
        });
      }

      function updateButtonStates() {
        const isAtStart = viewport.scrollLeft <= 0;
        const isAtEnd = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;

        prevBtn.disabled = isAtStart;
        nextBtn.disabled = isAtEnd;
        prevBtn.classList.toggle("disabled", isAtStart);
        nextBtn.classList.toggle("disabled", isAtEnd);
      }

      function checkScrollNeeded() {
        const display = viewport.scrollWidth > viewport.clientWidth ? "" : "none";

        prevBtn.style.display = display;
        nextBtn.style.display = display;
        updateButtonStates();
      }

      prevBtn.addEventListener("click", function () {
        scrollMenu("prev");
      });
      nextBtn.addEventListener("click", function () {
        scrollMenu("next");
      });

      viewport.addEventListener("scroll", updateButtonStates, { passive: true });
      window.addEventListener("resize", checkScrollNeeded, { passive: true });

      checkScrollNeeded();
    });
  }

  // ============================================
  // Submenu accordion + DOM Portal (Level 2)
  // ============================================
  function initSubmenus() {
    const menuItems = document.querySelectorAll(".vn-menu-list li");
    if (!menuItems.length) {
      return;
    }

    const portal = document.createElement("div");
    portal.id = "vn-submenu-portal";
    portal.className = "curriculum-menu";
    document.body.appendChild(portal);

    /**
     * Đóng mọi submenu bên trong element và reset icon "+".
     */
    function closeSubmenusIn(el) {
      el.querySelectorAll(".sub-menu").forEach(function (sub) {
        sub.classList.remove("is-open");
      });
      el.querySelectorAll(".toggle-icon").forEach(function (icon) {
        icon.textContent = "+";
      });
    }

    /**
     * Di chuyển submenu Level 2 vào portal container trên body.
     * Dùng position: absolute theo body để tránh bị cắt bởi overflow.
     *
     * Lưu ý: page-loader.js dựa vào subMenu._topLevelItem để nhận diện link
     * trong portal thuộc ajax menu nào.
     */
    function moveToPortal(parentLi, subMenu) {
      const placeholder = document.createComment("portal-placeholder");
      subMenu._placeholder = placeholder;
      subMenu._topLevelItem = parentLi;
      parentLi._portaledSubmenu = subMenu;
      parentLi.insertBefore(placeholder, subMenu);

      const rect = parentLi.getBoundingClientRect();
      // Boundary check: không tràn phải màn hình.
      const maxLeft = document.documentElement.clientWidth - rect.width;
      const left = Math.max(0, Math.min(rect.left, maxLeft));

      subMenu.style.position = "absolute";
      subMenu.style.top = rect.bottom + window.scrollY + "px";
      subMenu.style.left = left + window.scrollX + "px";
      subMenu.style.width = rect.width + "px";
      subMenu.style.zIndex = "99";
      subMenu.classList.add("vn-menu-list");

      portal.appendChild(subMenu);
    }

    /**
     * Trả submenu từ portal về vị trí gốc trong DOM.
     * Xóa sạch inline styles và references.
     */
    function returnFromPortal(subMenu) {
      const placeholder = subMenu && subMenu._placeholder;
      const parentNode = placeholder && placeholder.parentNode;
      if (!parentNode) {
        return;
      }

      parentNode.insertBefore(subMenu, placeholder);
      parentNode.removeChild(placeholder);

      delete subMenu._placeholder;
      delete subMenu._topLevelItem;
      if (parentNode._portaledSubmenu === subMenu) {
        delete parentNode._portaledSubmenu;
      }
      subMenu.classList.remove("vn-menu-list");
      subMenu.style.cssText = "";
    }

    /**
     * Đóng tất cả Level 2 submenus và trả portal về DOM gốc.
     */
    function closeAllLevel2Menus() {
      portal.querySelectorAll(":scope > .sub-menu").forEach(function (sub) {
        closeSubmenusIn(sub);
        sub.classList.remove("is-open");
        returnFromPortal(sub);
      });
      document.querySelectorAll(".curriculum-menu .vn-menu-list > li.active").forEach(function (el) {
        el.classList.remove("active");
      });
    }

    /**
     * Đóng một top-level item (trả portal, bỏ active, đóng submenu con).
     */
    function closeTopLevelItem(item) {
      if (item._portaledSubmenu) {
        returnFromPortal(item._portaledSubmenu);
      }
      item.classList.remove("active");
      closeSubmenusIn(item);
    }

    function handleItemClick(e) {
      // Ngăn click nổi bọt lên li cha / document.
      e.stopPropagation();

      // Submenu trực tiếp (fallback khi submenu đang ở portal).
      const subMenu = this.querySelector(":scope > .sub-menu") || this._portaledSubmenu || null;
      const icon = this.querySelector(":scope > .toggle-icon");

      // Top-level item: .vn-menu-viewport prefix để chỉ match items gốc, không
      // match items trong portal (portal'd submenu cũng có class .vn-menu-list).
      const parentSub = this.closest(".sub-menu");
      const topLevelItem =
        this.closest(".vn-menu-viewport .vn-menu-list > li") ||
        (parentSub && parentSub._topLevelItem) ||
        null;
      if (!topLevelItem) {
        return;
      }

      const isCurrentlyActive = topLevelItem.classList.contains("active");
      const isSubMenuOpen = subMenu && subMenu.classList.contains("is-open");

      // Đóng tất cả top-level siblings khác.
      topLevelItem.parentElement.querySelectorAll(":scope > li").forEach(function (sibling) {
        if (sibling !== topLevelItem) {
          closeTopLevelItem(sibling);
        }
      });

      // Click lại top-level item đang active -> đóng.
      if (isCurrentlyActive && topLevelItem === this) {
        closeTopLevelItem(topLevelItem);
        return;
      }

      topLevelItem.classList.add("active");

      if (!subMenu) {
        // Link giả (#) -> không chuyển trang.
        const link = this.querySelector(":scope > a");
        const href = link && link.getAttribute("href");
        if (!href || href === "#") {
          e.preventDefault();
        }
        return;
      }

      // Đóng các submenu cùng cấp.
      const self = this;
      this.parentElement.querySelectorAll(":scope > li.menu-item-has-children").forEach(function (sibling) {
        if (sibling !== self) {
          closeSubmenusIn(sibling);
        }
      });

      if (isSubMenuOpen) {
        if (subMenu._placeholder) {
          returnFromPortal(subMenu);
        }
        subMenu.classList.remove("is-open");
        closeSubmenusIn(subMenu);
        if (icon) {
          icon.textContent = "+";
        }
        return;
      }

      subMenu.classList.add("is-open");
      // Portal CHỈ cho Level 2 (con trực tiếp của top-level li trong viewport gốc).
      if (subMenu.parentElement === topLevelItem && topLevelItem.closest(".vn-menu-viewport")) {
        moveToPortal(topLevelItem, subMenu);
      }
      if (icon) {
        icon.textContent = "-";
      }
    }

    menuItems.forEach(function (item) {
      item.addEventListener("click", handleItemClick);
    });

    // Click ra ngoài menu (kể cả portal) -> đóng tất cả.
    document.addEventListener("click", function (e) {
      if (e.target.closest(".vn-menu-list li, #vn-submenu-portal li")) {
        return;
      }

      closeAllLevel2Menus();
      document.querySelectorAll(".sub-menu.is-open").forEach(function (el) {
        el.classList.remove("is-open");
      });
      document.querySelectorAll(".toggle-icon").forEach(function (el) {
        el.textContent = "+";
      });
      document.querySelectorAll(".vn-menu-list > li.active").forEach(function (el) {
        el.classList.remove("active");
      });
    });

    // Đóng portal khi môi trường thay đổi.
    window.addEventListener("resize", closeAllLevel2Menus, { passive: true });
    document.querySelectorAll(".vn-menu-viewport").forEach(function (vp) {
      vp.addEventListener("scroll", closeAllLevel2Menus, { passive: true });
    });
  }

  onReady(function () {
    initMenuNavigation();
    initSubmenus();
  });
})();
