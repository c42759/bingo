// ... (This content is just placeholder for the tool call, I will do a view_file first as I decided)

// Game State
const TOTAL_NUMBERS = 90;
let calledNumbers = new Set();
let isAnimating = false;

// DOM Elements
const boardGrid = document.getElementById('board-grid');
const currentNumberDisplay = document.getElementById('current-number-display');
const drawBtn = document.getElementById('draw-btn');
const resetBtn = document.getElementById('reset-btn');
const countDisplay = document.getElementById('count-display');
const historyRow = document.getElementById('history-row');
const autoDrawBtn = document.getElementById('auto-draw-btn');

// Auto Draw State
let autoDrawIntervalId = null;
let autoDrawSpeed = 3000; // ms
let isAutoDrawPaused = false;

// Initialize Game
function initGame() {
    renderBoard();
    attachEventListeners();
    // Load saved state (do not reset if saved exists)
    // Check if we have saved state first?
    // Actually loadGameState handles empty state gracefully.
    // But resetGame() clears everything.
    // Correct flow: 
    // 1. Render Board (empty)
    // 2. Load State (fill if exists)
    // 3. Attach Listeners
    // We do NOT call resetGame() at end of init, because that clears storage.

    loadGameState();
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
        if (autoDrawIntervalId) stopAutoDraw(); // Stop auto if manual click
        drawNumber();
    });
    resetBtn.addEventListener('click', confirmReset);
    autoDrawBtn.addEventListener('click', toggleAutoDraw);
}

// Auto Draw Logic
function toggleAutoDraw() {
    // Case 1: Start from scratch (or restart)
    if (!autoDrawIntervalId) {
        const input = prompt("Enter seconds between draws:", "3");
        if (input === null) return; // Cancelled
        const seconds = parseFloat(input);
        if (isNaN(seconds) || seconds < 1) {
            alert("Please enter a valid number (minimum 1 second).");
            return;
        }
        autoDrawSpeed = seconds * 1000;
        startAutoDraw();
    }
    // Case 2: Pause
    else if (!isAutoDrawPaused) {
        pauseAutoDraw();
    }
    // Case 3: Resume
    else {
        resumeAutoDraw();
    }
}

function startAutoDraw() {
    if (calledNumbers.size >= TOTAL_NUMBERS) return;

    isAutoDrawPaused = false;
    isAnimating = false; // Force reset animation state if stuck

    updateAutoDrawUI("Pause Auto Draw");

    // Immediate first draw if not animating, then interval
    if (!isAnimating) drawNumber();

    autoDrawIntervalId = setInterval(() => {
        if (!isAnimating && calledNumbers.size < TOTAL_NUMBERS) {
            drawNumber();
        } else if (calledNumbers.size >= TOTAL_NUMBERS) {
            stopAutoDraw();
        }
    }, autoDrawSpeed);
}

function pauseAutoDraw() {
    // Revised Logic:
    isAutoDrawPaused = true;
    clearInterval(autoDrawIntervalId);
    // We technically stopped the interval, but logically we are "Paused".

    updateAutoDrawUI("Resume Auto Draw");
}

function resumeAutoDraw() {
    startAutoDraw(); // Re-uses start logic which sets interval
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
        autoDrawBtn.classList.add('text-brand-400', 'border-slate-700');
    } else {
        autoDrawBtn.classList.add('bg-brand-900', 'border-brand-500', 'text-white');
        autoDrawBtn.classList.remove('text-brand-400', 'border-slate-700');
    }
}

// Draw a random number
function drawNumber() {
    if (isAnimating) return;
    if (calledNumbers.size >= TOTAL_NUMBERS) {
        if (autoDrawIntervalId) stopAutoDraw();
        alert("All numbers have been called!");
        return;
    }

    isAnimating = true;
    drawBtn.disabled = true;
    drawBtn.classList.add('opacity-75', 'cursor-not-allowed');

    // Animation effect for "rolling"
    let rolls = 0;
    // Faster animation for auto draw if speed is fast?
    // Let's keep it standard but ensure it fits within interval.
    // If interval is 1s, animation (0.5s) fits.
    const maxRolls = 10;
    const interval = setInterval(() => {
        const randomPreview = Math.ceil(Math.random() * TOTAL_NUMBERS);
        currentNumberDisplay.textContent = randomPreview;
        currentNumberDisplay.classList.remove('text-white');
        currentNumberDisplay.classList.add('text-slate-500');
        rolls++;

        if (rolls >= maxRolls) {
            clearInterval(interval);
            finalizeDraw();
        }
    }, 50);
}

function finalizeDraw() {
    // Find existing uncalled numbers
    const available = [];
    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
        if (!calledNumbers.has(i)) {
            available.push(i);
        }
    }

    // Pick one
    const randomIndex = Math.floor(Math.random() * available.length);
    const drawnNumber = available[randomIndex];

    // Update State
    calledNumbers.add(drawnNumber);
    saveGameState(); // Persist

    // Update UI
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
    currentNumberDisplay.classList.remove('text-slate-500');
    currentNumberDisplay.classList.add('text-white', 'number-reveal');

    // Remove animation class after it plays so it can be re-triggered
    setTimeout(() => {
        currentNumberDisplay.classList.remove('number-reveal');
    }, 500);

    // Update history (last 5 calls)
    renderHistory();
}

function renderHistory() {
    // Convert set to array and take last 5 (excluding current)
    const history = Array.from(calledNumbers).reverse().slice(1, 6);
    historyRow.innerHTML = '';

    history.forEach(num => {
        const span = document.createElement('span');
        span.className = 'w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300 border border-slate-600';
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
        calledNumbers: Array.from(calledNumbers)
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

                // Restore display if we have numbers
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
    stopAutoDraw(); // Stop any active auto draw
    calledNumbers.clear();
    localStorage.removeItem('bingoState'); // Clear Storage

    // Reset Grid
    const balls = document.querySelectorAll('.bingo-ball');
    balls.forEach(ball => {
        ball.classList.remove('active');
        ball.classList.add('inactive');
    });

    // Reset Display
    currentNumberDisplay.textContent = "--";
    currentNumberDisplay.classList.remove('text-white', 'text-slate-500');
    currentNumberDisplay.classList.add('text-white'); // ensure default color

    historyRow.innerHTML = '';
    countDisplay.textContent = "0";
    isAnimating = false;
    drawBtn.disabled = false;
    drawBtn.classList.remove('opacity-75', 'cursor-not-allowed');
}

// Start
initGame();
