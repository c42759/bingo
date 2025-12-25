// Game State
const TOTAL_NUMBERS = 90;
let calledNumbers = new Set();
let isAnimating = false;
let winners = { line: null, bingo: null };
let gameHistory = [];

// DOM Elements
const boardGrid = document.getElementById('board-grid');
const currentNumberDisplay = document.getElementById('current-number-display');
const drawBtn = document.getElementById('draw-btn');
const resetBtn = document.getElementById('reset-btn');
const countDisplay = document.getElementById('count-display');
const historyRow = document.getElementById('history-row');
const autoDrawBtn = document.getElementById('auto-draw-btn');
const lineBtn = document.getElementById('line-btn');
const bingoBtn = document.getElementById('bingo-btn');
const historyTableBody = document.getElementById('history-table-body');
const gameIdDisplay = document.getElementById('game-id');
const themeToggle = document.getElementById('theme-toggle');
const sunIcon = document.getElementById('sun-icon');
const moonIcon = document.getElementById('moon-icon');
// QR Elements
const qrBtn = document.getElementById('qr-btn');
const qrModal = document.getElementById('qr-modal');
const qrContainer = document.getElementById('qr-code-container');
const closeQrBtn = document.getElementById('close-qr-btn');

// Auto Draw State
let autoDrawIntervalId = null;
let autoDrawSpeed = 3000; // ms
let isAutoDrawPaused = false;

// Initialize Game
function initGame() {
    initTheme();
    initQR();
    renderBoard();
    attachEventListeners();
    loadHistory();
    loadGameState();
    updateGameIdDisplay();
}

function initTheme() {
    // Check storage or default to dark
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) || !savedTheme;

    // Defaulting to true/dark if no pref, as per original design
    if (isDark) {
        document.documentElement.classList.add('dark');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    } else {
        document.documentElement.classList.remove('dark');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    }
}

function toggleTheme() {
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
        html.classList.remove('dark');
        localStorage.setItem('theme', 'light');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    } else {
        html.classList.add('dark');
        localStorage.setItem('theme', 'dark');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    }
}

function initQR() {
    let qrInstance = null;

    if (qrBtn) {
        qrBtn.addEventListener('click', () => {
            qrModal.classList.remove('opacity-0', 'pointer-events-none');
            qrModal.querySelector('div').classList.remove('scale-95');
            qrModal.querySelector('div').classList.add('scale-100');

            if (!qrInstance) {
                // Generate URL: current origin + /client.html
                // We use ./client.html to respect relative serving, but QRCode needs absolute or full
                const url = window.location.origin + window.location.pathname.replace('host', 'client').replace('index', 'client');
                // Fallback if pathname doesn't contain filename (root)
                const finalUrl = url.endsWith('/') ? url + 'client' : url;

                qrContainer.innerHTML = '';
                qrInstance = new QRCode(qrContainer, {
                    text: finalUrl,
                    width: 200,
                    height: 200,
                    colorDark: "#000000",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.H
                });

                // Show URL below
                const urlDisplay = document.getElementById('qr-url-display');
                if (urlDisplay) {
                    urlDisplay.textContent = finalUrl;
                }
            }
        });
    }

    const closeModal = () => {
        qrModal.classList.add('opacity-0', 'pointer-events-none');
        qrModal.querySelector('div').classList.remove('scale-100');
        qrModal.querySelector('div').classList.add('scale-95');
    };

    if (closeQrBtn) closeQrBtn.addEventListener('click', closeModal);
    if (qrModal) {
        qrModal.addEventListener('click', (e) => {
            if (e.target === qrModal) closeModal();
        });
    }
}

// Render the 1-90 grid
function renderBoard() {
    boardGrid.innerHTML = '';
    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
        const ball = document.createElement('div');
        ball.id = `ball-${i}`;
        ball.textContent = i;
        ball.className = 'bingo-ball inactive';
        boardGrid.appendChild(ball);
    }
}

