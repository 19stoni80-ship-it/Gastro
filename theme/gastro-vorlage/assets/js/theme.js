/* Gastro-Vorlage: Navigation, Speisekarten-Reiter, Karte nach Zustimmung. */
(function () {
	'use strict';

	// Mobile Navigation
	var toggle = document.querySelector('.gv-nav-toggle');
	var nav = document.getElementById('gv-nav');
	if (toggle && nav) {
		toggle.addEventListener('click', function () {
			var open = toggle.getAttribute('aria-expanded') === 'true';
			toggle.setAttribute('aria-expanded', String(!open));
			nav.classList.toggle('is-open', !open);
		});
		nav.addEventListener('click', function (e) {
			if (e.target.closest('a')) {
				toggle.setAttribute('aria-expanded', 'false');
				nav.classList.remove('is-open');
			}
		});
	}

	// Speisekarte: Reiter (ohne JS bleiben alle Kategorien sichtbar)
	var tablist = document.querySelector('.gv-tabs');
	if (tablist) {
		var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
		var select = function (tab, focus) {
			tabs.forEach(function (t) {
				var on = t === tab;
				t.setAttribute('aria-selected', String(on));
				t.tabIndex = on ? 0 : -1;
				var panel = document.getElementById(t.getAttribute('aria-controls'));
				if (panel) { panel.hidden = !on; }
			});
			if (focus) { tab.focus(); }
		};
		tablist.hidden = false;
		document.querySelectorAll('.gv-menu-cat').forEach(function (p) { p.classList.add('is-tabbed'); });
		select(tabs[0], false);
		tabs.forEach(function (tab, i) {
			tab.addEventListener('click', function () { select(tab, false); });
			tab.addEventListener('keydown', function (e) {
				var next = null;
				if (e.key === 'ArrowRight') { next = tabs[(i + 1) % tabs.length]; }
				if (e.key === 'ArrowLeft') { next = tabs[(i - 1 + tabs.length) % tabs.length]; }
				if (e.key === 'Home') { next = tabs[0]; }
				if (e.key === 'End') { next = tabs[tabs.length - 1]; }
				if (next) { e.preventDefault(); select(next, true); }
			});
		});
	}

	// Karte erst nach Klick laden (Datenschutz)
	document.querySelectorAll('[data-gv-map]').forEach(function (box) {
		var btn = box.querySelector('[data-gv-map-load]');
		if (!btn) { return; }
		btn.addEventListener('click', function () {
			var lat = parseFloat(box.getAttribute('data-lat'));
			var lon = parseFloat(box.getAttribute('data-lon'));
			if (isNaN(lat) || isNaN(lon)) { return; }
			var d = 0.006;
			var src = 'https://www.openstreetmap.org/export/embed.html?bbox=' +
				[lon - d, lat - d / 2, lon + d, lat + d / 2].join(',') +
				'&layer=mapnik&marker=' + lat + ',' + lon;
			var frame = document.createElement('iframe');
			frame.src = src;
			frame.title = box.getAttribute('data-title') || 'Map';
			frame.loading = 'lazy';
			frame.className = 'gv-map__frame';
			frame.referrerPolicy = 'no-referrer';
			box.innerHTML = '';
			box.appendChild(frame);
		});
	});
})();
