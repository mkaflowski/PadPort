/* Demons Roots lower-screen panel, read-only: dialogue history and party status in two tabs.
   Battle switches to the party tab by itself and back afterwards, unless the player picked a tab. */
(() => {
    'use strict';
    const text = window.PadPortI18n.text;
    document.documentElement.lang = PadPortI18n.language;
    const el = id => document.getElementById(id);
    const node = (tag, value, css) => { const n = document.createElement(tag); if (value != null) n.textContent = value; if (css) n.className = css; return n; };
    const PNG = url => typeof url === 'string' && url.startsWith('data:image/png;base64,');
    const entries = new Map(), cards = new Map(), chips = new Map();
    let state = null, fontKey = '', fontGeneration = 0, gameFaces = [];
    let tab = 'log', autoParty = false, newest = 0, firstLog = true;

    function applyGameFonts(paths) {
        if (typeof FontFace !== 'function' || !document.fonts) return;
        const files = Array.isArray(paths) ? paths.filter(p => typeof p === 'string').slice(0, 8) : [];
        const key = JSON.stringify(files);
        if (key === fontKey) return;
        fontKey = key;
        const generation = ++fontGeneration;
        Promise.all(files.map((file, i) => new FontFace('PadPortGameFont' + generation + '_' + i,
            'url(' + JSON.stringify('game-font?path=' + encodeURIComponent(file)) + ')').load().catch(() => null)))
            .then(faces => {
                if (generation !== fontGeneration) return;   // a newer font request won
                for (const old of gameFaces) document.fonts.delete(old);
                gameFaces = faces.filter(Boolean);
                for (const loaded of gameFaces) document.fonts.add(loaded);
                if (gameFaces.length) document.documentElement.style.setProperty('--game-font', gameFaces.map(f => f.family).join(', ') + ', serif');
                else document.documentElement.style.removeProperty('--game-font');
            }).catch(() => {});
    }
    function image(key, css) {
        const url = state.images?.[key];
        if (!PNG(url)) return null;
        const img = node('img', null, css); img.src = url; img.alt = ''; return img;
    }
    /** Sets a small picture once per image key; an unloaded key keeps the last good picture. */
    function setFace(holder, record, key) {
        const url = state.images?.[key];
        if (!PNG(url) || record.faceUrl === url) { holder.hidden = !record.faceUrl; return; }
        record.faceUrl = url;
        const img = node('img'); img.alt = ''; img.src = url;
        holder.replaceChildren(img); holder.hidden = false;
    }

    // --- Tabs ----------------------------------------------------------------------------------
    const buttons = {};
    function buildTabs() {
        const tabs = el('tabs');
        for (const [id, label] of [['log', text('dr_dialogue')], ['party', text('dual_party')]]) {
            const button = node('button', label); button.type = 'button';
            button.setAttribute('role', 'tab');
            button.onclick = () => { autoParty = false; show(id); };
            buttons[id] = button; tabs.append(button);
        }
        el('latest').textContent = text('dr_latest');
        el('latest').onclick = () => { scrollToEnd(); el('latest').hidden = true; };
        el('logView').onscroll = () => { if (atEnd()) el('latest').hidden = true; };
        el('reserveTitle').textContent = text('dr_reserve');
        el('othersTitle').textContent = text('dr_other_parties');
        el('empty').textContent = text('dr_log_empty');
    }
    /** Before the game really starts (title, intro map, no lines and no party yet): only the title. */
    function idle(data) {
        return !data || data.mode === 'waiting' ||
            !(data.log?.length || data.party?.length || data.reserve?.length || data.others?.length);
    }
    function show(id) {
        const changed = tab !== id;
        tab = id;
        for (const [key, button] of Object.entries(buttons)) button.setAttribute('aria-selected', String(key === id));
        el('tabs').className = id === 'party' ? 'party' : '';
        const waiting = idle(state);
        el('logView').hidden = waiting || id !== 'log';
        el('partyView').hidden = waiting || id !== 'party';
        if (id !== 'log') el('latest').hidden = true;
        else if (changed && !waiting) { scrollToEnd(); el('latest').hidden = true; }
    }

    // --- Dialogue ------------------------------------------------------------------------------
    const view = () => el('logView');
    function atEnd() {
        const v = view();
        return (Number(v.scrollHeight) || 0) - (Number(v.scrollTop) || 0) - (Number(v.clientHeight) || 0) < 48;
    }
    function scrollToEnd() { const v = view(); v.scrollTop = Number(v.scrollHeight) || 0; }
    /** A steady colour per speaker name, so the eye can follow who talks. */
    function hue(name) {
        let h = 0;
        for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) % 360;
        return 'hsl(' + h + ' 70% 72%)';
    }
    function makeEntry(id) {
        const record = {id, row: node('div', null, 'entry'), face: node('span', null, 'face'), body: node('div', null, 'body'),
            speaker: node('div', null, 'speaker'), line: node('div', null, 'line'), faceUrl: ''};
        record.face.hidden = true;
        record.body.append(record.speaker, record.line);
        record.row.append(record.face, record.body);
        return record;
    }
    function renderLog(data) {
        const wasAtEnd = atEnd(), list = el('log'), seen = new Set(), lines = Array.isArray(data.log) ? data.log : [];
        lines.forEach((entry, index) => {
            let record = entries.get(entry.id);
            if (!record) { record = makeEntry(entry.id); entries.set(entry.id, record); }
            seen.add(entry.id);
            if (record.speaker.textContent !== entry.name) record.speaker.textContent = entry.name || '';
            record.speaker.hidden = !entry.name;
            if (record.line.textContent !== entry.text) record.line.textContent = entry.text || '';
            setFace(record.face, record, entry.portrait);
            if (!record.faceUrl && entry.name) {
                // No portrait (NPC, narrator voice): an initial instead of an empty circle.
                const initial = Array.from(entry.name)[0].toUpperCase();
                if (record.face.textContent !== initial) record.face.textContent = initial;
                record.face.hidden = false;
            }
            const before = lines[index - 1];
            const grouped = !!entry.name && before?.name === entry.name;
            record.row.className = 'entry' + (entry.name ? '' : ' narration') + (grouped ? ' cont' : '') +
                (!record.faceUrl && entry.name ? ' initial' : '') + (entry.id === data.speaking ? ' current' : '');
            if (entry.name && record.colour !== entry.name) { record.colour = entry.name; record.row.style?.setProperty('--who', hue(entry.name)); }
            if (list.children[index] !== record.row) list.insertBefore(record.row, list.children[index] || null);
        });
        for (const [id, record] of entries) if (!seen.has(id)) { record.row.remove(); entries.delete(id); }
        el('empty').hidden = lines.length > 0;
        const last = lines.length ? lines[lines.length - 1].id : 0;
        if (last !== newest) {
            newest = last;
            // Follow new lines unless the player scrolled up to read; then offer a jump down.
            if (tab === 'log' && (wasAtEnd || firstLog)) scrollToEnd();
            else if (tab === 'log' && last) el('latest').hidden = false;
        }
        if (lines.length) firstLog = false;
    }

    // --- Party ---------------------------------------------------------------------------------
    function makeCard(id) {
        const record = {id, card: node('div', null, 'actor'), photo: node('span', null, 'face'), title: node('div', null, 'who'),
            name: node('span', null, 'name'), level: node('span', null, 'level'), gauges: [], states: node('div', null, 'states'),
            gear: node('div', null, 'gear'), imageUrl: '', pendingUrl: '', imageKey: '', imageGeneration: 0};
        record.photo.hidden = true;
        record.title.append(record.name, record.level);
        const head = node('div', null, 'head'); head.append(record.photo, record.title);
        record.card.append(head);
        for (const css of ['hp', 'mp']) {
            const label = node('div', null, 'gauge'), caption = node('span'), value = node('span', null, 'value'), bar = node('progress', null, css);
            label.append(caption, value);
            record.gauges.push({caption, value, bar}); record.card.append(label, bar);
        }
        record.card.append(record.states, record.gear);
        record.card.setAttribute('role', 'group');
        return record;
    }
    /** Stable portraits: decode the new face off-screen, keep the last one on errors or missing pixels. */
    function updatePortrait(record, key) {
        if (key && key !== record.imageKey) { record.imageKey = key; record.imageGeneration++; record.pendingUrl = ''; }
        const url = state.images?.[key];
        if (!PNG(url) || url === record.imageUrl || url === record.pendingUrl) return;
        const generation = ++record.imageGeneration;
        record.pendingUrl = url;
        const img = node('img'); img.alt = ''; img.decoding = 'async';
        const current = () => cards.get(record.id) === record && record.imageGeneration === generation;
        const failed = () => { if (current()) record.pendingUrl = ''; };
        img.onerror = failed;
        img.onload = async () => {
            try {
                if (!(img.naturalWidth > 0)) { failed(); return; }
                if (typeof img.decode === 'function') await img.decode();
                if (!current()) return;
                record.photo.replaceChildren(img); record.photo.hidden = false;
                record.imageUrl = url; record.pendingUrl = '';
            } catch (_) { failed(); }
        };
        img.src = url;
    }
    function animateDamage(record) {
        if (typeof record.card.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        record.hitAnimation?.cancel();
        record.hitAnimation = record.card.animate(
            [0, -4, 4, -3, 3, -1, 0].map(x => ({transform: 'translateX(' + x + 'px)'})), {duration: 200, easing: 'ease-out'});
    }
    function updateCard(record, actor, data, sameBattle) {
        const damaged = sameBattle && Number.isFinite(record.actor?.hp) && Number.isFinite(actor.hp) && actor.hp < record.actor.hp;
        if (!sameBattle && record.hitAnimation) { record.hitAnimation.cancel(); record.hitAnimation = null; }
        record.actor = actor;
        record.card.className = 'actor' + (actor.dead ? ' dead' : '');
        if (record.name.textContent !== actor.name) record.name.textContent = actor.name;
        const level = actor.level ? (data.levelLabel || '') + ' ' + actor.level : '';
        if (record.level.textContent !== level) record.level.textContent = level;
        record.photo.hidden = !record.imageUrl && !actor.portrait;
        updatePortrait(record, actor.portrait);
        [[actor.hp, actor.mhp, data.hpLabel], [actor.mp, actor.mmp, data.mpLabel]].forEach(([value, max, label], i) => {
            const gauge = record.gauges[i], amount = value + ' / ' + max;
            if (gauge.caption.textContent !== (label || '')) gauge.caption.textContent = label || '';
            if (gauge.value.textContent !== amount) gauge.value.textContent = amount;
            gauge.bar.max = Math.max(1, Number(max) || 1); gauge.bar.value = Math.max(0, Number(value) || 0);
        });
        const statesKey = JSON.stringify((actor.states || []).map(s => [s.name, s.icon, data.images?.[s.icon]]));
        if (record.statesKey !== statesKey) {
            record.statesKey = statesKey; record.states.replaceChildren();
            for (const status of actor.states || []) {
                const entry = node('span'), picture = image(status.icon, 'icon');
                if (picture) entry.append(picture);
                entry.append(node('span', status.name)); record.states.append(entry);
            }
        }
        const gearKey = JSON.stringify((actor.equipment || []).map(item => [item.name, item.icon, data.images?.[item.icon]]));
        if (record.gearKey !== gearKey) {
            record.gearKey = gearKey; record.gear.replaceChildren();
            (actor.equipment || []).forEach((item, index) => {
                if (index) record.gear.append(node('span', ' · '));
                const entry = node('span', null, 'gear-item'), picture = image(item.icon, 'icon');
                if (picture) entry.append(picture);
                entry.append(node('span', item.name)); record.gear.append(entry);
            });
        }
        return damaged;
    }
    function renderChips(box, list, prefix, seen) {
        list.forEach((actor, index) => {
            const key = prefix + actor.id;
            let record = chips.get(key);
            if (!record) {
                record = {chip: node('div', null, 'chip'), face: node('span', null, 'face'), name: node('div', null, 'cname'),
                    bar: node('progress'), faceUrl: ''};
                const body = node('div'); body.append(record.name, record.bar);
                record.face.hidden = true; record.chip.append(record.face, body); chips.set(key, record);
            }
            seen.add(key);
            record.chip.className = 'chip' + (actor.dead ? ' dead' : '');
            if (record.name.textContent !== actor.name) record.name.textContent = actor.name;
            record.bar.max = Math.max(1, Number(actor.mhp) || 1); record.bar.value = Math.max(0, Number(actor.hp) || 0);
            record.chip.setAttribute('aria-label', actor.name + ' ' + (state.hpLabel || '') + ' ' + actor.hp + '/' + actor.mhp);
            setFace(record.face, record, actor.portrait);
            if (box.children[index] !== record.chip) box.insertBefore(record.chip, box.children[index] || null);
        });
    }
    function renderParty(data, sameBattle) {
        const party = el('party'), seen = new Set();
        (data.party || []).forEach((actor, index) => {
            let record = cards.get(actor.id);
            if (!record) { record = makeCard(actor.id); cards.set(actor.id, record); }
            seen.add(actor.id);
            const damaged = updateCard(record, actor, data, sameBattle);
            if (party.children[index] !== record.card) party.insertBefore(record.card, party.children[index] || null);
            if (damaged) animateDamage(record);
        });
        for (const [id, record] of cards) if (!seen.has(id)) {
            record.imageGeneration++; record.hitAnimation?.cancel(); record.card.remove(); cards.delete(id);
        }
        const used = new Set(), reserve = data.reserve || [], others = data.others || [];
        renderChips(el('reserve'), reserve, 'r:', used);
        el('reserveBox').hidden = !reserve.length;
        const holder = el('others'), groups = [];
        for (const group of others) {
            const key = 'g:' + group.id;
            let box = chips.get(key);
            if (!box) { box = {chip: node('div', null, 'chips group')}; chips.set(key, box); }
            used.add(key); groups.push(box.chip);
            renderChips(box.chip, group.members || [], 'o' + group.id + ':', used);
        }
        groups.forEach((box, index) => { if (holder.children[index] !== box) holder.insertBefore(box, holder.children[index] || null); });
        el('othersBox').hidden = !others.length;
        for (const [key, record] of chips) if (!used.has(key)) { record.chip.remove(); chips.delete(key); }
    }

    function clearAll() {
        for (const record of entries.values()) record.row.remove();
        for (const record of cards.values()) { record.imageGeneration++; record.hitAnimation?.cancel(); record.card.remove(); }
        for (const record of chips.values()) record.chip.remove();
        entries.clear(); cards.clear(); chips.clear();
        newest = 0; firstLog = true; el('latest').hidden = true;
    }
    function update(data) {
        const previousState = state;
        state = data;
        const sameBattle = data.mode === 'battle' && previousState?.mode === 'battle' &&
            data.epoch === previousState.epoch && data.scene === previousState.scene;
        applyGameFonts(data.fonts);
        if (data.title && el('gameTitle').textContent !== data.title) el('gameTitle').textContent = data.title;
        const waiting = idle(data);
        el('waiting').hidden = !waiting; el('tabs').hidden = waiting;
        document.body?.classList.toggle('waiting', waiting);
        if (waiting) {
            el('waiting').textContent = window.PadPortI18n.gameTitle(data);
            el('mapName').textContent = ''; el('gold').textContent = '';
            // Title / game over: nothing of the previous playthrough stays on screen.
            clearAll(); autoParty = false; show('log');
            return;
        }
        if (el('mapName').textContent !== (data.map || '')) el('mapName').textContent = data.map || '';
        const gold = Number.isFinite(data.gold) ? data.gold.toLocaleString(PadPortI18n.language) + ' ' + (data.currency || '') : '';
        if (el('gold').textContent !== gold.trim()) el('gold').textContent = gold.trim();
        // Battle brings the party forward; afterwards the dialogue comes back unless the player chose.
        const battleStarted = data.mode === 'battle' && previousState?.mode !== 'battle';
        const battleEnded = data.mode !== 'battle' && previousState?.mode === 'battle';
        if (battleStarted && tab === 'log') { autoParty = true; show('party'); }
        else if (battleEnded && autoParty) { autoParty = false; show('log'); }
        else show(tab);
        renderParty(data, sameBattle);
        renderLog(data);
    }
    buildTabs(); show('log');
    window.GameCompanionPanel = Object.freeze({update});
    GameCompanionHost.ready();
})();
