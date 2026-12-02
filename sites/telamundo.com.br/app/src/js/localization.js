import alertify from '../../node_modules/alertifyjs/build/alertify.min.js';
import config from './config.js';
import portuguese from './languages/pt.json';

// Upstream notifications bypass the DOM dictionary; translate their plain text too.
for (const method of ['error', 'warning', 'success', 'message']) {
    const original = alertify[method];
    alertify[method] = function (message, ...args) {
        if (config.LANG === 'pt' && typeof message === 'string') {
            if (portuguese[message]) message = portuguese[message];
            else {
                const prefix = Object.keys(portuguese).find(key => key.endsWith(' ') && message.startsWith(key));
                if (prefix) message = portuguese[prefix] + message.slice(prefix.length);
            }
        }
        return original.call(this, message, ...args);
    };
}
