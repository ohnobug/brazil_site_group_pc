(function () {
    'use strict';
    // Qt's documented browser QSettings key. Keep a visitor's explicit preference.
    try {
        const key = 'qt-v0-Patchy-Patchy-preferences/language';
        if (localStorage.getItem(key) === null) localStorage.setItem(key, 'pt_BR');
    } catch (error) {
        // The editor still starts when private browsing disables persistent settings.
    }
})();
