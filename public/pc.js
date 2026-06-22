const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const latestText = document.getElementById('latest-text');
const historyList = document.getElementById('history-list');
const copyBadge = document.getElementById('copy-badge');
const roomCard = document.getElementById('room-card');
const qrImage = document.getElementById('qr-image');
const roomCodeText = document.getElementById('room-code-text');

let socket;
let reconnectTimeout = null;

function connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    const host = window.location.host;
    socket = new WebSocket(`${protocol}${host}`);

    socket.onopen = () => {
        console.log('Connected to server');
        statusDot.classList.add('connected');
        statusText.textContent = 'Connected';

        // Register as PC client
        socket.send(JSON.stringify({
            type: 'register',
            role: 'pc'
        }));
    };

    socket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);

            if (data.type === 'roomCode') {
                handleRoomCode(data.code, data.qr);
            } else if (data.type === 'mobileJoined') {
                handleMobileJoined();
            } else if (data.type === 'text' && data.text) {
                handleNewMessage(data.text);
            }
        } catch (e) {
            console.error('Failed to parse message:', event.data);
        }
    };

    socket.onclose = () => {
        console.log('Disconnected from server');
        statusDot.classList.remove('connected');
        statusText.textContent = 'Disconnected. Retrying...';

        // Reset UI state
        roomCard.classList.add('hidden');

        clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connect, 3000);
    };

    socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        socket.close();
    };
}

function handleRoomCode(code, qr) {
    roomCodeText.textContent = code;
    qrImage.src = qr;
    roomCard.classList.remove('hidden');
}

function handleMobileJoined() {
    roomCard.classList.add('hidden');
    statusText.textContent = 'Connected to a phone';
}

async function handleNewMessage(text) {
    latestText.textContent = text;

    try {
        await navigator.clipboard.writeText(text);
        showCopyBadge();
    } catch (err) {
        console.error('Clipboard write failed:', err);
    }

    const li = document.createElement('li');
    li.className = 'history-item';
    li.textContent = text;
    historyList.insertBefore(li, historyList.firstChild);

    if (historyList.children.length > 20) {
        historyList.removeChild(historyList.lastChild);
    }
}

function showCopyBadge() {
    copyBadge.classList.add('show');
    setTimeout(() => {
        copyBadge.classList.remove('show');
    }, 1500);
}

connect();
