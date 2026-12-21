(function () {
	'use strict';

	const UI_BASE = {
		en: {
			kinds: {
				config: 'Configuration',
				storage: 'Storage or state',
				service: 'Logic and services',
				actor: 'User, bot or other actor',
				presentation: 'UI and presentation',
				core: 'Core and infrastructure',
				external: 'External SDK, package or service',
				risk: 'Risk or known problem',
				group: 'Group'
			},
			classKinds: {
				interface: 'Interface',
				abstract: 'Base class',
				class: 'Class',
				component: 'Component or view',
				data: 'Data',
				config: 'Configuration',
				storage: 'Storage',
				external: 'External type'
			},
			relations: {
				implements: 'implements',
				inherits: 'inherits',
				uses: 'uses',
				creates: 'creates',
				event: 'subscribes to an event',
				contains: 'owns'
			},
			legendGroup: 'Group: layer, folder or container',
			legendDashed: 'optional, async or conditional',
			fit: 'Fit',
			resetLayout: 'Reset layout',
			layoutGrid: 'Layout: grid',
			layoutForce: 'Layout: force',
			fullscreen: 'Full screen',
			searchPlaceholder: 'Find a node: class or folder',
			nothingFound: 'Nothing found',
			wheelHint: 'Click the graph or hold Ctrl / ⌘ to zoom with the wheel',
			noData: 'No data for graph',
			incoming: 'Incoming',
			outgoing: 'Outgoing',
			inside: 'Inside',
			openSystem: 'Open system',
			openNamed: 'Open: ',
			copyPath: 'Copy path',
			close: 'Close',
			theme: 'Theme',
			themeNames: { auto: 'auto', light: 'light', dark: 'dark' },
			systems: 'Systems',
			systemFilter: 'System or class',
			system: 'System',
			extend: 'How to extend',
			abstractions: 'Base abstractions',
			classes: 'Classes',
			others: 'Also in the system',
			classColumns: ['Type', 'Kind', 'Responsibility', 'File']
		},
		ru: {
			kinds: {
				config: 'Конфигурация',
				storage: 'Хранилище или состояние',
				service: 'Логика и сервисы',
				actor: 'Пользователь, бот или другой актор',
				presentation: 'UI и презентация',
				core: 'Ядро и инфраструктура',
				external: 'Внешний SDK, пакет или сервис',
				risk: 'Риск или известная проблема',
				group: 'Группа'
			},
			classKinds: {
				interface: 'Интерфейс',
				abstract: 'Базовый класс',
				class: 'Класс',
				component: 'Компонент или View',
				data: 'Данные',
				config: 'Конфиг',
				storage: 'Хранилище',
				external: 'Внешний тип'
			},
			relations: {
				implements: 'реализует интерфейс',
				inherits: 'наследует',
				uses: 'использует',
				creates: 'создаёт',
				event: 'подписан на событие',
				contains: 'владеет'
			},
			legendGroup: 'Группа: слой, папка или контейнер',
			legendDashed: 'необязательно, асинхронно или по условию',
			fit: 'Вписать',
			resetLayout: 'Сбросить раскладку',
			layoutGrid: 'Раскладка: сетка',
			layoutForce: 'Раскладка: силовая',
			fullscreen: 'На весь экран',
			searchPlaceholder: 'Найти узел: класс или папка',
			nothingFound: 'Ничего не найдено',
			wheelHint: 'Чтобы менять масштаб колесом, кликните по графу или держите Ctrl / ⌘',
			noData: 'Нет данных для графа',
			incoming: 'Входящие связи',
			outgoing: 'Исходящие связи',
			inside: 'Внутри',
			openSystem: 'Открыть систему',
			openNamed: 'Открыть: ',
			copyPath: 'Копировать путь',
			close: 'Закрыть',
			theme: 'Тема',
			themeNames: { auto: 'авто', light: 'светлая', dark: 'тёмная' },
			systems: 'Системы',
			systemFilter: 'Система или класс',
			system: 'Система',
			extend: 'Как расширять',
			abstractions: 'Базовые абстракции',
			classes: 'Классы',
			others: 'Ещё в системе',
			classColumns: ['Тип', 'Вид', 'За что отвечает', 'Файл']
		}
	};

	const KIND_ORDER = ['config', 'storage', 'service', 'actor', 'presentation', 'core', 'external', 'risk'];
	const CLASS_KINDS = ['interface', 'abstract', 'class', 'component', 'data', 'config', 'storage', 'external'];
	const CLASS_KIND_TOKEN = {
		interface: 'actor',
		abstract: 'actor',
		class: 'service',
		component: 'presentation',
		data: 'core',
		config: 'config',
		storage: 'storage',
		external: 'external'
	};
	const RELATIONS = [
		['implements', 'dashed', '▷'],
		['inherits', '', '▷'],
		['uses', '', '→'],
		['creates', 'dotted', '→'],
		['event', 'dashed', '→'],
		['contains', '', '◆']
	];
	const SYSTEM_VIEW = { layout: 'levels', edgeLabels: 'hover', classes: true };
	const PARAMS = new URLSearchParams(location.search);
	const DEBUG = PARAMS.has('debug');
	const THEME_KEY = 'architecture-overview-theme';

	const root = document.documentElement;
	const instances = [];
	const OVERVIEW_SYSTEMS = {};
	let UI = UI_BASE.en;
	let details = null;
	let detailsOwner = null;
	let systemInst = null;
	let currentSystem = null;

	function merge(base, extra) {
		const out = Object.assign({}, base);
		Object.keys(extra || {}).forEach(k => {
			const v = extra[k];
			out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object'
				? merge(base[k], v)
				: v;
		});
		return out;
	}

	function token(name) {
		return getComputedStyle(root).getPropertyValue(name).trim();
	}

	function rgb(color) {
		let h = color.replace('#', '');
		if (h.length === 3) {
			h = h.split('').map(c => c + c).join('');
		}
		const n = parseInt(h, 16);
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	}

	function mix(a, b, t) {
		const x = rgb(a);
		const y = rgb(b);
		return 'rgb(' + x.map((v, i) => Math.round(v * t + y[i] * (1 - t))).join(',') + ')';
	}

	function isDark() {
		const t = root.getAttribute('data-theme');
		if (t === 'dark') {
			return true;
		}
		if (t === 'light') {
			return false;
		}
		return matchMedia('(prefers-color-scheme: dark)').matches;
	}

	function tint() {
		return isDark() ? 0.3 : 0.16;
	}

	function escapeHtml(s) {
		return String(s == null ? '' : s)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function richText(s) {
		return escapeHtml(s).replace(/`([^`]+)`/g, '<code>$1</code>');
	}

	function breakable(escaped) {
		return escaped.replace(/([a-z0-9])([A-Z])/g, '$1<wbr>$2').replace(/([.,])/g, '$1<wbr>');
	}

	function richTextBreakable(s) {
		return escapeHtml(s).replace(/`([^`]+)`/g, (m, code) => '<code class="nb">' + breakable(code) + '</code>');
	}

	function graphs() {
		return (window.DATA && DATA.graphs) || {};
	}

	function systemList() {
		return (window.DATA && DATA.systems) || [];
	}

	function nodeWidth(d) {
		const label = (d.label || '').length;
		const sub = (d.sub || '').length * 0.92;
		return Math.max(90, Math.round(Math.max(label, sub) * 6.7 + 24));
	}

	function nodeHeight(d) {
		return d.sub ? 46 : 32;
	}

	function kindColor(kind) {
		return token('--k-' + (CLASS_KIND_TOKEN[kind] || kind)) || token('--group-border');
	}

	function buildStyle(view) {
		const bg = token('--graph-bg');
		const text = token('--text');
		const muted = token('--muted');
		const edge = token('--edge');
		const accent = token('--accent');
		const t = tint();
		const style = [
			{
				selector: 'node',
				style: {
					'label': 'data(text)',
					'text-wrap': 'wrap',
					'text-valign': 'center',
					'text-halign': 'center',
					'font-family': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
					'font-size': 12,
					'line-height': 1.3,
					'color': text,
					'shape': 'round-rectangle',
					'width': 'data(w)',
					'height': 'data(h)',
					'border-width': 1.5,
					'background-color': mix(token('--k-core'), bg, t),
					'border-color': token('--k-core')
				}
			}
		];
		KIND_ORDER.forEach(kind => {
			const c = token('--k-' + kind);
			style.push({
				selector: 'node[kind="' + kind + '"]',
				style: { 'background-color': mix(c, bg, t), 'border-color': c }
			});
		});
		if (view.classes) {
			CLASS_KINDS.forEach(kind => {
				const c = kindColor(kind);
				style.push({
					selector: 'node[kind="' + kind + '"]',
					style: { 'background-color': mix(c, bg, t), 'border-color': c }
				});
			});
			style.push(
				{ selector: 'node[kind="interface"]', style: { 'border-style': 'dashed', 'border-width': 2 } },
				{ selector: 'node[kind="abstract"]', style: { 'font-style': 'italic', 'border-width': 2 } }
			);
		}
		style.push(
			{ selector: 'node[kind="storage"]', style: { 'shape': 'barrel' } },
			{ selector: 'node[kind="external"]', style: { 'shape': 'cut-rectangle' } },
			{ selector: 'node[kind="actor"]', style: { 'border-style': 'double', 'border-width': 3.5 } },
			{ selector: 'node[kind="risk"]', style: { 'border-width': 3 } },
			{
				selector: ':parent',
				style: {
					'shape': 'round-rectangle',
					'label': 'data(label)',
					'text-valign': 'top',
					'text-halign': 'center',
					'text-margin-y': -4,
					'font-size': 13,
					'font-weight': 600,
					'color': muted,
					'background-color': token('--group-bg'),
					'background-opacity': 1,
					'border-color': token('--group-border'),
					'border-width': 1,
					'border-style': 'dashed',
					'padding': 16
				}
			},
			{
				selector: ':parent:child',
				style: { 'background-color': token('--group-bg-2'), 'border-style': 'solid' }
			},
			{
				selector: 'edge',
				style: {
					'width': 1.4,
					'line-color': edge,
					'target-arrow-color': edge,
					'target-arrow-shape': 'triangle',
					'arrow-scale': 0.9,
					'curve-style': 'bezier',
					'font-size': 10.5,
					'color': muted,
					'text-background-color': bg,
					'text-background-opacity': 0.92,
					'text-background-padding': 2,
					'text-wrap': 'wrap',
					'text-max-width': 150
				}
			},
			{ selector: 'edge[?dashed]', style: { 'line-style': 'dashed' } },
			{
				selector: 'edge.arc',
				style: {
					'curve-style': 'unbundled-bezier',
					'control-point-distances': 'data(arc)',
					'control-point-weights': 0.5
				}
			},
			{
				selector: 'edge[rel="implements"]',
				style: { 'line-style': 'dashed', 'target-arrow-shape': 'triangle', 'target-arrow-fill': 'hollow', 'arrow-scale': 1.4 }
			},
			{
				selector: 'edge[rel="inherits"]',
				style: { 'target-arrow-shape': 'triangle', 'target-arrow-fill': 'hollow', 'arrow-scale': 1.4 }
			},
			{
				selector: 'edge[rel="implements"], edge[rel="inherits"]',
				style: { 'curve-style': 'taxi', 'taxi-direction': 'vertical', 'taxi-turn': '-22px', 'taxi-turn-min-distance': 8 }
			},
			{ selector: 'edge[rel="uses"]', style: { 'target-arrow-shape': 'vee' } },
			{ selector: 'edge[rel="creates"]', style: { 'line-style': 'dotted', 'width': 1.8, 'target-arrow-shape': 'vee' } },
			{ selector: 'edge[rel="event"]', style: { 'line-style': 'dashed', 'line-dash-pattern': [3, 4], 'target-arrow-shape': 'vee' } },
			{
				selector: 'edge[rel="contains"]',
				style: { 'source-arrow-shape': 'diamond', 'source-arrow-color': edge, 'target-arrow-shape': 'none' }
			},
			{ selector: 'edge.lbl[label]', style: { 'label': 'data(label)' } },
			{ selector: '.faded', style: { 'opacity': 0.13 } },
			{
				selector: 'edge.hl',
				style: {
					'width': 2.6,
					'line-color': accent,
					'target-arrow-color': accent,
					'z-index': 20,
					'opacity': 1
				}
			},
			{ selector: 'edge.hl[label]', style: { 'label': 'data(label)', 'color': text } },
			{ selector: 'node.hl', style: { 'border-width': 3 } },
			{ selector: 'node:selected', style: { 'border-width': 3.5, 'border-color': accent } },
			{ selector: 'node.match', style: { 'border-width': 4, 'border-color': accent } },
			{ selector: '.hidden', style: { 'display': 'none' } }
		);
		return style;
	}

	function toElements(graph) {
		const ids = new Set();
		const elements = [];
		const dropped = [];
		graph.nodes.forEach(n => ids.add(n.id));
		graph.nodes.forEach(n => {
			const d = Object.assign({}, n);
			if (d.parent && !ids.has(d.parent)) {
				dropped.push('parent ' + d.parent + ' of ' + d.id);
				delete d.parent;
			}
			if (!d.parent) {
				delete d.parent;
			}
			d.text = d.sub ? d.label + '\n' + d.sub : d.label;
			d.w = nodeWidth(d);
			d.h = nodeHeight(d);
			elements.push({ group: 'nodes', data: d });
		});
		const seen = new Set();
		graph.edges.forEach((e, i) => {
			const key = e.from + '>' + e.to + '>' + (e.label || '');
			if (!ids.has(e.from) || !ids.has(e.to)) {
				dropped.push('edge ' + e.from + ' -> ' + e.to);
				return;
			}
			if (seen.has(key)) {
				return;
			}
			seen.add(key);
			const d = { id: 'e' + i, source: e.from, target: e.to };
			if (e.label) {
				d.label = e.label;
			}
			if (e.dashed) {
				d.dashed = true;
			}
			if (e.rel) {
				d.rel = e.rel;
			}
			elements.push({ group: 'edges', data: d });
		});
		return { elements: elements, dropped: dropped };
	}

	function columnsLayout(cy, view) {
		let rowH = 0;
		cy.nodes(':childless').forEach(n => {
			rowH = Math.max(rowH, n.data('h') + 32);
		});
		const used = new Set();
		const cells = [];
		let maxCol = 0;
		let minRow = Infinity;
		let maxRow = -Infinity;
		const leaves = cy.nodes(':childless');
		leaves.forEach(n => {
			const c = n.data('col');
			if (Number.isFinite(c)) {
				maxCol = Math.max(maxCol, c);
			}
		});
		leaves.forEach(n => {
			const d = n.data();
			const c = Number.isFinite(d.col) ? d.col : maxCol + 1;
			let r = Number.isFinite(d.row) ? d.row : 0;
			while (used.has(c + ':' + r)) {
				r += 1;
			}
			used.add(c + ':' + r);
			minRow = Math.min(minRow, r);
			maxRow = Math.max(maxRow, r);
			cells.push({ id: n.id(), c: c, r: r });
		});
		const gapX = 48;
		const cols = cells.reduce((m, cell) => Math.max(m, cell.c), 0) + 1;
		const lanes = maxRow - minRow + 1;
		const boxW = Math.max(cy.width(), 300);
		const boxH = Math.max(cy.height(), 300);

		const labelsShown = view.edgeLabels === 'lane' || view.edgeLabels === 'always';
		const needGap = {};
		cy.edges().forEach(e => {
			const label = e.data('label');
			if (!labelsShown || !label || e.source().data('row') !== e.target().data('row')) {
				return;
			}
			const id = e.source().id();
			needGap[id] = Math.max(needGap[id] || 0, Math.min(label.length * 5.8, 150) + 28);
		});

		function slots(keyOf, withLabels) {
			const widths = {};
			cells.forEach(cell => {
				const k = keyOf(cell);
				const gap = withLabels ? Math.max(gapX, needGap[cell.id] || 0) : gapX;
				widths[k] = Math.max(widths[k] || 0, cy.getElementById(cell.id).data('w') + gap);
			});
			const keys = Object.keys(widths).map(Number).sort((a, b) => a - b);
			const center = {};
			let x = 0;
			keys.forEach(k => {
				center[k] = x + widths[k] / 2;
				x += widths[k];
			});
			return { center: center, total: x };
		}

		const laneSlots = slots(cell => cell.r, false);
		let best = {
			vertical: true,
			slots: laneSlots,
			scale: Math.min(boxW / laneSlots.total, boxH / (cols * rowH))
		};
		for (let w = Math.min(cols, 3); w <= cols; w++) {
			const bands = Math.ceil(cols / w);
			const bandH = lanes * rowH + (bands > 1 ? rowH * 0.9 : 0);
			const colSlots = slots(cell => cell.c % w, true);
			const raw = Math.min(boxW / colSlots.total, boxH / (bands * bandH));
			const scale = bands > 1 ? raw * 0.82 : raw;
			if (scale > best.scale + 0.001) {
				best = { vertical: false, per: w, slots: colSlots, scale: scale, bandH: bandH };
			}
		}
		const pos = {};
		cells.forEach(cell => {
			if (best.vertical) {
				pos[cell.id] = { x: best.slots.center[cell.r], y: cell.c * rowH };
				return;
			}
			const band = Math.floor(cell.c / best.per);
			pos[cell.id] = { x: best.slots.center[cell.c % best.per], y: band * best.bandH + (cell.r - minRow) * rowH };
		});
		return pos;
	}

	function loopLayout(cy) {
		const primary = {};
		cy.nodes(':childless').forEach(n => {
			const o = n.data('order');
			if (Number.isFinite(o) && !primary[o]) {
				primary[o] = n;
			}
		});
		const steps = Object.keys(primary)
			.map(Number)
			.sort((a, b) => a - b)
			.map(o => primary[o]);
		const count = steps.length || 1;
		const radius = Math.max(220, count * 34);
		const pos = {};
		const angle = {};
		cy.nodes().data('ring', false);
		steps.forEach((n, i) => {
			const a = -Math.PI / 2 + i * 2 * Math.PI / count;
			angle[n.id()] = a;
			n.data('ring', true);
			pos[n.id()] = { x: radius * 1.45 * Math.cos(a), y: radius * Math.sin(a) };
		});
		const satellites = {};
		cy.nodes(':childless').forEach(n => {
			if (pos[n.id()]) {
				return;
			}
			const o = n.data('order');
			const anchors = n.neighborhood('node').filter(m => angle[m.id()] !== undefined);
			const key = Number.isFinite(o) && primary[o] ? primary[o].id() : (anchors.length ? anchors[0].id() : '_');
			(satellites[key] = satellites[key] || []).push(n);
		});
		Object.keys(satellites).forEach(key => {
			const list = satellites[key];
			const base = key === '_' ? 0 : angle[key];
			const parity = steps.indexOf(cy.getElementById(key)) % 2;
			list.forEach((n, i) => {
				const a = base + (i % 2 ? 0.1 : -0.1) * Math.min(i, 1);
				const r = radius * Math.max(0.16, 0.64 - 0.24 * (parity + i));
				pos[n.id()] = key === '_'
					? { x: (i - (list.length - 1) / 2) * 220, y: 0 }
					: { x: r * 1.45 * Math.cos(a), y: r * Math.sin(a) };
			});
		});
		return pos;
	}

	function gridLayout(cy, view) {
		const gap = 44;
		const head = 26;
		const pos = {};

		function place(group, x0, y0) {
			const kids = group.children();
			const subGroups = kids.filter(':parent');
			const leaves = kids.filter(':childless');
			let y = y0 + head;
			let maxW = 0;
			if (leaves.length) {
				const auto = view.autoPerRow ? (leaves.length > 4 ? 2 : 1) : 0;
				const per = (view.perRow && view.perRow[group.id()]) || auto || view.defaultPerRow || 3;
				let cw = 0;
				let ch = 0;
				leaves.forEach(l => {
					cw = Math.max(cw, l.data('w'));
					ch = Math.max(ch, l.data('h'));
				});
				cw += 26;
				ch += 22;
				leaves.forEach((l, i) => {
					pos[l.id()] = { x: x0 + (i % per) * cw + cw / 2, y: y + Math.floor(i / per) * ch + ch / 2 };
				});
				maxW = Math.min(per, leaves.length) * cw;
				y += Math.ceil(leaves.length / per) * ch;
			}
			if (subGroups.length) {
				if (leaves.length) {
					y += 16;
				}
				const per = (view.subPerRow && view.subPerRow[group.id()]) || 3;
				let rowX = x0;
				let rowH = 0;
				subGroups.forEach((sg, i) => {
					if (i > 0 && i % per === 0) {
						y += rowH + gap;
						rowX = x0;
						rowH = 0;
					}
					const box = place(sg, rowX, y);
					rowX += box.w + gap;
					rowH = Math.max(rowH, box.h);
					maxW = Math.max(maxW, rowX - gap - x0);
				});
				y += rowH;
			}
			return { w: maxW, h: y - y0 };
		}

		const tops = cy.nodes().orphans();
		const listed = new Set();
		const rows = (view.rows || [tops.map(n => n.id())]).map(r => r.slice());
		rows.forEach(r => r.forEach(id => listed.add(id)));
		const rest = tops.filter(n => !listed.has(n.id())).map(n => n.id());
		if (rest.length) {
			rows.push(rest);
		}
		let y = 0;
		rows.forEach(row => {
			let x = 0;
			let rowH = 0;
			row.forEach(id => {
				const n = cy.getElementById(id);
				if (!n.length) {
					return;
				}
				if (n.isParent()) {
					const box = place(n, x, y);
					x += box.w + gap * 1.8;
					rowH = Math.max(rowH, box.h);
				} else {
					pos[id] = { x: x + n.data('w') / 2, y: y + n.data('h') / 2 };
					x += n.data('w') + gap;
					rowH = Math.max(rowH, n.data('h'));
				}
			});
			y += rowH + gap * 1.9;
		});
		return pos;
	}

	function levelsLayout(cy) {
		const gapX = 40;
		const lineGap = 34;
		const levelGap = 78;
		const leaves = cy.nodes(':childless');
		const row = {};
		let maxH = 0;
		leaves.forEach(n => {
			row[n.id()] = Number.isFinite(n.data('row')) ? n.data('row') : 1;
			maxH = Math.max(maxH, n.data('h'));
		});
		for (let pass = 0; pass < 12; pass++) {
			let changed = false;
			cy.edges().forEach(e => {
				const rel = e.data('rel');
				if (rel !== 'implements' && rel !== 'inherits') {
					return;
				}
				const s = e.source().id();
				const t = e.target().id();
				if (row[t] >= row[s]) {
					row[s] = row[t] + 1;
					changed = true;
				}
			});
			if (!changed) {
				break;
			}
		}
		const distinct = Array.from(new Set(Object.values(row))).sort((a, b) => a - b);
		const rank = {};
		distinct.forEach((r, i) => {
			rank[r] = i;
		});
		const levels = distinct.map(() => []);
		leaves.forEach(n => levels[rank[row[n.id()]]].push(n));
		levels.forEach(l => l.sort((a, b) => (a.data('col') || 0) - (b.data('col') || 0)));
		const order = {};
		const levelOf = {};
		levels.forEach((l, li) => l.forEach((n, i) => {
			order[n.id()] = i / Math.max(1, l.length - 1);
			levelOf[n.id()] = li;
		}));
		for (let sweep = 0; sweep < 6; sweep++) {
			const seq = levels.map((l, i) => (sweep % 2 === 0 ? i : levels.length - 1 - i));
			seq.forEach(li => {
				const l = levels[li];
				const center = {};
				l.forEach(n => {
					const others = n.neighborhood('node').filter(m => levelOf[m.id()] !== undefined && levelOf[m.id()] !== li);
					center[n.id()] = others.length
						? others.reduce((sum, m) => sum + order[m.id()], 0) / others.length
						: order[n.id()];
				});
				l.sort((a, b) => center[a.id()] - center[b.id()]);
				l.forEach((n, i) => {
					order[n.id()] = i / Math.max(1, l.length - 1);
				});
			});
		}

		function pack(budget) {
			const result = [];
			let width = 0;
			let height = 0;
			levels.forEach(l => {
				const lines = [];
				let current = [];
				let w = 0;
				l.forEach(n => {
					const nw = n.data('w') + gapX;
					if (current.length && w + nw > budget) {
						lines.push({ nodes: current, w: w });
						current = [];
						w = 0;
					}
					current.push(n);
					w += nw;
				});
				if (current.length) {
					lines.push({ nodes: current, w: w });
				}
				lines.forEach(line => {
					width = Math.max(width, line.w - gapX);
				});
				height += lines.length * (maxH + lineGap) + levelGap - lineGap;
				result.push(lines);
			});
			return { levels: result, width: width, height: height };
		}

		const boxW = Math.max(cy.width(), 300);
		const boxH = Math.max(cy.height(), 300);
		let best = null;
		[2600, 2000, 1600, 1300, 1100, 950, 800, 650, 500].forEach(budget => {
			const packed = pack(budget);
			const scale = Math.min(boxW / (packed.width + 60), boxH / (packed.height + 60), 1.2);
			if (!best || scale > best.scale + 0.01) {
				best = Object.assign(packed, { scale: scale });
			}
		});
		const pos = {};
		let y = 0;
		best.levels.forEach(lines => {
			lines.forEach(line => {
				let x = -(line.w - gapX) / 2;
				line.nodes.forEach(n => {
					pos[n.id()] = { x: x + n.data('w') / 2, y: y };
					x += n.data('w') + gapX;
				});
				y += maxH + lineGap;
			});
			y += levelGap - lineGap;
		});
		return pos;
	}

	function fitView(cy) {
		cy.fit(undefined, 30);
		if (cy.zoom() > 1.2) {
			cy.zoom(1.2);
			cy.center();
		}
	}

	function markRowArcs(cy) {
		const leaves = cy.nodes(':childless');
		cy.edges().forEach(e => {
			const s = e.source().position();
			const t = e.target().position();
			const between = Math.abs(t.y - s.y) < 8 ? leaves.filter(n => {
				const p = n.position();
				return n.id() !== e.source().id() && n.id() !== e.target().id()
					&& Math.abs(p.y - s.y) < 8 && p.x > Math.min(s.x, t.x) && p.x < Math.max(s.x, t.x);
			}).length : 0;
			if (between) {
				e.data('arc', -50 - 14 * Math.min(between, 4));
				e.addClass('arc');
			} else {
				e.removeClass('arc');
			}
		});
	}

	function markArcs(cy, levels) {
		if (levels) {
			markRowArcs(cy);
			return;
		}
		cy.edges().forEach(e => {
			const s = e.source().position();
			const t = e.target().position();
			const dx = t.x - s.x;
			const dy = t.y - s.y;
			const horizontal = Math.abs(dy) < 8;
			const vertical = Math.abs(dx) < 8;
			const far = Math.hypot(dx, dy) > 300;
			const backwards = (horizontal && dx < -8) || (vertical && dy < -8);
			if ((horizontal || vertical) && (backwards || far)) {
				e.data('arc', backwards ? (vertical ? -170 : 90) : -70);
				e.addClass('arc');
			} else {
				e.removeClass('arc');
			}
		});
	}

	function markLabels(inst) {
		const mode = inst.view.edgeLabels;
		inst.cy.edges().forEach(e => {
			let on = mode === 'always';
			if (mode === 'lane') {
				on = e.source().data('row') === e.target().data('row');
			} else if (mode === 'event') {
				on = e.data('rel') === 'event';
			} else if (mode === 'ring') {
				on = !!(e.source().data('ring') && e.target().data('ring'));
			}
			if (on) {
				e.addClass('lbl');
			} else {
				e.removeClass('lbl');
			}
		});
	}

	function runLayout(inst) {
		const cy = inst.cy;
		const mode = inst.mode;
		if (mode === 'cose') {
			cy.edges().removeClass('arc');
			cy.layout({
				name: 'cose',
				animate: false,
				randomize: true,
				fit: true,
				padding: 30,
				nodeDimensionsIncludeLabels: true,
				nodeRepulsion: () => 9000,
				idealEdgeLength: () => 90,
				edgeElasticity: () => 90,
				nestingFactor: 1.1,
				gravity: 0.35,
				numIter: 2500,
				componentSpacing: 80
			}).run();
			markLabels(inst);
			return;
		}
		let pos;
		if (mode === 'columns') {
			pos = columnsLayout(cy, inst.view);
		} else if (mode === 'loop') {
			pos = loopLayout(cy);
		} else if (mode === 'levels') {
			pos = levelsLayout(cy);
		} else {
			pos = gridLayout(cy, inst.view);
		}
		cy.layout({
			name: 'preset',
			positions: n => pos[n.id()] || { x: 0, y: 0 },
			fit: false,
			animate: false
		}).run();
		markArcs(cy, mode === 'levels');
		markLabels(inst);
		fitView(cy);
	}

	function clearHighlight(cy) {
		cy.elements().removeClass('faded hl');
	}

	function highlight(cy, node) {
		const hood = node.closedNeighborhood();
		cy.elements().addClass('faded');
		hood.removeClass('faded');
		hood.nodes().ancestors().removeClass('faded');
		node.descendants().removeClass('faded');
		node.ancestors().removeClass('faded');
		hood.edges().addClass('hl');
		node.addClass('hl');
	}

	function createDetails() {
		details = document.createElement('aside');
		details.className = 'details';
		details.hidden = true;
		details.setAttribute('aria-live', 'polite');
		details.innerHTML = '<button class="details-close" type="button">×</button>'
			+ '<div class="details-kind"><i></i><span></span></div><h3></h3>'
			+ '<div class="details-sub"></div><p class="details-info"></p>'
			+ '<div class="details-path"><code></code><button type="button"></button></div>'
			+ '<div class="details-systems"></div><div class="details-links"></div>';
		const close = details.querySelector('.details-close');
		close.setAttribute('aria-label', UI.close);
		close.addEventListener('click', hideDetails);
		const copy = details.querySelector('.details-path button');
		copy.textContent = UI.copyPath;
		copy.addEventListener('click', () => {
			const text = details.querySelector('.details-path code').textContent;
			if (navigator.clipboard) {
				navigator.clipboard.writeText(text).catch(() => {});
			}
		});
		document.body.appendChild(details);
	}

	function showDetails(inst, node) {
		const d = node.data();
		detailsOwner = inst;
		const kindNames = inst.view.classes ? UI.classKinds : UI.kinds;
		details.querySelector('.details-kind i').style.background = kindColor(d.kind);
		details.querySelector('.details-kind span').textContent = kindNames[d.kind] || UI.kinds[d.kind] || d.kind || '';
		details.querySelector('h3').textContent = d.label || d.id;
		const sub = details.querySelector('.details-sub');
		sub.textContent = d.sub || '';
		sub.hidden = !d.sub;
		const info = details.querySelector('.details-info');
		info.innerHTML = richText(d.info || '');
		info.hidden = !d.info;
		const path = details.querySelector('.details-path');
		path.querySelector('code').textContent = d.path || '';
		path.hidden = !d.path;
		const links = details.querySelector('.details-links');
		links.innerHTML = '';
		const groups = [
			[UI.incoming, node.incomers('edge'), e => e.source()],
			[UI.outgoing, node.outgoers('edge'), e => e.target()]
		];
		if (node.isParent()) {
			groups.push([UI.inside, node.children(), n => n]);
		}
		groups.forEach(([title, items, pick]) => {
			if (!items.length) {
				return;
			}
			const h = document.createElement('h4');
			h.textContent = title;
			const ul = document.createElement('ul');
			items.forEach(item => {
				const other = pick(item);
				const li = document.createElement('li');
				const b = document.createElement('button');
				b.type = 'button';
				b.textContent = other.data('label') || other.id();
				b.addEventListener('click', () => focusNode(inst, other));
				li.appendChild(b);
				if (item.isEdge && item.isEdge() && item.data('label')) {
					const s = document.createElement('small');
					s.textContent = ' ' + item.data('label');
					li.appendChild(s);
				}
				ul.appendChild(li);
			});
			links.appendChild(h);
			links.appendChild(ul);
		});
		const sysBox = details.querySelector('.details-systems');
		sysBox.innerHTML = '';
		const linked = systemInst && inst !== systemInst ? (OVERVIEW_SYSTEMS[inst.name + ':' + d.id] || []) : [];
		linked.forEach(s => {
			const b = document.createElement('button');
			b.type = 'button';
			b.textContent = linked.length > 1 ? UI.openNamed + s.title : UI.openSystem;
			b.addEventListener('click', () => openSystem(s.id));
			sysBox.appendChild(b);
		});
		sysBox.hidden = !linked.length;
		details.hidden = false;
	}

	function hideDetails() {
		details.hidden = true;
		if (detailsOwner) {
			detailsOwner.cy.nodes().unselect();
		}
		detailsOwner = null;
	}

	function focusNode(inst, node) {
		inst.cy.nodes().unselect();
		node.select();
		inst.cy.animate({ center: { eles: node }, zoom: Math.max(inst.cy.zoom(), 1) }, { duration: 300 });
		showDetails(inst, node);
	}

	function hint(inst, text) {
		inst.hint.textContent = text;
		inst.hint.classList.add('show');
		clearTimeout(inst.hintTimer);
		inst.hintTimer = setTimeout(() => inst.hint.classList.remove('show'), 1400);
	}

	function fullscreenElement() {
		return document.fullscreenElement || document.webkitFullscreenElement || null;
	}

	function toggleFullscreen(box) {
		if (fullscreenElement()) {
			(document.exitFullscreen || document.webkitExitFullscreen).call(document);
			return;
		}
		const request = box.requestFullscreen || box.webkitRequestFullscreen;
		if (request) {
			request.call(box);
		}
	}

	function button(toolbar, text, onClick) {
		const b = document.createElement('button');
		b.type = 'button';
		b.textContent = text;
		b.addEventListener('click', onClick);
		toolbar.appendChild(b);
		return b;
	}

	function buildToolbar(inst) {
		const toolbar = document.createElement('div');
		toolbar.className = 'graph-toolbar';
		inst.box.insertBefore(toolbar, inst.box.firstChild);
		button(toolbar, UI.fit, () => fitView(inst.cy));
		button(toolbar, UI.resetLayout, () => runLayout(inst));
		if (inst.view.alt) {
			const toggle = button(toolbar, UI.layoutGrid, () => {
				inst.mode = inst.mode === inst.view.alt ? inst.view.layout : inst.view.alt;
				toggle.textContent = inst.mode === 'cose' ? UI.layoutForce : UI.layoutGrid;
				runLayout(inst);
			});
		}
		button(toolbar, UI.fullscreen, () => toggleFullscreen(inst.box));
		if (inst.view.filters) {
			const sep = document.createElement('span');
			sep.className = 'sep';
			toolbar.appendChild(sep);
			inst.cy.nodes().orphans().filter(':parent').forEach(group => {
				const label = document.createElement('label');
				const box = document.createElement('input');
				box.type = 'checkbox';
				box.checked = true;
				box.addEventListener('change', () => {
					const all = group.union(group.descendants());
					if (box.checked) {
						all.removeClass('hidden');
					} else {
						all.addClass('hidden');
					}
				});
				label.appendChild(box);
				label.appendChild(document.createTextNode(group.data('label')));
				toolbar.appendChild(label);
			});
		}
		if (inst.view.search) {
			const input = document.createElement('input');
			input.type = 'search';
			input.placeholder = UI.searchPlaceholder;
			const listId = 'list-' + inst.name;
			input.setAttribute('list', listId);
			const list = document.createElement('datalist');
			list.id = listId;
			const labels = new Set();
			inst.cy.nodes().forEach(n => {
				labels.add(n.data('label'));
				if (n.data('sub')) {
					labels.add(n.data('sub'));
				}
			});
			Array.from(labels).sort().forEach(l => {
				const o = document.createElement('option');
				o.value = l;
				list.appendChild(o);
			});
			const find = () => {
				const q = input.value.trim().toLowerCase();
				inst.cy.nodes().removeClass('match');
				if (!q) {
					return;
				}
				const hits = inst.cy.nodes().filter(n => {
					const d = n.data();
					return [d.label, d.sub, d.path].some(v => v && String(v).toLowerCase().includes(q));
				});
				if (!hits.length) {
					hint(inst, UI.nothingFound);
					return;
				}
				hits.addClass('match');
				if (hits.length === 1) {
					focusNode(inst, hits[0]);
				} else {
					inst.cy.animate({ fit: { eles: hits, padding: 80 } }, { duration: 300 });
				}
			};
			input.addEventListener('change', find);
			input.addEventListener('keydown', e => {
				if (e.key === 'Enter') {
					find();
				}
			});
			toolbar.appendChild(input);
			toolbar.appendChild(list);
		}
	}

	function guardWheel(inst) {
		inst.box.addEventListener('mousedown', () => {
			inst.active = true;
		});
		inst.box.addEventListener('mouseleave', () => {
			inst.active = false;
		});
		inst.box.addEventListener('wheel', e => {
			if (!inst.container.contains(e.target)) {
				return;
			}
			if (inst.active || e.ctrlKey || e.metaKey || fullscreenElement() === inst.box) {
				return;
			}
			e.stopPropagation();
			hint(inst, UI.wheelHint);
		}, { capture: true, passive: true });
	}

	function createGraph(box) {
		const name = box.getAttribute('data-view');
		const isSystem = name === 'system';
		const graph = isSystem ? { nodes: [], edges: [] } : graphs()[name];
		let container = box.querySelector('.graph');
		if (!container) {
			container = document.createElement('div');
			container.className = 'graph';
			box.appendChild(container);
		}
		if (!graph) {
			container.classList.add('graph-empty');
			container.textContent = UI.noData + ' ' + name;
			return;
		}
		const view = isSystem ? SYSTEM_VIEW : Object.assign({ layout: 'columns', edgeLabels: 'always' }, graph.view);
		if (view.tall) {
			container.classList.add('tall');
		}
		const converted = toElements(graph);
		if (converted.dropped.length) {
			console.warn('[' + name + '] dropped:', converted.dropped.join('; '));
		}
		const cy = cytoscape({
			container: container,
			elements: converted.elements,
			style: buildStyle(view),
			minZoom: 0.15,
			maxZoom: 3,
			boxSelectionEnabled: false,
			selectionType: 'single'
		});
		const inst = { name: name, box: box, container: container, cy: cy, view: view, mode: view.layout };
		inst.hint = document.createElement('div');
		inst.hint.className = 'graph-hint';
		box.appendChild(inst.hint);
		instances.push(inst);
		if (isSystem) {
			systemInst = inst;
		}
		runLayout(inst);
		buildToolbar(inst);
		guardWheel(inst);
		cy.on('mouseover', 'node', e => highlight(cy, e.target));
		cy.on('mouseout', 'node', () => {
			clearHighlight(cy);
			const selected = cy.$('node:selected');
			if (selected.length) {
				highlight(cy, selected[0]);
			}
		});
		cy.on('tap', 'node', e => {
			highlight(cy, e.target);
			showDetails(inst, e.target);
		});
		cy.on('tap', e => {
			if (e.target === cy) {
				clearHighlight(cy);
				hideDetails();
			}
		});
		cy.on('dragfree', 'node', () => markArcs(cy, inst.mode === 'levels'));
		console.info('[' + name + '] nodes=' + cy.nodes().length + ' edges=' + cy.edges().length);
	}

	function restyleAll() {
		instances.forEach(inst => inst.cy.style(buildStyle(inst.view)));
	}

	function swatch(color, extra) {
		return '<i style="' + (extra || '') + 'border-color:' + color + ';background:' + mix(color, token('--graph-bg'), tint()) + '"></i>';
	}

	function renderLegend() {
		document.querySelectorAll('[data-legend]').forEach(el => {
			const names = (el.getAttribute('data-legend') || '').split(/[\s,]+/).filter(Boolean);
			const source = names.length ? names.map(n => graphs()[n]).filter(Boolean) : Object.values(graphs());
			const used = new Set();
			let groups = false;
			let dashed = false;
			source.forEach(g => {
				g.nodes.forEach(n => {
					if (n.kind === 'group') {
						groups = true;
					} else {
						used.add(n.kind || 'core');
					}
				});
				g.edges.forEach(e => {
					dashed = dashed || !!e.dashed;
				});
			});
			let html = KIND_ORDER.filter(k => used.has(k))
				.map(k => '<span>' + swatch(kindColor(k)) + escapeHtml(UI.kinds[k]) + '</span>')
				.join('');
			if (groups) {
				html += '<span><i style="border-style:dashed;border-color:' + token('--group-border') + '"></i>' + escapeHtml(UI.legendGroup) + '</span>';
			}
			if (dashed) {
				html += '<span><b class="ln dashed"></b>' + escapeHtml(UI.legendDashed) + '</span>';
			}
			el.innerHTML = html;
		});
	}

	function renderClassLegend() {
		document.querySelectorAll('[data-legend-classes]').forEach(el => {
			const used = new Set();
			const rels = new Set();
			systemList().forEach(s => {
				s.graph.nodes.forEach(n => used.add(n.kind));
				s.graph.edges.forEach(e => rels.add(e.rel));
			});
			const kinds = CLASS_KINDS.filter(k => used.has(k)).map(k => {
				const dashed = k === 'interface' ? 'border-style:dashed;' : '';
				return '<span>' + swatch(kindColor(k), dashed) + escapeHtml(UI.classKinds[k]) + '</span>';
			}).join('');
			const lines = RELATIONS.filter(([rel]) => rels.has(rel))
				.map(([rel, line, tip]) => '<span><b class="ln ' + line + '"></b><b class="tip">' + tip + '</b>' + escapeHtml(UI.relations[rel]) + '</span>')
				.join('');
			el.innerHTML = kinds + lines;
		});
	}

	function commonPrefix(paths) {
		if (!paths.length) {
			return '';
		}
		const split = paths.map(p => p.split('/'));
		const first = split[0];
		let n = 0;
		while (n < first.length - 1 && split.every(parts => parts.length - 1 > n && parts[n] === first[n])) {
			n += 1;
		}
		return n ? first.slice(0, n).join('/') + '/' : '';
	}

	let folderPrefix = '';

	function shortFolders(s) {
		return (s.folders || []).map(f => f.startsWith(folderPrefix) ? f.slice(folderPrefix.length) : f).join(', ');
	}

	function systemLayers() {
		const order = (window.DATA && DATA.systemLayers) ? DATA.systemLayers.slice() : [];
		systemList().forEach(s => {
			if (!order.includes(s.layer)) {
				order.push(s.layer);
			}
		});
		return order;
	}

	function systemMatches(s, q) {
		if (!q) {
			return true;
		}
		const words = [s.title, s.id, shortFolders(s)]
			.concat(s.graph.nodes.map(n => n.label), s.others || []);
		return words.join('\n').toLowerCase().includes(q);
	}

	function buildSystemsMarkup(host) {
		const cols = UI.classColumns.map(c => '<th>' + escapeHtml(c) + '</th>').join('');
		host.innerHTML = '<div class="sys-layout">'
			+ '<nav class="sys-nav"><input type="search" class="sys-filter"><select class="sys-select"></select><div class="sys-list"></div></nav>'
			+ '<article class="sys-card"><div class="sys-layer"></div><h3></h3><div class="sys-folders"></div><p class="sys-summary"></p>'
			+ '<div class="sys-extend"><h4></h4><p></p></div>'
			+ '<div class="legend" data-legend-classes></div>'
			+ '<div class="graph-box" data-view="system"><div class="graph"></div></div>'
			+ '<div class="sys-abstractions-wrap"><h4></h4><ul class="sys-abstractions"></ul></div>'
			+ '<h4 class="sys-classes-title"></h4><div class="table-wrap"><table class="sys-classes"><thead><tr>' + cols + '</tr></thead><tbody></tbody></table></div>'
			+ '<div class="sys-others"><h4></h4><ul></ul></div></article></div>';
		host.querySelector('.sys-nav').setAttribute('aria-label', UI.systems);
		host.querySelector('.sys-filter').placeholder = UI.systemFilter;
		host.querySelector('.sys-select').setAttribute('aria-label', UI.system);
		host.querySelector('.sys-extend h4').textContent = UI.extend;
		host.querySelector('.sys-abstractions-wrap h4').textContent = UI.abstractions;
		host.querySelector('.sys-classes-title').textContent = UI.classes;
		host.querySelector('.sys-others h4').textContent = UI.others;
	}

	function renderSystemList(host) {
		const q = host.querySelector('.sys-filter').value.trim().toLowerCase();
		const list = host.querySelector('.sys-list');
		const select = host.querySelector('.sys-select');
		list.innerHTML = '';
		select.innerHTML = '';
		systemLayers().forEach(layer => {
			const items = systemList().filter(s => s.layer === layer && systemMatches(s, q));
			if (!items.length) {
				return;
			}
			const head = document.createElement('div');
			head.className = 'sys-group';
			head.textContent = layer;
			list.appendChild(head);
			const group = document.createElement('optgroup');
			group.label = layer;
			items.forEach(s => {
				const b = document.createElement('button');
				b.type = 'button';
				b.className = 'sys-item';
				b.dataset.id = s.id;
				b.setAttribute('aria-current', String(s.id === currentSystem));
				b.title = shortFolders(s);
				b.innerHTML = escapeHtml(s.title) + '<small>' + escapeHtml(shortFolders(s)) + '</small>';
				b.addEventListener('click', () => selectSystem(s.id, true));
				list.appendChild(b);
				const o = document.createElement('option');
				o.value = s.id;
				o.textContent = layer + ': ' + s.title;
				group.appendChild(o);
			});
			select.appendChild(group);
		});
		if (!list.children.length) {
			list.innerHTML = '<p class="caption">' + escapeHtml(UI.nothingFound) + '</p>';
		}
		select.value = currentSystem || '';
	}

	function selectSystem(id, updateHash) {
		const all = systemList();
		const s = all.find(x => x.id === id) || all[0];
		const card = document.querySelector('.sys-card');
		if (!s || !card) {
			return;
		}
		currentSystem = s.id;
		card.querySelector('.sys-layer').textContent = s.layer;
		card.querySelector('h3').textContent = s.title;
		card.querySelector('.sys-folders').innerHTML = (s.folders || []).map(f => '<code>' + escapeHtml(f) + '</code>').join('');
		card.querySelector('.sys-summary').innerHTML = richText(s.summary || '');
		const extend = card.querySelector('.sys-extend');
		extend.querySelector('p').innerHTML = richText(s.extend || '');
		extend.hidden = !s.extend;
		const nodes = s.graph.nodes.slice().sort((a, b) => ((a.row || 0) - (b.row || 0)) || ((a.col || 0) - (b.col || 0)));
		const abstractions = nodes.filter(n => n.kind === 'interface' || n.kind === 'abstract');
		card.querySelector('.sys-abstractions').innerHTML = abstractions
			.map(n => '<li><code>' + escapeHtml(n.label) + '</code>: ' + richText(n.info || '') + '</li>')
			.join('');
		card.querySelector('.sys-abstractions-wrap').hidden = !abstractions.length;
		card.querySelector('.sys-classes tbody').innerHTML = nodes.map(n => '<tr><td><code class="nb">' + breakable(escapeHtml(n.label)) + '</code></td><td>'
			+ escapeHtml(UI.classKinds[n.kind] || n.kind || '') + '</td><td>' + richTextBreakable(n.info || '') + '</td><td>'
			+ (n.path ? '<code class="path">' + breakable(escapeHtml(n.path)).replace(/\//g, '/<wbr>') + '</code>' : '') + '</td></tr>').join('');
		const others = card.querySelector('.sys-others');
		others.querySelector('ul').innerHTML = (s.others || []).map(o => '<li>' + richText(o) + '</li>').join('');
		others.hidden = !(s.others && s.others.length);
		document.querySelectorAll('.sys-item').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === s.id)));
		document.querySelector('.sys-select').value = s.id;
		if (systemInst) {
			if (detailsOwner === systemInst) {
				hideDetails();
			}
			const converted = toElements(s.graph);
			if (converted.dropped.length) {
				console.warn('[system ' + s.id + '] dropped:', converted.dropped.join('; '));
			}
			systemInst.cy.elements().remove();
			systemInst.cy.add(converted.elements);
			runLayout(systemInst);
		}
		if (updateHash) {
			history.replaceState(null, '', '#sys-' + s.id);
		}
		if (DEBUG && systemInst) {
			console.info('[system] ' + s.id + ' nodes=' + systemInst.cy.nodes().length + ' edges=' + systemInst.cy.edges().length);
		}
	}

	function systemsSection() {
		const host = document.querySelector('[data-systems]');
		return host ? host.closest('section') || host : null;
	}

	function openSystem(id) {
		if (fullscreenElement()) {
			(document.exitFullscreen || document.webkitExitFullscreen).call(document);
		}
		hideDetails();
		selectSystem(id, true);
		const section = systemsSection();
		if (section) {
			section.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}

	function systemFromLocation() {
		if (PARAMS.get('sys')) {
			return PARAMS.get('sys');
		}
		const m = location.hash.match(/^#sys-(.+)$/);
		return m ? decodeURIComponent(m[1]) : null;
	}

	function initSystems() {
		const host = document.querySelector('[data-systems]');
		if (!host || !systemList().length) {
			return;
		}
		folderPrefix = commonPrefix([].concat.apply([], systemList().map(s => s.folders || [])));
		systemList().forEach(s => (s.links || []).forEach(link => {
			const key = link.graph + ':' + link.node;
			(OVERVIEW_SYSTEMS[key] = OVERVIEW_SYSTEMS[key] || []).push(s);
		}));
		buildSystemsMarkup(host);
		createGraph(host.querySelector('.graph-box[data-view="system"]'));
		host.querySelector('.sys-filter').addEventListener('input', () => renderSystemList(host));
		host.querySelector('.sys-select').addEventListener('change', e => selectSystem(e.target.value, true));
		const fromUrl = systemFromLocation();
		renderSystemList(host);
		const first = systemList()[0];
		selectSystem(fromUrl || (first && first.id), false);
		if (fromUrl && location.hash) {
			systemsSection().scrollIntoView({ block: 'start' });
		}
		window.addEventListener('hashchange', () => {
			const id = systemFromLocation();
			if (id) {
				selectSystem(id, false);
				systemsSection().scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		});
	}

	const THEMES = ['auto', 'light', 'dark'];

	function themeButton() {
		let b = document.getElementById('themeToggle');
		if (!b) {
			const hero = document.querySelector('.hero-inner') || document.body;
			b = document.createElement('button');
			b.id = 'themeToggle';
			b.className = 'theme-toggle';
			b.type = 'button';
			hero.insertBefore(b, hero.firstChild);
		}
		return b;
	}

	function applyTheme(theme) {
		if (theme === 'auto') {
			root.removeAttribute('data-theme');
		} else {
			root.setAttribute('data-theme', theme);
		}
		themeButton().textContent = UI.theme + ': ' + UI.themeNames[theme];
		renderLegend();
		renderClassLegend();
		restyleAll();
	}

	function initTheme() {
		let theme = 'auto';
		const fromQuery = PARAMS.get('theme');
		if (THEMES.includes(fromQuery)) {
			theme = fromQuery;
		} else {
			try {
				const saved = localStorage.getItem(THEME_KEY);
				if (THEMES.includes(saved)) {
					theme = saved;
				}
			} catch (e) {
			}
		}
		applyTheme(theme);
		themeButton().addEventListener('click', () => {
			const current = root.getAttribute('data-theme') || 'auto';
			const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
			try {
				localStorage.setItem(THEME_KEY, next);
			} catch (e) {
			}
			applyTheme(next);
		});
		matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
			renderLegend();
			renderClassLegend();
			restyleAll();
		});
	}

	function onFullscreenChange() {
		const fs = fullscreenElement();
		(fs || document.body).appendChild(details);
		instances.forEach(inst => {
			inst.cy.resize();
			if (fs === inst.box || !fs) {
				fitView(inst.cy);
			}
		});
	}

	window.addEventListener('load', () => {
		if (typeof cytoscape !== 'function') {
			console.error('cytoscape is not loaded');
			return;
		}
		const lang = ((window.DATA && DATA.lang) || root.lang || 'en').toLowerCase().split('-')[0];
		UI = merge(UI_BASE[lang] || UI_BASE.en, (window.DATA && DATA.ui) || {});
		createDetails();
		document.querySelectorAll('.graph-box[data-view]').forEach(box => {
			if (box.getAttribute('data-view') !== 'system') {
				createGraph(box);
			}
		});
		initSystems();
		initTheme();
		document.addEventListener('keydown', e => {
			if (e.key === 'Escape') {
				hideDetails();
			}
		});
		document.addEventListener('fullscreenchange', onFullscreenChange);
		document.addEventListener('webkitfullscreenchange', onFullscreenChange);
		if (DEBUG) {
			document.querySelectorAll('.graph-box[data-view]').forEach(box => {
				const r = box.getBoundingClientRect();
				console.info('[pos] ' + box.getAttribute('data-view') + ' top=' + Math.round(r.top + scrollY) + ' height=' + Math.round(r.height));
			});
			console.info('[width] inner=' + innerWidth + ' scroll=' + document.documentElement.scrollWidth);
		}
		let resizeTimer = 0;
		window.addEventListener('resize', () => {
			clearTimeout(resizeTimer);
			resizeTimer = setTimeout(() => instances.forEach(inst => inst.cy.resize()), 150);
		});
	});
})();
