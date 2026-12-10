/* Gastro-Funktionen: Uhrzeiten laden, Bestellung mit +/- und Summe. Ohne JavaScript funktionieren beide Formulare trotzdem. */
(function () {
	'use strict';

	// Reservierung: Uhrzeiten beim Datumswechsel neu laden
	document.querySelectorAll('[data-gf-res]').forEach(function (form) {
		var date = form.querySelector('[name="gf_date"]');
		var time = form.querySelector('[name="gf_time"]');
		var rest = form.getAttribute('data-rest');
		if (!date || !time || !rest || !window.fetch) { return; }
		date.addEventListener('change', function () {
			var url = rest + (rest.indexOf('?') > -1 ? '&' : '?') + 'date=' + encodeURIComponent(date.value);
			fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (data) {
				var prev = time.value;
				time.innerHTML = '';
				var slots = (data && data.slots) || [];
				if (!slots.length) {
					var o = document.createElement('option');
					o.value = '';
					o.textContent = time.getAttribute('data-empty') || '';
					time.appendChild(o);
				}
				slots.forEach(function (s) {
					var o = document.createElement('option');
					o.value = s; o.textContent = s;
					if (s === prev) { o.selected = true; }
					time.appendChild(o);
				});
			}).catch(function () {});
		});
	});

	// Bestellung
	document.querySelectorAll('[data-gf-ord]').forEach(function (form) {
		var cur = form.getAttribute('data-currency') || '€';
		var dec = form.getAttribute('data-decimal') || ',';
		var fee = parseFloat(form.getAttribute('data-fee')) || 0;
		var free = parseFloat(form.getAttribute('data-free')) || 0;
		var min = parseFloat(form.getAttribute('data-min')) || 0;
		var minMsg = form.getAttribute('data-min-msg') || '%s';
		var money = function (v) {
			var s = v.toFixed(2);
			if (dec === ',') { s = s.replace('.', ','); }
			return cur + ' ' + s;
		};
		var summary = form.querySelector('.gf-summary');
		var lines = form.querySelector('.gf-summary__lines');
		var feeRow = form.querySelector('.gf-summary__fee');
		var totalEl = form.querySelector('.gf-summary__total span:last-child');
		var minEl = form.querySelector('.gf-summary__min');
		var delivery = form.querySelector('[data-gf-delivery]');
		var items = Array.prototype.slice.call(form.querySelectorAll('.gf-item'));

		items.forEach(function (item) {
			var input = item.querySelector('.gf-item__qty');
			var name = item.querySelector('.gf-item__name').childNodes[0].textContent.trim();
			input.type = 'hidden';
			item.classList.add('is-js');
			var box = document.createElement('div');
			box.className = 'gf-stepper';
			var minus = document.createElement('button');
			minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', name + ' −1');
			var out = document.createElement('output');
			out.textContent = input.value; out.setAttribute('aria-live', 'polite');
			var plus = document.createElement('button');
			plus.type = 'button'; plus.className = 'gf-plus'; plus.textContent = '+'; plus.setAttribute('aria-label', name + ' +1');
			box.appendChild(minus); box.appendChild(out); box.appendChild(plus);
			item.appendChild(box);
			var set = function (n) {
				n = Math.max(0, Math.min(50, n));
				input.value = n; out.textContent = n;
				minus.disabled = n === 0;
				update();
			};
			minus.addEventListener('click', function () { set(parseInt(input.value, 10) - 1); });
			plus.addEventListener('click', function () { set(parseInt(input.value, 10) + 1); });
			minus.disabled = parseInt(input.value, 10) === 0;
		});

		function mode() {
			var r = form.querySelector('[name="gf_mode"]:checked') || form.querySelector('[name="gf_mode"]');
			return r ? r.value : 'pickup';
		}

		function update() {
			var sum = 0, count = 0;
			lines.innerHTML = '';
			items.forEach(function (item) {
				var q = parseInt(item.querySelector('.gf-item__qty').value, 10) || 0;
				if (!q) { return; }
				var p = parseFloat(item.getAttribute('data-price')) || 0;
				sum += p * q; count += q;
				var li = document.createElement('li');
				var a = document.createElement('span');
				a.textContent = q + ' × ' + item.querySelector('.gf-item__name').childNodes[0].textContent.trim();
				var b = document.createElement('span');
				b.textContent = money(p * q);
				li.appendChild(a); li.appendChild(b);
				lines.appendChild(li);
			});
			var isDel = mode() === 'delivery';
			var f = isDel && !(free > 0 && sum >= free) ? fee : 0;
			summary.hidden = count === 0;
			feeRow.hidden = !(isDel && f > 0);
			feeRow.querySelector('span:last-child').textContent = money(f);
			totalEl.textContent = money(sum + f);
			var below = isDel && min > 0 && sum < min;
			minEl.hidden = !below;
			minEl.textContent = minMsg.replace('%s', money(min));
			if (delivery) {
				delivery.hidden = !isDel;
				delivery.querySelectorAll('input').forEach(function (i) { i.required = isDel; });
			}
		}

		form.querySelectorAll('[name="gf_mode"]').forEach(function (r) { r.addEventListener('change', update); });
		update();
	});

	// Meldungen in den Blick holen
	var note = document.querySelector('.gf-notice');
	if (note) { note.scrollIntoView({ block: 'center' }); note.focus({ preventScroll: true }); }
})();
