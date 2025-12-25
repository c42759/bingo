// Game State
const TOTAL_NUMBERS = 90;
let calledNumbers = new Set();
let isAnimating = false;
let winners = { line: null, bingo: null };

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

// Auto Draw State
let autoDrawIntervalId = null;
let autoDrawSpeed = 3000; // ms
let isAutoDrawPaused = false;

// Initialize Game
function initGame() {
    renderBoard();
    attachEventListeners();
    loadGameState();
}

// Render the 1-90 grid
function renderBoard() {
    boardGrid.innerHTML = '';
    for (let i = 1; i <= TOTAL_NUMBERS; i++) {
        const ball = document.createElement('div');
        ball.id = `ball - ${i} `;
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
    lineBtn.addEventListener('click', handleLineClick);
    bingoBtn.addEventListener('click', handleBingoClick);
}

// Win Handlers
function handleLineClick() {
    if (winners.line) return; // Already claimed
    const name = prompt("Enter the name of the LINE winner:");
    if (name) {
        winners.line = name;
        saveGameState();
        updateWinButtons();
        alert(`Congratulations to ${name} for the Line!`);
    }
}

function handleBingoClick() {
    if (winners.bingo) return; // Already claimed
    const name = prompt("Enter the name of the BINGO winner:");
    if (name) {
        winners.bingo = name;
        saveGameState();
        updateWinButtons();
        stopAutoDraw(); // Game Over basically
        alert(`BINGO! Congratulations to ${name} !`);
    }
}

// Win Condition UI Logic
function updateWinButtons() {
    // Line Button Logic: Show if >= 5 called
    if (calledNumbers.size >= 5) {
        lineBtn.classList.remove('hidden');
        if (winners.line) {
            lineBtn.textContent = `Line: ${winners.line} `;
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

    // Bingo Button Logic: Show if >= 15 called AND Line is won
    if (calledNumbers.size >= 15 && winners.line) {
        bingoBtn.classList.remove('hidden');
        if (winners.bingo) {
            bingoBtn.textContent = `Bingo: ${winners.bingo} `;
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

// Auto Draw Logic
function toggleAutoDraw() {
    // Prevent auto draw if Bingo is won
    if (winners.bingo) {
        alert("Game is over (Bingo won)!");
        return;
    }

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
    if (calledNumbers.size >= TOTAL_NUMBERS || winners.bingo) return;

    isAutoDrawPaused = false;
    isAnimating = false; // Force reset animation state if stuck

    updateAutoDrawUI("Pause Auto Draw");

    // Immediate first draw if not animating, then interval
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
        autoDrawBtn.classList.add('text-brand-400', 'border-slate-700');
    } else {
        autoDrawBtn.classList.add('bg-brand-900', 'border-brand-500', 'text-white');
        autoDrawBtn.classList.remove('text-brand-400', 'border-slate-700');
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

    // Animation effect for "rolling"
    let rolls = 0;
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
    updateWinButtons(); // Check visibility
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
    const ballElement = document.getElementById(`ball - ${number} `);
    if (ballElement) {
        ballElement.classList.remove('inactive');
        ballElement.classList.add('active');
    }
}

function updateCurrentNumberDisplay(number) {
    currentNumberDisplay.textContent = number;
    currentNumberDisplay.classList.remove('text-slate-500');
    currentNumberDisplay.classList.add('text-white', 'number-reveal');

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

                // Restore winners
                if (state.winners) {
                    winners = state.winners;
                }

                // Update Win Buttons
                updateWinButtons();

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
    stopAutoDraw();
    calledNumbers.clear();
    winners = { line: null, bingo: null }; // Reset winners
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
    currentNumberDisplay.classList.add('text-white');

    historyRow.innerHTML = '';
    countDisplay.textContent = "0";
    isAnimating = false;
    drawBtn.disabled = false;
    drawBtn.classList.remove('opacity-75', 'cursor-not-allowed');

    updateWinButtons(); // Hide them
}

// Start
initGame();