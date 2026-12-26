/* 首义行 · Liquid Optics
 * Lightweight interaction layer for the glass UI. No dependencies, no network,
 * no storage. Everything here is visual: native buttons keep their handlers,
 * focus order and semantics.
 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  var reduceMotion = !!motionQuery.matches;
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function (event) {
      reduceMotion = !!event.matches;
    });
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function findButton(target) {
    return target && target.closest ? target.closest('button.lg-tactile') : null;
  }

  /* ---------- 1 · Decorate every button, including future ones -------------- */

  function decorate(button) {
    if (!button || button.classList.contains('lg-tactile')) return;
    button.classList.add('lg-tactile');
    if (!button.querySelector(':scope > .lg-specular')) {
      var light = doc.createElement('i');
      light.className = 'lg-specular';
      light.setAttribute('aria-hidden', 'true');
      button.appendChild(light);
    }
  }

  function decorateTree(scope) {
    if (!scope) return;
    if (scope.nodeType === 1 && scope.matches && scope.matches('button')) decorate(scope);
    if (scope.querySelectorAll) {
      scope.querySelectorAll('button:not(.lg-tactile)').forEach(decorate);
    }
  }

  /* ---------- 2 · Specular light that follows the pointer ------------------- */

  var pressedButton = null;
  var pressedPointer = null;
  var hoverButton = null;
  var moveFrame = 0;
  var pendingLight = null;
  var keyPressed = new Set();

  function placeLight(button, x, y) {
    if (!button || !button.isConnected) return;
    var rect = button.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    button.style.setProperty('--lg-hx', clamp(((x - rect.left) / rect.width) * 100, 0, 100).toFixed(1) + '%');
    button.style.setProperty('--lg-hy', clamp(((y - rect.top) / rect.height) * 100, 0, 100).toFixed(1) + '%');
  }

  function centerLight(button) {
    button.style.setProperty('--lg-hx', '42%');
    button.style.setProperty('--lg-hy', '28%');
  }

  function cancelScale(button) {
    if (button && button._lgOpticsScale) {
      try { button._lgOpticsScale.cancel(); } catch (_) {}
      button._lgOpticsScale = null;
    }
  }

  function pressScale(button) {
    if (reduceMotion || typeof button.animate !== 'function') return;
    cancelScale(button);
    button._lgOpticsScale = button.animate(
      [{ scale: '1' }, { scale: '0.945' }],
      { duration: 150, easing: 'cubic-bezier(0.2, 0.8, 0.25, 1)', fill: 'forwards' }
    );
  }

  function releaseScale(button) {
    cancelScale(button);
    if (reduceMotion || typeof button.animate !== 'function') return;
    var animation = button.animate([
      { scale: '0.945' },
      { scale: '1.022', offset: 0.52 },
      { scale: '0.994', offset: 0.79 },
      { scale: '1' }
    ], { duration: 640, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' });
    button._lgOpticsScale = animation;
    animation.finished.then(function () {
      if (button._lgOpticsScale === animation) button._lgOpticsScale = null;
    }).catch(function () {});
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    var button = findButton(event.target);
    if (!button || button.disabled) return;
    if (pressedButton && pressedButton !== button) {
      pressedButton.classList.remove('is-glass-pressed');
      releaseScale(pressedButton);
    }
    pressedButton = button;
    pressedPointer = event.pointerId;
    placeLight(button, event.clientX, event.clientY);
    button.classList.add('is-glass-pressed');
    pressScale(button);
  }

  function onPointerMove(event) {
    if (pressedButton && event.pointerId === pressedPointer) {
      pendingLight = { button: pressedButton, x: event.clientX, y: event.clientY };
    } else if (event.pointerType === 'mouse') {
      var button = findButton(event.target);
      if (button !== hoverButton) {
        if (hoverButton) hoverButton.classList.remove('is-glass-hover');
        hoverButton = button && !button.disabled ? button : null;
        if (hoverButton) hoverButton.classList.add('is-glass-hover');
      }
      if (hoverButton) pendingLight = { button: hoverButton, x: event.clientX, y: event.clientY };
    }
    if (pendingLight && !moveFrame) {
      moveFrame = window.requestAnimationFrame(function () {
        moveFrame = 0;
        var pending = pendingLight;
        pendingLight = null;
        if (pending) placeLight(pending.button, pending.x, pending.y);
      });
    }
  }

  function endPointerPress(event, cancelled) {
    if (!pressedButton || event.pointerId !== pressedPointer) return;
    var button = pressedButton;
    pressedButton = null;
    pressedPointer = null;
    if (!cancelled) placeLight(button, event.clientX, event.clientY);
    if (!keyPressed.has(button)) button.classList.remove('is-glass-pressed');
    if (event.pointerType !== 'mouse') button.classList.remove('is-glass-hover');
    releaseScale(button);
  }

  function cancelPointerPress() {
    if (pressedButton) {
      var button = pressedButton;
      pressedButton = null;
      pressedPointer = null;
      if (!keyPressed.has(button)) button.classList.remove('is-glass-pressed');
      releaseScale(button);
    }
  }

  function onKeyDown(event) {
    if (event.repeat || (event.key !== ' ' && event.key !== 'Enter')) return;
    var button = findButton(event.target);
    if (!button || button.disabled) return;
    keyPressed.add(button);
    centerLight(button);
    button.classList.add('is-glass-pressed');
    pressScale(button);
  }

  function onKeyUp(event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    var button = findButton(event.target);
    if (!button || !keyPressed.has(button)) return;
    keyPressed.delete(button);
    if (pressedButton !== button) button.classList.remove('is-glass-pressed');
    releaseScale(button);
  }

  /* ---------- 3 · A travelling, stretching glass lens in the dock ----------- */

  var dock = null;
  var lens = null;
  var lensMetrics = null;
  var lensAnimation = null;
  var peekButton = null;
  var peekTimer = 0;
  var trackedActive = null;

  function setLensTarget(button, animate) {
    if (!lens || !button || !button.offsetWidth) return;
    var next = {
      x: button.offsetLeft,
      y: button.offsetTop,
      w: button.offsetWidth,
      h: button.offsetHeight
    };
    var previous = lensMetrics;
    lens.style.setProperty('--lg-dock-x', next.x + 'px');
    lens.style.setProperty('--lg-dock-y', next.y + 'px');
    lens.style.setProperty('--lg-dock-w', next.w + 'px');
    lens.style.setProperty('--lg-dock-h', next.h + 'px');
    lensMetrics = next;
    if (!animate || !previous || reduceMotion || typeof lens.animate !== 'function') return;
    if (Math.abs(previous.x - next.x) < 0.5 && Math.abs(previous.w - next.w) < 0.5) return;
    if (lensAnimation) {
      try { lensAnimation.cancel(); } catch (_) {}
    }
    var travel = Math.abs(next.x - previous.x);
    var squash = Math.max(previous.h, next.h);
    var stretch = Math.max(previous.w, next.w) + Math.min(18, 5 + travel * 0.075);
    var midLeft = previous.x + (next.x - previous.x) * 0.56 - Math.max(0, stretch - Math.min(previous.w, next.w)) * 0.42;
    lensAnimation = lens.animate([
      {
        left: previous.x + 'px', top: previous.y + 'px',
        width: previous.w + 'px', height: previous.h + 'px',
        transform: 'scaleY(1) scaleX(1)', offset: 0
      },
      {
        left: midLeft + 'px', top: next.y + 'px',
        width: stretch + 'px', height: squash - 2 + 'px',
        transform: 'scaleY(0.95) scaleX(1.035)', offset: 0.46
      },
      {
        left: next.x + 'px', top: next.y + 'px',
        width: next.w + 'px', height: next.h + 'px',
        transform: 'scaleY(1.02) scaleX(0.985)', offset: 0.8
      },
      {
        left: next.x + 'px', top: next.y + 'px',
        width: next.w + 'px', height: next.h + 'px',
        transform: 'scaleY(1) scaleX(1)', offset: 1
      }
    ], { duration: 560, easing: 'cubic-bezier(0.2, 0.86, 0.24, 1)' });
    lensAnimation.finished.catch(function () {}).then(function () { lensAnimation = null; });
  }

  function syncDock(animate, force) {
    if (!dock || !lens) return;
    var active = dock.querySelector('.app-dock__btn.is-active');
    if (!active) return;
    /* Class changes on individual buttons (press, hover, peek) must not pull
       the lens back to the old tab while a preview is in flight. Only a real
       change of the active button, a resize or a forced finish moves it. */
    if (!force && active === trackedActive) return;
    trackedActive = active;
    setLensTarget(active, animate !== false);
  }

  function finishPeek() {
    if (peekTimer) { window.clearTimeout(peekTimer); peekTimer = 0; }
    if (dock) dock.classList.remove('is-lg-peeking');
    if (peekButton) peekButton.classList.remove('is-lg-peek');
    peekButton = null;
    syncDock(true, true);
  }

  function setupDock() {
    dock = doc.getElementById('appDock');
    if (!dock) return;
    lens = dock.querySelector(':scope > .lg-dock-lens');
    if (!lens) {
      lens = doc.createElement('span');
      lens.className = 'lg-dock-lens';
      lens.setAttribute('aria-hidden', 'true');
      dock.insertBefore(lens, dock.firstChild);
    }
    dock.classList.add('lg-dock-ready');
    syncDock(false, true);
    window.requestAnimationFrame(function () { lens.classList.add('is-visible'); });

    /* A press previews the lens under the finger, just like a physical menu.
       A click then commits the tab; cancelling or releasing elsewhere rolls back. */
    dock.addEventListener('pointerdown', function (event) {
      var button = event.target.closest ? event.target.closest('.app-dock__btn') : null;
      if (!button || button.classList.contains('is-active')) return;
      if (peekTimer) { window.clearTimeout(peekTimer); peekTimer = 0; }
      if (peekButton && peekButton !== button) peekButton.classList.remove('is-lg-peek');
      peekButton = button;
      dock.classList.add('is-lg-peeking');
      button.classList.add('is-lg-peek');
      setLensTarget(button, true);
    });
    dock.addEventListener('pointerup', function () {
      if (!peekButton) return;
      if (peekTimer) window.clearTimeout(peekTimer);
      /* Let the click handler commit the new active tab before we measure. */
      peekTimer = window.setTimeout(finishPeek, 0);
    });
    dock.addEventListener('pointercancel', finishPeek);
    dock.addEventListener('pointerleave', function (event) {
      if (peekButton && event.pointerType === 'mouse' && !event.buttons) finishPeek();
    });

    new MutationObserver(function () { syncDock(true); }).observe(dock, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'aria-current']
    });

    var resizeFrame = 0;
    window.addEventListener('resize', function () {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(function () {
        resizeFrame = 0;
        syncDock(false, true);
      });
    }, { passive: true });
  }

  /* ---------- 4 · A soft arrival each time the page changes ---------------- */

  var appElement = null;
  var arrivalTimer = 0;

  function announcePage() {
    if (!appElement) return;
    appElement.classList.remove('is-lg-arriving');
    /* Restart the CSS animation only on a real tab change. */
    void appElement.offsetWidth;
    appElement.classList.add('is-lg-arriving');
    if (arrivalTimer) window.clearTimeout(arrivalTimer);
    arrivalTimer = window.setTimeout(function () {
      arrivalTimer = 0;
      appElement.classList.remove('is-lg-arriving');
    }, 900);
  }

  function watchPages() {
    appElement = doc.getElementById('app');
    if (!appElement) return;
    var current = appElement.dataset.appTab || 'home';
    if (current !== 'home') announcePage();
    new MutationObserver(function () {
      var next = appElement.dataset.appTab || 'home';
      if (next === current) return;
      current = next;
      announcePage();
    }).observe(appElement, { attributes: true, attributeFilter: ['data-app-tab'] });
  }

  /* ---------- 5 · Mount ----------------------------------------------------- */

  function init() {
    decorateTree(doc);
    new MutationObserver(function (records) {
      records.forEach(function (record) {
        record.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) decorateTree(node);
        });
      });
    }).observe(doc.body, { childList: true, subtree: true });

    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
    doc.addEventListener('pointerup', function (event) { endPointerPress(event, false); }, true);
    doc.addEventListener('pointercancel', function (event) { endPointerPress(event, true); }, true);
    doc.addEventListener('pointerout', function (event) {
      if (event.pointerType === 'mouse' && hoverButton && event.target === hoverButton) {
        var next = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest('button.lg-tactile') : null;
        if (next !== hoverButton) {
          hoverButton.classList.remove('is-glass-hover');
          hoverButton = next;
          if (next) next.classList.add('is-glass-hover');
        }
      }
    }, true);
    doc.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', cancelPointerPress);
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) cancelPointerPress();
    });

    setupDock();
    watchPages();
    window.ShouyiOptics = Object.freeze({
      version: '1.0.0',
      refresh: function () {
        syncDock(false, true);
        if (hoverButton) { /* hover light follows the next pointer move */ }
      },
      getState: function () {
        var active = dock && dock.querySelector('.app-dock__btn.is-active');
        return {
          reducedMotion: reduceMotion,
          pointerPressed: pressedButton ? (pressedButton.id || pressedButton.className) : null,
          peeking: peekButton ? (peekButton.dataset.appTab || null) : null,
          activeTab: active ? active.dataset.appTab : null,
          lens: lensMetrics ? {
            x: lensMetrics.x, y: lensMetrics.y, w: lensMetrics.w, h: lensMetrics.h,
            target: active ? active.dataset.appTab : null
          } : null
        };
      }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