function attachEventListeners() {
    drawBtn.addEventListener('click', () => {
        if (autoDrawIntervalId) stopAutoDraw();
        drawNumber();
    });
    resetBtn.addEventListener('click', confirmReset);
    autoDrawBtn.addEventListener('click', toggleAutoDraw);
    lineBtn.addEventListener('click', handleLineClick);
    bingoBtn.addEventListener('click', handleBingoClick);
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

// Win Handlers
function handleLineClick() {
    if (winners.line) return;
    const name = prompt("Enter the name of the LINE winner:");
    if (name) {
        winners.line = name;
        saveGameState();
        updateWinButtons();
        alert(`Congratulations to ${name} for the Line!`);
    }
}

function handleBingoClick() {
    if (winners.bingo) return;
    const name = prompt("Enter the name of the BINGO winner:");
    if (name) {
        winners.bingo = name;
        saveGameState();
        updateWinButtons();
        stopAutoDraw();

        // Save to History on Bingo Win
        addToHistory();

        alert(`BINGO! Congratulations to ${name}! Game Saved.`);
    }
}

// Win Condition UI Logic
function updateWinButtons() {
    // Line Button
    if (calledNumbers.size >= 5) {
        lineBtn.classList.remove('hidden');
        if (winners.line) {
            lineBtn.textContent = `Line: ${winners.line}`;
            lineBtn.classList.remove('bg-orange-500', 'hover:bg-orange-600', 'text-white');
            lineBtn.classList.add('bg-orange-900', 'text-orange-200', 'cursor-default');
            lineBtn.disabled = true;
        } else {
            lineBtn.textContent = "Line!";
            lineBtn.classList.add('bg-orange-500', 'hover:bg-orange-600', 'text-white');
            lineBtn.classList.remove('bg-orange-900', 'text-orange-200', 'cursor-default');
            lineBtn.disabled = false;
        }
    } else {
        lineBtn.classList.add('hidden');
    }

    // Bingo Button
    if (calledNumbers.size >= 15 && winners.line) {
        bingoBtn.classList.remove('hidden');
        if (winners.bingo) {
            bingoBtn.textContent = `Bingo: ${winners.bingo}`;
            bingoBtn.classList.remove('bg-red-600', 'hover:bg-red-700', 'text-white');
            bingoBtn.classList.add('bg-red-900', 'text-red-200', 'cursor-default');
            bingoBtn.disabled = true;
        } else {
            bingoBtn.textContent = "Bingo!";
            bingoBtn.classList.add('bg-red-600', 'hover:bg-red-700', 'text-white');
            bingoBtn.classList.remove('bg-red-900', 'text-red-200', 'cursor-default');
            bingoBtn.disabled = false;
        }
    } else {
        bingoBtn.classList.add('hidden');
    }
}

// Game History Logic
function addToHistory() {
    const record = {
        id: gameHistory.length + 1,
        date: new Date().toLocaleString(),
        line: winners.line || '-',
        bingo: winners.bingo || '-'
    };

    // Unshift to add to top
    gameHistory.unshift(record);
    localStorage.setItem('bingoHistory', JSON.stringify(gameHistory));
    renderHistoryTable();
    updateGameIdDisplay(); // Just in case, though usually ID stays same until reset
}

function loadHistory() {
    const saved = localStorage.getItem('bingoHistory');
    if (saved) {
        try {
            gameHistory = JSON.parse(saved);
            renderHistoryTable();
        } catch (e) {
            console.error("Failed to load history", e);
        }
    }
}

function renderHistoryTable() {
    historyTableBody.innerHTML = '';

    if (gameHistory.length === 0) {
        historyTableBody.innerHTML = `
            <tr id="no-history-msg">
                <td colspan="4" class="px-6 py-8 text-center text-slate-500 dark:text-slate-500 italic">No games recorded yet</td>
            </tr>`;
        return;
    }

    gameHistory.forEach(game => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-200 dark:border-slate-700/50';
        row.innerHTML = `
            <td class="px-6 py-4 font-mono text-slate-700 dark:text-slate-300">#${game.id}</td>
            <td class="px-6 py-4 text-slate-600 dark:text-slate-400">${game.date}</td>
            <td class="px-6 py-4 font-medium text-orange-600 dark:text-orange-300">${game.line}</td>
            <td class="px-6 py-4 font-bold text-red-600 dark:text-red-300">${game.bingo}</td>
        `;
        historyTableBody.appendChild(row);
    });
}

