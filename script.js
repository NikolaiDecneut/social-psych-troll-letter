// The "yes" button runs away 4 times. After that it holds still,
// and the next click opens the real letter.

(function () {
  var DODGES_NEEDED = 4; // how many times the button runs away
  var TRIGGER_DISTANCE = 45; // how close the cursor can get, in pixels
  var EDGE_PADDING = 24; // keep the button this far from the screen edge

  var yes = document.getElementById('yes');
  var no = document.getElementById('no');
  var back = document.getElementById('back');
  var ask = document.getElementById('ask');
  var bye = document.getElementById('bye');
  var byeText = document.getElementById('bye-text');
  var status = document.getElementById('status');

  var dodges = 0;
  var offsetX = 0; // how far the button has moved from its starting spot
  var offsetY = 0;
  var busy = false; // true while the button is mid-jump

  // One teasing message per move. Moves 1 and 2 stay quiet.
  var messages = ['', '', 'still chasing it? so close.', 'okay, okay. it will hold still now.'];

  // Distance from a point to the nearest edge of a rectangle (0 if inside).
  function distanceToRect(x, y, rect) {
    var dx = Math.max(rect.left - x, 0, x - rect.right);
    var dy = Math.max(rect.top - y, 0, y - rect.bottom);
    return Math.sqrt(dx * dx + dy * dy);
  }

  // True if two rectangles overlap (with a little breathing room).
  function overlaps(a, b, gap) {
    return !(
      a.right + gap < b.left ||
      a.left - gap > b.right ||
      a.bottom + gap < b.top ||
      a.top - gap > b.bottom
    );
  }

  // Move the button to a random spot on the screen, away from the cursor.
  function dodge(cursorX, cursorY) {
    if (busy || dodges >= DODGES_NEEDED) return;
    busy = true;

    var rect = yes.getBoundingClientRect();
    var homeLeft = rect.left - offsetX; // where the button started
    var homeTop = rect.top - offsetY;
    var maxLeft = window.innerWidth - rect.width - EDGE_PADDING;
    var maxTop = window.innerHeight - rect.height - EDGE_PADDING;
    var noRect = no.getBoundingClientRect();
    var titleRect = document.querySelector('.question').getBoundingClientRect();

    var best = null;
    var bestScore = -1;

    // Try a handful of random spots and keep the best one.
    for (var i = 0; i < 40; i++) {
      var left = EDGE_PADDING + Math.random() * Math.max(maxLeft - EDGE_PADDING, 1);
      var top = EDGE_PADDING + Math.random() * Math.max(maxTop - EDGE_PADDING, 1);
      var spot = { left: left, top: top, right: left + rect.width, bottom: top + rect.height };

      var fromCursor = distanceToRect(cursorX, cursorY, spot);
      var moved = Math.abs(left - rect.left) + Math.abs(top - rect.top);
      var score = Math.min(fromCursor, 400) + Math.min(moved, 300);

      // Avoid landing on the "no" button or on top of the question.
      if (overlaps(spot, noRect, 16)) score -= 1000;
      if (overlaps(spot, titleRect, 8)) score -= 300;
      if (fromCursor < 140) score -= 500;

      if (score > bestScore) {
        bestScore = score;
        best = spot;
      }
    }

    offsetX = best.left - homeLeft;
    offsetY = best.top - homeTop;
    yes.style.transform = 'translate(' + offsetX + 'px, ' + offsetY + 'px)';

    dodges += 1;
    status.textContent = messages[dodges - 1] || '';
    if (dodges >= DODGES_NEEDED) yes.classList.add('is-caught');

    setTimeout(function () {
      busy = false;
    }, 320);
  }

  // Mouse: run away when the cursor gets close.
  document.addEventListener('pointermove', function (event) {
    if (event.pointerType !== 'mouse') return;
    if (dodges >= DODGES_NEEDED || busy || ask.hidden) return;
    var rect = yes.getBoundingClientRect();
    if (distanceToRect(event.clientX, event.clientY, rect) < TRIGGER_DISTANCE) {
      dodge(event.clientX, event.clientY);
    }
  });

  // Touch screens and keyboards: the first 4 taps make it run away.
  yes.addEventListener('click', function (event) {
    if (dodges >= DODGES_NEEDED && !busy) return; // let the link open the letter
    event.preventDefault();
    var rect = yes.getBoundingClientRect();
    var x = event.clientX || rect.left + rect.width / 2;
    var y = event.clientY || rect.top + rect.height / 2;
    dodge(x, y);
  });

  // Space bar should work like a click, since the link looks like a button.
  yes.addEventListener('keydown', function (event) {
    if (event.key === ' ') {
      event.preventDefault();
      yes.click();
    }
  });

  // Keep the button on screen if the window is resized.
  window.addEventListener('resize', function () {
    if (!offsetX && !offsetY) return;
    var rect = yes.getBoundingClientRect();
    var homeLeft = rect.left - offsetX;
    var homeTop = rect.top - offsetY;
    var left = Math.min(Math.max(rect.left, EDGE_PADDING), window.innerWidth - rect.width - EDGE_PADDING);
    var top = Math.min(Math.max(rect.top, EDGE_PADDING), window.innerHeight - rect.height - EDGE_PADDING);
    offsetX = left - homeLeft;
    offsetY = top - homeTop;
    yes.style.transform = 'translate(' + offsetX + 'px, ' + offsetY + 'px)';
  });

  // "no" shows the goodbye message.
  no.addEventListener('click', function () {
    ask.hidden = true;
    bye.hidden = false;
    byeText.focus();
  });

  // Let the reader change their mind.
  back.addEventListener('click', function () {
    bye.hidden = true;
    ask.hidden = false;
    no.focus();
  });
})();
