/* PadPort: fixes for PC (NW.js) plugin code. Generic plugin fixes run for every game;
   Java (GameCompat) picks a per-game profile. Runs inside bridge.js, before the game's own scripts. */
(() => {
    'use strict';
    if (window.__padportCompatLoaded) return;
    Object.defineProperty(window, '__padportCompatLoaded', {value: true});
    const config = window.__PADPORT_CONFIG__ || {};
    const host = window.PadPortHost;
    const log = message => { try { if (host && host.log) host.log('compat: ' + String(message).slice(0, 500)); } catch (_) {} };
    const encodePath = file => String(file).replace(/\\/g, '/').split('/').filter(Boolean).map(encodeURIComponent).join('/');

    // --- Plugins that read process.* unguarded while loading (any game) ----------------------
    // PadPort keeps browser storage mode, so there is no global process (Utils.isNwjs() stays
    // false). Saba_SimpleScenario computes its debug paths from process.mainModule.filename at
    // load time; outside NW.js that throws, the plugin never registers its Scenario command
    // nor loads data/Scenario.json, and every story event that uses it is skipped silently
    // (Demons Roots: 351 commands). These plugins are loaded with an NW.js-like process that
    // exists only while their own script runs: the source is fetched and run as one script,
    // and the stub is removed by that script's load/error event, before the next plugin runs.
    const PROCESS_PLUGINS = new Set(['Saba_SimpleScenario']);
    const pluginName = name => String(name).replace(/\\/g, '/').split('/').pop().replace(/\.js$/i, '');
    function processStub() {
        let file = location.pathname;
        try { file = decodeURIComponent(file); } catch (_) {}
        return {__padport: true, platform: 'android', env: {}, argv: [], versions: {}, mainModule: {filename: file}};
    }
    function loadWithProcess(manager, name, original, args) {
        const url = typeof manager.makeUrl === 'function' ? manager.makeUrl(name) : (manager._path || 'js/plugins/') + name;
        let source = null;
        try {
            const request = new XMLHttpRequest();
            request.open('GET', url, false);
            request.send();
            if (request.status === 200) source = request.responseText;
        } catch (e) { log('plugin ' + name + ': ' + e.message); }
        if (source == null) return original.apply(manager, args);
        const href = new URL(url, document.baseURI).href;
        // The stub goes on the source's first line, so error line numbers match the file.
        // (Listed plugins have no "use strict" prologue, which this prefix would cancel.)
        const code = 'window.process=' + JSON.stringify(processStub()) + ';' + source + '\n//# sourceURL=' + href + '\n';
        const blob = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
        const script = document.createElement('script');
        const done = () => {
            if (window.process && window.process.__padport) delete window.process;
            URL.revokeObjectURL(blob);
        };
        script.type = 'text/javascript';
        script.src = blob;
        script.async = false;
        script._url = url;
        script.addEventListener('load', done);
        script.onerror = event => { done(); if (typeof manager.onError === 'function') manager.onError(event); };
        document.body.appendChild(script);
        log('plugin ' + pluginName(name) + ' loaded with an NW.js process stub');
    }
    function wrapPluginLoader(manager) {
        if (!manager || typeof manager.loadScript !== 'function' || manager.__padportProcess) return;
        Object.defineProperty(manager, '__padportProcess', {value: true});
        const original = manager.loadScript;
        manager.loadScript = function (name) {
            if (!PROCESS_PLUGINS.has(pluginName(name))) return original.apply(this, arguments);
            return loadWithProcess(this, name, original, arguments);
        };
    }
    // plugins.js assigns $plugins after rpg_managers.js defined PluginManager and before
    // PluginManager.setup($plugins) loads the scripts (MV: main.js, MZ: Main after plugins.js).
    if (!Object.getOwnPropertyDescriptor(window, '$plugins')) {
        let plugins;
        Object.defineProperty(window, '$plugins', {
            configurable: true, enumerable: true,
            get: () => plugins,
            set: value => {
                plugins = value;
                try { wrapPluginLoader(typeof PluginManager !== 'undefined' ? PluginManager : null); }
                catch (e) { log('plugin loader: ' + e.message); }
            }
        });
    }

    if (config.compat !== 'welcome-to-elderfield' || window.PadPortCompat) return;

    // --- LookupTableComparison: gift tables (Tables/Gifts/*.csv) -------------------------------
    // Under NW.js it lists Tables/ with fs; in a browser it loads only its "Web Preload Files"
    // parameter, which this game leaves empty, so every string.CSV("Gifts/...") check would fail.
    // The file names come from PadPort's index of the game folder; keys match the NW.js scan.
    const tables = Array.isArray(config.tables) ? config.tables.filter(f => typeof f === 'string') : [];
    function tableKey(file) { return file.replace(/\\/g, '/').replace(/^Tables\//i, '').replace(/\.csv$/i, ''); }
    function wrapTables(manager) {
        if (!manager || typeof manager.preloadAll !== 'function' || manager.__padportTables) return;
        Object.defineProperty(manager, '__padportTables', {value: true});
        const original = manager.preloadAll;
        manager.preloadAll = function () {
            const result = original.apply(this, arguments);
            for (const file of tables) {
                const key = tableKey(file);
                if (!key || (this.cacheString && this.cacheString[key])) continue;
                // isDatabaseLoaded() waits until _webFilesLoaded reaches _webFilesTotal.
                this._webFilesTotal = (this._webFilesTotal || 0) + 1;
                fetch(encodePath(file), {cache: 'no-store'})
                    .then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.text(); })
                    .then(text => this.parseAndCache(key, text))
                    .catch(e => log('table ' + file + ': ' + e.message))
                    .finally(() => { this._webFilesLoaded = (this._webFilesLoaded || 0) + 1; });
            }
            return result;
        };
    }
    let tableManager;
    Object.defineProperty(window, 'TableManager', {
        configurable: true, enumerable: true,
        get: () => tableManager,
        set: value => { tableManager = value; wrapTables(value); }
    });

    // --- SimpleMusicPlayer (radio, "The Weather Channel") ------------------------------------
    // isSongFileExists() asks Node for process.mainModule (no try/catch), so choosing a song
    // would stop the game. Playback itself already falls back to the relative
    // media/player/*.ogg path, which PadPort serves with byte ranges.
    const probes = new Map();
    function fileExists(file) {
        const url = encodePath(file);
        if (probes.has(url)) return probes.get(url);
        let found = false;
        try {
            const request = new XMLHttpRequest();
            request.open('HEAD', url, false);
            request.send();
            found = request.status === 200;
        } catch (e) { log('probe ' + file + ': ' + e.message); }
        probes.set(url, found);
        return found;
    }
    function patchScene(scene) {
        const proto = scene && Object.getPrototypeOf(scene);
        if (!proto || !proto.constructor || proto.constructor.name !== 'Scene_MusicPlayer') return;
        if (Object.prototype.hasOwnProperty.call(proto, '__padportSongCheck')) return;
        Object.defineProperty(proto, '__padportSongCheck', {value: true});
        proto.isSongFileExists = fileExists;
    }
    function hookScenes() {
        const manager = window.SceneManager;
        if (!manager || typeof manager.onSceneCreate !== 'function' || manager.__padportCompat) return false;
        Object.defineProperty(manager, '__padportCompat', {value: true});
        const original = manager.onSceneCreate;
        manager.onSceneCreate = function () {
            try { patchScene(this._scene); } catch (e) { log('scene: ' + e.message); }
            return original.apply(this, arguments);
        };
        return true;
    }
    // Plugins finish loading before the window load event (FOSSIL and main.js add them first).
    window.addEventListener('load', () => { if (!hookScenes()) log('SceneManager not found'); });

    window.PadPortCompat = Object.freeze({profile: config.compat, tableKey, fileExists, patchScene, hookScenes});
})();