function updateGameIdDisplay() {
    if (winners.bingo && gameHistory.length > 0 && gameHistory[0].bingo === winners.bingo) {
        gameIdDisplay.textContent = gameHistory[0].id;
    } else {
        gameIdDisplay.textContent = gameHistory.length + 1;
    }
}


// Auto Draw Logic
function toggleAutoDraw() {
    if (winners.bingo) {
        alert("Game is over (Bingo won)!");
        return;
    }

    if (!autoDrawIntervalId) {
        const input = prompt("Enter seconds between draws:", "3");
        if (input === null) return;
        const seconds = parseFloat(input);
        if (isNaN(seconds) || seconds < 1) {
            alert("Please enter a valid number (minimum 1 second).");
            return;
        }
        autoDrawSpeed = seconds * 1000;
        startAutoDraw();
    } else if (!isAutoDrawPaused) {
        pauseAutoDraw();
    } else {
        resumeAutoDraw();
    }
}

function startAutoDraw() {
    if (calledNumbers.size >= TOTAL_NUMBERS || winners.bingo) return;

    isAutoDrawPaused = false;
    isAnimating = false;
    updateAutoDrawUI("Pause Auto Draw");

    if (!isAnimating) drawNumber();

    autoDrawIntervalId = setInterval(() => {
        if (!isAnimating && calledNumbers.size < TOTAL_NUMBERS && !winners.bingo) {
            drawNumber();
        } else if (calledNumbers.size >= TOTAL_NUMBERS || winners.bingo) {
            stopAutoDraw();
        }
    }, autoDrawSpeed);
}

function pauseAutoDraw() {
    isAutoDrawPaused = true;
    clearInterval(autoDrawIntervalId);
    updateAutoDrawUI("Resume Auto Draw");
}

function resumeAutoDraw() {
    startAutoDraw();
}

function stopAutoDraw() {
    clearInterval(autoDrawIntervalId);
    autoDrawIntervalId = null;
    isAutoDrawPaused = false;
    updateAutoDrawUI("Auto Draw");
}

function updateAutoDrawUI(text) {
    const span = autoDrawBtn.querySelector('span');
    if (span) span.textContent = text;

    if (text === "Auto Draw") {
        autoDrawBtn.classList.remove('bg-brand-900', 'border-brand-500', 'text-white');
        autoDrawBtn.classList.add('text-brand-600', 'dark:text-brand-400', 'border-slate-300', 'dark:border-slate-700');
    } else {
        autoDrawBtn.classList.add('bg-brand-900', 'border-brand-500', 'text-white');
        autoDrawBtn.classList.remove('text-brand-600', 'dark:text-brand-400', 'border-slate-300', 'dark:border-slate-700');
    }
}

// Draw a random number
function drawNumber() {
    if (isAnimating) return;
    if (winners.bingo) {
        if (autoDrawIntervalId) stopAutoDraw();
        return;
    }
    if (calledNumbers.size >= TOTAL_NUMBERS) {
        if (autoDrawIntervalId) stopAutoDraw();
        alert("All numbers have been called!");
        return;
    }

    isAnimating = true;
    drawBtn.disabled = true;
    drawBtn.classList.add('opacity-75', 'cursor-not-allowed');

    let rolls = 0;
    const maxRolls = 10;
    const interval = setInterval(() => {
        const randomPreview = Math.ceil(Math.random() * TOTAL_NUMBERS);
        currentNumberDisplay.textContent = randomPreview;
        currentNumberDisplay.classList.remove('text-slate-900', 'dark:text-white');
        currentNumberDisplay.classList.add('text-slate-400', 'dark:text-slate-500');
        rolls++;

        if (rolls >= maxRolls) {
            clearInterval(interval);
            finalizeDraw();
        }
    }, 50);
}

