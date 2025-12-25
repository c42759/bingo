document.addEventListener('DOMContentLoaded', () => {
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

    // Initialize Game
    function initGame() {
        renderBoard();
        attachEventListeners();
        resetGame();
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
        drawBtn.addEventListener('click', drawNumber);
        resetBtn.addEventListener('click', confirmReset);
    }

    // Draw a random number
    function drawNumber() {
        if (isAnimating) return;
        if (calledNumbers.size >= TOTAL_NUMBERS) {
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

    function confirmReset() {
        if (calledNumbers.size > 0 && confirm("Are you sure you want to start a new game?")) {
            resetGame();
        } else if (calledNumbers.size === 0) {
            // just reset silently if empty
            resetGame();
        }
    }

    function resetGame() {
        calledNumbers.clear();

        // Reset Grid
        const balls = document.querySelectorAll('.bingo-ball');
        balls.forEach(ball => {
            ball.classList.remove('active');
            ball.classList.add('inactive');
        });

        // Reset Display
        currentNumberDisplay.textContent = "--";
        historyRow.innerHTML = '';
        countDisplay.textContent = "0";
        isAnimating = false;
        drawBtn.disabled = false;
    }

    // Start
    initGame();
});
