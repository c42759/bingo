// Bingo Ticket Generator & Logic

const ticketGrid = document.getElementById('ticket-grid');
const newTicketBtn = document.getElementById('new-ticket-btn');

// Ranges for 90-ball bingo
// Col 0: 1-9, Col 1: 10-19, ..., Col 8: 80-90
const COL_RANGES = [
    { min: 1, max: 9 },
    { min: 10, max: 19 },
    { min: 20, max: 29 },
    { min: 30, max: 39 },
    { min: 40, max: 49 },
    { min: 50, max: 59 },
    { min: 60, max: 69 },
    { min: 70, max: 79 },
    { min: 80, max: 90 }
];

const themeToggle = document.getElementById('theme-toggle');
const sunIcon = document.getElementById('sun-icon');
const moonIcon = document.getElementById('moon-icon');

function init() {
    newTicketBtn.addEventListener('click', generateTicket);
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    initTheme();

    // Load existing or generate new
    const saved = localStorage.getItem('myTicket');
    if (saved) {
        renderTicket(JSON.parse(saved));
    } else {
        generateTicket();
    }
}

function initTheme() {
    // Check storage or default to dark
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) || !savedTheme;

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

function generateTicket() {
    // 1. Determine how many numbers per column (Total 15, Min 1, Max 3)
    const colCounts = new Array(9).fill(1); // Min 1 per col
    let remaining = 15 - 9; // 6 to distribute

    // Randomly distribute remaining
    while (remaining > 0) {
        const colIndex = Math.floor(Math.random() * 9);
        if (colCounts[colIndex] < 3) {
            colCounts[colIndex]++;
            remaining--;
        }
    }

    // 2. Generate Numbers for each column
    const columns = [];
    for (let i = 0; i < 9; i++) {
        const count = colCounts[i];
        const range = COL_RANGES[i];
        const nums = new Set();
        while (nums.size < count) {
            const num = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
            nums.add(num);
        }
        columns.push(Array.from(nums).sort((a, b) => a - b));
    }

    // 3. Assign to Rows (3 rows, 5 items per row)
    // We use a randomized backtracking approach or simple retry for valid arrangement
    // Because the constraints are tight, a simple random placement might fail invalid column constraints (ordering).
    // Actually, since we have sorted columns, if a column has:
    // 3 nums -> Must match Row 0, 1, 2
    // 2 nums -> Must match (0,1), (0,2), or (1,2)
    // 1 num  -> Must match 0, 1, or 2
    // And row totals must be 5.

    let grid = null;
    let attempts = 0;
    while (!grid && attempts < 1000) {
        grid = tryArrangegrid(columns);
        attempts++;
    }

    if (!grid) {
        console.error("Failed to generate valid ticket, retrying...");
        generateTicket(); // Recursion fallback
        return;
    }

    // Save and Render
    localStorage.setItem('myTicket', JSON.stringify(grid));
    // Clear marks on new ticket
    localStorage.removeItem('myTicketMarks');
    renderTicket(grid);
}

function tryArrangegrid(columns) {
    // Initialize 3 rows
    const rows = [[], [], []]; // We will store indices of columns that have numbers in this row

    // 1. Force placement for 3-count columns
    for (let c = 0; c < 9; c++) {
        if (columns[c].length === 3) {
            rows[0].push(c);
            rows[1].push(c);
            rows[2].push(c);
        }
    }

    // 2. Handle 2-count columns
    // Options: [0,1], [0,2], [1,2]
    // We shuffle options to randomize
    for (let c = 0; c < 9; c++) {
        if (columns[c].length === 2) {
            const options = [
                [0, 1], [0, 2], [1, 2]
            ];
            const choice = options[Math.floor(Math.random() * options.length)];
            rows[choice[0]].push(c);
            rows[choice[1]].push(c);
        }
    }

    // 3. Handle 1-count columns
    // Options: [0], [1], [2]
    for (let c = 0; c < 9; c++) {
        if (columns[c].length === 1) {
            const r = Math.floor(Math.random() * 3);
            rows[r].push(c);
        }
    }

    // 4. Validate Row Counts
    if (rows[0].length !== 5 || rows[1].length !== 5 || rows[2].length !== 5) {
        return null; // Invalid distribution
    }

    // 5. Construct Grid Data
    // grid[row][col] = number or null
    const finalGrid = Array(3).fill(null).map(() => Array(9).fill(null));

    // Fill numbers based on assignments
    // We must consume numbers from columns in order
    // Track consumption index for each column
    const colConsume = new Array(9).fill(0);

    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            // Check if this column is assigned to this row
            if (rows[r].includes(c)) {
                // Determine which number to pick.
                // Constraint: Order must be maintained.
                // Col has N items. 
                // If N=3, Row 0 gets idx 0, Row 1 gets idx 1, Row 2 gets idx 2.
                // If N=2, indices depends on gaps.
                //    - If Rows (0,1) -> 0 at 0, 1 at 1.
                //    - If Rows (0,2) -> 0 at 0, 1 at 2.
                //    - If Rows (1,2) -> 0 at 1, 1 at 2.
                // If N=1, item goes to assigned row.

                // Simplified: We can just use a usage index?
                // NO. If we have [10, 19] (count 2) assigned to Rows 0 and 2.
                // Row 0 must take 10. Row 2 must take 19.
                // Row 1 is skipped.
                // So for a column, valid row indices must map to number indices 0..N-1.

                // Let's check correctness of logic: 
                // Since we iterate r 0->2:
                // If r=0 and c is in row 0, we take first available number? 
                // Yes, because 0 is always top.
                // If r=1 and c is in row 1, we take next. 
                // Yes.

                finalGrid[r][c] = columns[c][colConsume[c]];
                colConsume[c]++;
            }
        }
    }

    return finalGrid;
}

function renderTicket(grid) {
    ticketGrid.innerHTML = '';

    // Load marks
    let marks = [];
    try {
        marks = JSON.parse(localStorage.getItem('myTicketMarks')) || [];
    } catch (e) { }

    // Key to identify cell: r-c

    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            const val = grid[r][c];

            if (val !== null) {
                cell.className = 'ticket-cell number-cell';
                cell.textContent = val;

                const cellId = `${r}-${c}`;
                if (marks.includes(cellId)) {
                    cell.classList.add('marked');
                }

                cell.addEventListener('click', () => {
                    cell.classList.toggle('marked');
                    saveMarks();
                });

                // Add unique ID for persistence of marks
                cell.dataset.id = cellId;

            } else {
                cell.className = 'ticket-cell empty-cell';
            }

            ticketGrid.appendChild(cell);
        }
    }
}

function saveMarks() {
    const markedCells = document.querySelectorAll('.number-cell.marked');
    const marks = Array.from(markedCells).map(el => el.dataset.id);
    localStorage.setItem('myTicketMarks', JSON.stringify(marks));
}

// Start
init();