function finalizeDraw() {
    const available = [];
    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
        if (!calledNumbers.has(i)) {
            available.push(i);
        }
    }

    const randomIndex = Math.floor(Math.random() * available.length);
    const drawnNumber = available[randomIndex];

    calledNumbers.add(drawnNumber);
    updateWinButtons();
    saveGameState();

    updateBoardUI(drawnNumber);
    updateCurrentNumberDisplay(drawnNumber);
    updateStats();

    isAnimating = false;
    drawBtn.disabled = false;
    drawBtn.classList.remove('opacity-75', 'cursor-not-allowed');
}

function updateBoardUI(number) {
    const ballElement = document.getElementById(`ball-${number}`);
    if (ballElement) {
        ballElement.classList.remove('inactive');
        ballElement.classList.add('active');
    }
}

function updateCurrentNumberDisplay(number) {
    currentNumberDisplay.textContent = number;
    currentNumberDisplay.classList.remove('text-slate-400', 'dark:text-slate-500');
    currentNumberDisplay.classList.add('text-slate-900', 'dark:text-white', 'number-reveal');

    setTimeout(() => {
        currentNumberDisplay.classList.remove('number-reveal');
    }, 500);

    renderHistory();
}

function renderHistory() {
    const history = Array.from(calledNumbers).reverse().slice(1, 6);
    historyRow.innerHTML = '';

    history.forEach(num => {
        const span = document.createElement('span');
        // Light mode: bg-slate-200 text-slate-800
        // Dark mode: bg-slate-700 text-slate-300
        span.className = 'w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-600';
        span.textContent = num;
        historyRow.appendChild(span);
    });
}

function updateStats() {
    countDisplay.textContent = calledNumbers.size;
}

// Persistence Helpers
function saveGameState() {
    const state = {
        calledNumbers: Array.from(calledNumbers),
        winners: winners
    };
    localStorage.setItem('bingoState', JSON.stringify(state));
}

function loadGameState() {
    const saved = localStorage.getItem('bingoState');
    if (saved) {
        try {
            const state = JSON.parse(saved);
            if (state.calledNumbers && Array.isArray(state.calledNumbers)) {
                state.calledNumbers.forEach(num => {
                    calledNumbers.add(num);
                    updateBoardUI(num);
                });

                if (state.winners) {
                    winners = state.winners;
                }

                updateWinButtons();

                if (calledNumbers.size > 0) {
                    const lastNum = Array.from(calledNumbers).pop();
                    currentNumberDisplay.textContent = lastNum;
                    renderHistory();
                    updateStats();
                }
            }
        } catch (e) {
            console.error("Failed to load game state", e);
        }
    }
}

function confirmReset() {
    if (calledNumbers.size > 0 && confirm("Are you sure you want to start a new game?")) {
        resetGame();
    } else if (calledNumbers.size === 0) {
        resetGame();
    }
}

function resetGame() {
    stopAutoDraw();
    calledNumbers.clear();
    winners = { line: null, bingo: null };
    localStorage.removeItem('bingoState');

    const balls = document.querySelectorAll('.bingo-ball');
    balls.forEach(ball => {
        ball.classList.remove('active');
        ball.classList.add('inactive');
    });

    currentNumberDisplay.textContent = "--";
    currentNumberDisplay.classList.remove('text-slate-400', 'dark:text-slate-500');
    currentNumberDisplay.classList.add('text-slate-900', 'dark:text-white');

    historyRow.innerHTML = '';
    countDisplay.textContent = "0";
    isAnimating = false;
    drawBtn.disabled = false;
    drawBtn.classList.remove('opacity-75', 'cursor-not-allowed');

    updateWinButtons();
    updateGameIdDisplay(); // Update ID for next game
}

// Start
initGame();