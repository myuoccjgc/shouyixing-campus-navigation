/* 首义行 · Capacitor Android shell helpers (not loaded by the browser build). */
(function () {
  'use strict';

  var lastBack = 0;
  var backAttached = false;
  var toastTimer = null;

  function toast(message) {
    var el = document.getElementById('nativeToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nativeToast';
      el.setAttribute('role', 'status');
      el.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:28px', 'transform:translateX(-50%)',
        'z-index:99999', 'max-width:calc(100vw - 40px)', 'padding:11px 18px',
        'border-radius:999px', 'background:rgba(23,61,52,.95)', 'color:#f8f1df',
        'font:600 13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
        'letter-spacing:.02em', 'box-shadow:0 8px 24px rgba(16,45,39,.24)',
        'opacity:0', 'transition:opacity .18s ease', 'pointer-events:none'
      ].join(';');
      document.body.appendChild(el);
    }
    el.textContent = message;
    requestAnimationFrame(function () { el.style.opacity = '1'; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = '0'; }, 1800);
  }

  function handleBack() {
    var update = document.getElementById('appUpdateDialog');
    if (update && update.open) {
      var updateClose = document.getElementById('updCloseBtn');
      if (updateClose && !updateClose.disabled) updateClose.click();
      else if (!updateClose || !updateClose.disabled) update.close();
      return;
    }

    var indoor = document.getElementById('indoorDialog');
    if (indoor && indoor.open) {
      var indoorClose = indoor.querySelector('[data-action="close"]');
      if (indoorClose) indoorClose.click();
      else indoor.close();
      return;
    }

    var picker = document.getElementById('pickerDialog');
    if (picker && picker.open) {
      var pickerClose = document.getElementById('pickerCloseBtn');
      if (pickerClose) pickerClose.click();
      else picker.close();
      return;
    }

    var about = document.getElementById('aboutDialog');
    if (about && about.open) {
      var aboutClose = document.getElementById('aboutCloseBtn');
      if (aboutClose) aboutClose.click();
      else about.close();
      return;
    }

    var popover = document.getElementById('poiPopover');
    if (popover && !popover.hidden) {
      document.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Escape', bubbles: true, cancelable: true
      }));
      return;
    }

    var now = Date.now();
    if (now - lastBack < 2200) {
      App.exitApp();
    } else {
      lastBack = now;
      toast('再按一次返回，退出首义行');
    }
  }

  var App = null;

  function setup() {
    var cap = window.Capacitor;
    if (!cap) return;
    var plugins = cap.Plugins || {};
    if (!backAttached && plugins.App && plugins.App.addListener) {
      App = plugins.App;
      App.addListener('backButton', handleBack);
      backAttached = true;
    }

    // The native splash uses the same cream paper tone as the web app.
    // Apply the bar colours defensively: some Android versions ignore config hints.
    if (plugins.StatusBar && plugins.StatusBar.setStyle) {
      try {
        if (plugins.StatusBar.setOverlaysWebView) {
          plugins.StatusBar.setOverlaysWebView({ overlay: false }).catch(function () {});
        }
        plugins.StatusBar.setStyle({ style: 'DARK' }).catch(function () {});
        if (plugins.StatusBar.setBackgroundColor) {
          plugins.StatusBar.setBackgroundColor({ color: '#F4EFE4' }).catch(function () {});
        }
      } catch (error) {
        /* Older WebViews may not expose promise-returning plugin methods. */
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
  document.addEventListener('deviceready', setup);
  window.setTimeout(setup, 300);
})();
