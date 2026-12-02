(function () {
    'use strict';
    const messageType = 'telamundo-local-file-download';
    if (window.self === window.top) {
        window.addEventListener('message', function (event) {
            const frame = document.getElementById('scaled-app');
            const data = event.data;
            if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin ||
                data?.type !== messageType || !(data.blob instanceof Blob) || typeof data.name !== 'string') return;
            const focused = frame.contentDocument?.activeElement;
            const url = URL.createObjectURL(data.blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = data.name;
            anchor.hidden = true;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            focused?.focus();
            frame.contentWindow.focus();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    } else {
        // Browser shells may suppress iframe-initiated downloads. Keep files local
        // and let the verified same-origin parent start the ordinary download.
        document.addEventListener('click', function (event) {
            const anchor = event.target.closest?.('a[download]');
            if (!anchor || !anchor.href.startsWith('blob:')) return;
            event.preventDefault();
            fetch(anchor.href).then(response => response.blob()).then(blob => {
                window.parent.postMessage({ type: messageType, name: anchor.download, blob }, location.origin);
            }).catch(() => console.error('Não foi possível baixar o arquivo. Tente novamente com a escala da interface em 100%.'));
        }, true);
    }
})();
