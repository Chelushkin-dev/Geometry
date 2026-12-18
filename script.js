(function () {
  // ===== Тема: применить сохранённую или системную =====
  var STORAGE_KEY = 'geometry-theme';
  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    document.querySelectorAll('.theme-toggle, .theme-toggle-standalone').forEach(function (btn) {
      btn.textContent = theme === 'dark' ? '☀ Светлая' : '🌙 Тёмная';
      btn.setAttribute('aria-label',
        theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    });
  }

  var initial;
  if (saved === 'dark' || saved === 'light') {
    initial = saved;
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    initial = 'dark';
  } else {
    initial = 'light';
  }
  applyTheme(initial);

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      var manual = null;
      try { manual = localStorage.getItem(STORAGE_KEY); } catch (err) {}
      if (!manual) applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  // ===== Всё остальное после DOM =====
  document.addEventListener('DOMContentLoaded', function () {
    // Кнопки «Развернуть/Свернуть всё»
    var expandBtn = document.getElementById('toc-expand');
    var collapseBtn = document.getElementById('toc-collapse');
    if (expandBtn) {
      expandBtn.addEventListener('click', function () {
        document.querySelectorAll('.toc details').forEach(function (d) { d.open = true; });
      });
    }
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        document.querySelectorAll('.toc details').forEach(function (d) { d.open = false; });
      });
    }

    // Подсветка активного пункта
    var path = decodeURIComponent(location.pathname.split('/').pop()) || 'index.html';
    document.querySelectorAll('.chapter-nav a').forEach(function (a) {
      if (a.getAttribute('href') === path) {
        a.classList.add('active');
      }
    });

    // Переключатели темы
    document.querySelectorAll('.theme-toggle, .theme-toggle-standalone').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        var next = isDark ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
      });
    });

    var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current);

    // =========================================================
    // ЛАЙТБОКС ДЛЯ ИЗОБРАЖЕНИЙ (SVG и IMG)
    // =========================================================

    // Создаём модальное окно один раз
    var modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Просмотр изображения');
    modal.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Закрыть">✕</button>' +
      '<button type="button" class="lightbox-open" aria-label="Открыть в новой вкладке">↗</button>' +
      '<div class="lightbox-stage">' +
        '<div class="lightbox-content"></div>' +
      '</div>';
    document.body.appendChild(modal);

    var stage = modal.querySelector('.lightbox-stage');
    var content = modal.querySelector('.lightbox-content');
    var closeBtn = modal.querySelector('.lightbox-close');
    var openBtn = modal.querySelector('.lightbox-open');
    var lastFocused = null;
    var openImgSrc = null;

    function lockScroll(lock) {
      document.documentElement.style.overflow = lock ? 'hidden' : '';
      document.body.style.overflow = lock ? 'hidden' : '';
    }

    function openLightbox(sourceEl) {
      lastFocused = document.activeElement;
      content.innerHTML = '';
      openImgSrc = null;

      if (sourceEl.tagName.toLowerCase() === 'svg') {
        // Клонируем SVG, убираем ограничения размеров и задаём адаптивный размер
        var clone = sourceEl.cloneNode(true);
        clone.removeAttribute('width');
        clone.removeAttribute('height');
        clone.classList.add('lightbox-svg');
        clone.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        content.appendChild(clone);
        openBtn.style.display = 'none';
      } else {
        // IMG
        var img = document.createElement('img');
        img.src = sourceEl.currentSrc || sourceEl.src;
        img.alt = sourceEl.alt || '';
        img.className = 'lightbox-img';
        content.appendChild(img);
        openImgSrc = img.src;
        openBtn.style.display = '';
      }

      modal.classList.add('is-open');
      lockScroll(true);
      closeBtn.focus();
    }

    function closeLightbox() {
      modal.classList.remove('is-open');
      content.innerHTML = '';
      lockScroll(false);
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    // Клик по SVG/IMG внутри .fig-right
    document.querySelectorAll('.fig-right svg, .fig-right img').forEach(function (el) {
      el.classList.add('zoomable');
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Открыть изображение на весь экран');

      el.addEventListener('click', function (e) {
        e.preventDefault();
        openLightbox(el);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(el);
        }
      });
    });

    closeBtn.addEventListener('click', closeLightbox);

    openBtn.addEventListener('click', function () {
      if (openImgSrc) window.open(openImgSrc, '_blank', 'noopener');
    });

    // Клик по фону (не по картинке) — закрыть
    stage.addEventListener('click', function (e) {
      if (e.target === stage || e.target === content) {
        closeLightbox();
      }
    });

    // Esc — закрыть
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeLightbox();
      }
    });

    // Свайп вниз на мобильном — закрыть
    var touchStartY = null;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    stage.addEventListener('touchend', function (e) {
      if (touchStartY === null) return;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (dy > 100) {
        closeLightbox();
      }
      touchStartY = null;
    }, { passive: true });
  });
})();