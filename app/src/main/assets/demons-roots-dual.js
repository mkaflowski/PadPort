/* Optional Demons Roots (MV) companion for the second screen, read-only:
   - dialogue history from the game's own backlog (Saba_BackLog, filled by Saba_Tachie for every message),
   - party status: battle members, reserve and the other parties of ParallelParty.
   Menus, battle commands and the game's own backlog window stay on the main screen. */
(() => {
    'use strict';
    if (window.DemonsRootsDual || window.__PADPORT_CONFIG__?.dualScreenProfile !== 'demons-roots') return;
    const host = window.PadPortHost;
    if (!host?.dualPoll || !host?.dualSnapshot) return;
    const WAITING_SCENES = ['Scene_Boot', 'Scene_Title', 'Scene_Gameover'];
    const LOG_LIMIT = 80, IMAGE_LIMIT = 48, FACE_SIZE = 64;
    const pictures = new Map(), sceneIds = new WeakMap();
    // Backlog entries are plain objects of the game; extra data lives beside them, never on them.
    const logIds = new WeakMap(), logInfo = new WeakMap(), hidden = new WeakSet();
    let nextScene = 0, nextLog = 0, hookedLog = null;
    let active = false, epoch = -1, busy = false, previous = '', failures = 0, generation = 0, fontCache = null, fontAge = 0;
    const sceneId = scene => { if (!sceneIds.has(scene)) sceneIds.set(scene, ++nextScene); return sceneIds.get(scene); };
    const instance = (scene, name) => typeof window[name] === 'function' && scene instanceof window[name];

    /** Game text without control codes. A line that ends with a space was wrapped by hand for the
        game's message window, so it flows on; other line breaks are kept. */
    function text(value) {
        let result = String(value ?? '');
        try { result = Window_Base.prototype.convertEscapeCharacters.call(Window_Base.prototype, result); } catch (_) {}
        return result.replace(/\x1b(?:[a-z]+(?:\[[^\]]*\])?|[{}.!|><^$])/gi, '').replace(/\\[a-z]+\[[^\]]*\]/gi, '')
            .replace(/[ \t　]+\n[ \t　]*/g, ' ').replace(/[ \t]+$/gm, '').trim();
    }
    /** GameFont of fonts/gamefont.css and fonts the game loads later (Graphics.loadFont). */
    function gameFonts() {
        if (fontCache && fontAge++ < 20) return fontCache;
        fontAge = 0;
        const sources = [];
        try {
            const root = new URL('.', window.location.href);
            const add = (raw, base) => {
                const url = new URL(raw, base || root.href);
                if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
                const file = decodeURIComponent(url.pathname.slice(root.pathname.length));
                if (/^fonts\/.*\.(ttf|otf|woff2?)$/i.test(file) && !sources.includes(file)) sources.push(file);
            };
            for (const sheet of Array.from(document.styleSheets || [])) {
                let rules = [];
                try { rules = Array.from(sheet.cssRules || []); } catch (_) { continue; }
                for (const rule of rules) {
                    const family = rule.style?.getPropertyValue?.('font-family') || '';
                    if (!/GameFont/i.test(family)) continue;
                    const match = /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(rule.style.getPropertyValue('src') || '');
                    if (match) add(match[1], sheet.href || root.href);
                }
            }
        } catch (_) {} // Keep the readable system font.
        fontCache = sources;
        return sources;
    }
    function picture(name, bitmap, x, y, width, height, size, images) {
        if (images[name]) return name;
        if (Object.keys(images).length >= IMAGE_LIMIT) return '';
        if (!pictures.has(name)) {
            if (!bitmap?.isReady?.()) return '';
            try {
                const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
                const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = true;
                ctx.drawImage(bitmap._canvas || bitmap.canvas, x, y, width, height, 0, 0, size, size);
                if (pictures.size >= 512) pictures.delete(pictures.keys().next().value);
                pictures.set(name, canvas.toDataURL('image/png'));
            } catch (_) { return ''; }
        }
        const cached = pictures.get(name);
        pictures.delete(name); pictures.set(name, cached);   // keep frequently used portraits warm
        images[name] = cached; return name;
    }
    function icon(index, images) {
        if (!(index > 0) || !window.ImageManager) return '';
        const w = Window_Base._iconWidth || 32, h = Window_Base._iconHeight || 32;
        return picture('icon:' + index, ImageManager.loadSystem('IconSet'), index % 16 * w, Math.floor(index / 16) * h, w, h, 24, images);
    }
    function face(name, index, images) {
        if (!name || !window.ImageManager) return '';
        const w = Window_Base._faceWidth || 144, h = Window_Base._faceHeight || 144;
        return picture('face:' + name + ':' + index, ImageManager.loadFace(name), index % 4 * w, Math.floor(index / 4) * h, w, h, FACE_SIZE, images);
    }

    // --- Dialogue history --------------------------------------------------------------------
    /** Who speaks: Saba_Tachie sets the actor of the shown standing picture; the message face wins. */
    function speaker() {
        const info = {face: '', faceIndex: 0, actorName: '', name: ''};
        try {
            info.name = text($gameTemp.tachieName);
            if ($gameMessage.faceName()) { info.face = $gameMessage.faceName(); info.faceIndex = $gameMessage.faceIndex(); return info; }
            const actor = $gameTemp.tachieActorId > 0 && $gameActors.actor($gameTemp.tachieActorId);
            if (actor && actor.faceName()) { info.face = actor.faceName(); info.faceIndex = actor.faceIndex(); info.actorName = text(actor.name()); }
        } catch (_) {}
        return info;
    }
    function backlog() {
        const log = window.Saba?.BackLog?.$gameBackLog;
        if (!log || !Array.isArray(log.logList)) return null;
        if (log !== hookedLog && typeof log.addLog === 'function') {
            hookedLog = log;
            const original = log.addLog;
            log.addLog = function () {
                const result = original.apply(this, arguments);
                const entry = this.logList?.[this.logList.length - 1];
                if (entry && typeof entry === 'object' && !logInfo.has(entry)) {
                    const info = speaker();
                    info.text = text(entry.message);
                    if (entry.name != null) info.name = text(entry.name);
                    logInfo.set(entry, info);
                }
                return result;
            };
        }
        return log;
    }
    function hideHistory() {
        for (const entry of backlog()?.logList || []) if (entry && typeof entry === 'object') hidden.add(entry);
    }
    function history(images) {
        const list = (backlog()?.logList || []).filter(entry => entry && typeof entry === 'object' && !hidden.has(entry)).slice(-LOG_LIMIT);
        const entries = list.map(entry => {
            if (!logIds.has(entry)) logIds.set(entry, ++nextLog);
            const info = logInfo.get(entry) || {name: text(entry.name), text: text(entry.message)};
            // A portrait only when the shown name is that actor's (narration keeps the last actor id).
            const own = info.face && (info.actorName ? info.name && info.name === info.actorName : true);
            let name = info.name || '', line = info.text || '';
            // NPCs without a name box carry their name as the first line of the text ("Girl:").
            const inline = !name && /^([^\n:：]{1,32})[:：][ \t　]*\n([\s\S]+)$/.exec(line);
            if (inline) { name = inline[1].trim(); line = inline[2]; }
            return {id: logIds.get(entry), name, text: line, portrait: '', own: own && !inline, info};
        });
        // Faces of the newest lines first, within the image budget.
        for (let i = entries.length - 1; i >= 0; i--) {
            const e = entries[i];
            if (e.own) e.portrait = face(e.info.face, e.info.faceIndex, images);
        }
        let speaking = 0;
        try {
            const last = list[list.length - 1];
            if (last && $gameMessage.hasText() && text($gameMessage.allText()) === (logInfo.get(last)?.text ?? text(last.message))) speaking = logIds.get(last);
        } catch (_) {}
        return {log: entries.map(({id, name, text, portrait}) => ({id, name, text, portrait})), speaking};
    }

    // --- Party -------------------------------------------------------------------------------
    function card(actor, images) {
        const seen = new Set();
        return {id: actor.actorId(), name: text(actor.name()), level: actor.level, hp: actor.hp, mhp: actor.mhp, mp: actor.mp, mmp: actor.mmp,
            dead: actor.isDead(), portrait: face(actor.faceName(), actor.faceIndex(), images),
            states: actor.states().filter(state => state && state.iconIndex > 0 && !seen.has(state.id) && seen.add(state.id))
                .map(state => ({name: text(state.name), icon: icon(state.iconIndex, images)})),
            equipment: actor.equips().filter(Boolean).map(item => ({name: text(item.name), icon: icon(item.iconIndex, images)}))};
    }
    function chip(actor, images) {
        return {id: actor.actorId(), name: text(actor.name()), hp: actor.hp, mhp: actor.mhp, dead: actor.isDead(),
            portrait: face(actor.faceName(), actor.faceIndex(), images)};
    }
    function party(images) {
        const battle = $gameParty.battleMembers().filter(Boolean), ids = new Set(battle.map(a => a.actorId()));
        const members = battle.map(actor => card(actor, images));
        const reserve = $gameParty.allMembers().filter(actor => actor && !ids.has(actor.actorId())).map(actor => chip(actor, images));
        const others = [];
        const parties = window.$gameSystem?._parties;
        if (parties && Array.isArray(parties._data)) parties._data.forEach((group, id) => {
            if (!group || group === $gameParty || id === parties._partyId || typeof group.allMembers !== 'function') return;
            const list = group.allMembers().filter(Boolean);
            if (list.length) others.push({id, members: list.map(actor => chip(actor, images))});
        });
        return {party: members, reserve, others};
    }

    function mode(scene) {
        if (!scene || !window.$gameParty || !window.$dataSystem || !window.$gameMap || !window.$gameMessage) return 'waiting';
        if (WAITING_SCENES.some(name => instance(scene, name) || scene.constructor?.name === name)) return 'waiting';
        return instance(scene, 'Scene_Battle') ? 'battle' : 'map';
    }
    function snapshot(scene) {
        const current = mode(scene);
        const base = {epoch, mode: current, fonts: gameFonts(), title: text(window.$dataSystem?.gameTitle) || 'Demons Roots'};
        if (current === 'waiting') {
            // Title / game over: the next playthrough starts without the old lines (see tick).
            return {...base, log: [], party: [], reserve: [], others: [], images: {}};
        }
        const images = {};
        // Party portraits first: they are the most visible ones.
        const members = party(images);
        const talk = history(images);
        let map = '';
        try { map = text($gameMap.displayName()); } catch (_) {}
        return {...base, scene: sceneId(scene), map, gold: $gameParty.gold(), currency: text(TextManager.currencyUnit),
            levelLabel: text(TextManager.levelA), hpLabel: text(TextManager.hpA), mpLabel: text(TextManager.mpA),
            ...members, ...talk, images};
    }
    function disable() { generation++; active = false; previous = ''; }
    async function tick() {
        if (busy) return; busy = true;
        const started = generation;
        try {
            // Hook early and drop the old lines at the title even while the lower screen is off.
            backlog();
            if (mode(window.SceneManager?._scene) === 'waiting') hideHistory();
            const control = JSON.parse(await host.dualPoll());
            if (started !== generation) return;
            if (!control.active) { disable(); return; }
            if (epoch !== control.epoch) { previous = ''; epoch = control.epoch; }
            active = true;   // read-only profile: commands from the panel are ignored
            const json = JSON.stringify(snapshot(window.SceneManager?._scene));
            if (json.length > 512 * 1024) throw new Error('Companion snapshot exceeds limit');
            if (json !== previous) { await host.dualSnapshot(json); previous = json; }
            failures = 0;
        } catch (error) {
            disable();
            if (failures++ === 0 && host.log) host.log('Demons Roots dual screen: ' + error.message);
        } finally { busy = false; }
    }
    window.DemonsRootsDual = Object.freeze({tick, disable, text});
    const timer = window.setInterval(tick, 250);
    window.addEventListener('pagehide', () => { window.clearInterval(timer); disable(); });
})();
