// Shaxmat donalari Unicode belgilari
const PIECES = {
    wK: '&#9812;', wQ: '&#9813;', wR: '&#9814;', wB: '&#9815;', wN: '&#9816;', wP: '&#9817;',
    bK: '&#9818;', bQ: '&#9819;', bR: '&#9820;', bB: '&#9821;', bN: '&#9822;', bP: '&#9823;'
};

// Boshlang'ich taxta holati
const INITIAL_BOARD = [
    ['bR','bN','bB','bQ','bK','bB','bN','bR'],
    ['bP','bP','bP','bP','bP','bP','bP','bP'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['wP','wP','wP','wP','wP','wP','wP','wP'],
    ['wR','wN','wB','wQ','wK','wB','wN','wR']
];

let board = [];
let selectedSquare = null;
let currentTurn = 'w'; // 'w' = oq, 'b' = qora
let moveHistory = [];
let capturedWhite = [];
let capturedBlack = [];
let lastMove = null;
let whiteKingMoved = false;
let blackKingMoved = false;
let whiteRookMovedLeft = false;
let whiteRookMovedRight = false;
let blackRookMovedLeft = false;
let blackRookMovedRight = false;
let enPassantTarget = null;

function newGame() {
    board = INITIAL_BOARD.map(row => [...row]);
    selectedSquare = null;
    currentTurn = 'w';
    moveHistory = [];
    capturedWhite = [];
    capturedBlack = [];
    lastMove = null;
    whiteKingMoved = false;
    blackKingMoved = false;
    whiteRookMovedLeft = false;
    whiteRookMovedRight = false;
    blackRookMovedLeft = false;
    blackRookMovedRight = false;
    enPassantTarget = null;
    document.getElementById('game-status').textContent = '';
    renderBoard();
    updateTurnIndicator();
    updateCaptured();
}

function renderBoard() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            square.className = 'square ' + ((row + col) % 2 === 0 ? 'light' : 'dark');
            square.dataset.row = row;
            square.dataset.col = col;

            if (board[row][col]) {
                square.innerHTML = PIECES[board[row][col]];
            }

            // Tanlangan katak
            if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
                square.classList.add('selected');
            }

            // Mumkin bo'lgan yurishlar
            if (selectedSquare) {
                const moves = getValidMoves(selectedSquare.row, selectedSquare.col);
                const isValidMove = moves.some(m => m.row === row && m.col === col);
                if (isValidMove) {
                    if (board[row][col]) {
                        square.classList.add('valid-capture');
                    } else {
                        square.classList.add('valid-move');
                    }
                }
            }

            // Oxirgi yurish
            if (lastMove) {
                if ((row === lastMove.fromRow && col === lastMove.fromCol) ||
                    (row === lastMove.toRow && col === lastMove.toCol)) {
                    square.classList.add('last-move');
                }
            }

            // Shah holati
            if (isInCheck(currentTurn)) {
                const kingPos = findKing(currentTurn);
                if (kingPos && kingPos.row === row && kingPos.col === col) {
                    square.classList.add('check');
                }
            }

            square.addEventListener('click', () => handleSquareClick(row, col));
            boardEl.appendChild(square);
        }
    }
}

function handleSquareClick(row, col) {
    const piece = board[row][col];

    if (selectedSquare) {
        const moves = getValidMoves(selectedSquare.row, selectedSquare.col);
        const isValidMove = moves.some(m => m.row === row && m.col === col);

        if (isValidMove) {
            makeMove(selectedSquare.row, selectedSquare.col, row, col);
            selectedSquare = null;
        } else if (piece && piece[0] === currentTurn) {
            selectedSquare = { row, col };
        } else {
            selectedSquare = null;
        }
    } else {
        if (piece && piece[0] === currentTurn) {
            selectedSquare = { row, col };
        }
    }

    renderBoard();
}

function makeMove(fromRow, fromCol, toRow, toCol) {
    const piece = board[fromRow][fromCol];
    const captured = board[toRow][toCol];

    // Tarixga saqlash
    moveHistory.push({
        from: { row: fromRow, col: fromCol },
        to: { row: toRow, col: toCol },
        piece: piece,
        captured: captured,
        enPassantTarget: enPassantTarget,
        whiteKingMoved, blackKingMoved,
        whiteRookMovedLeft, whiteRookMovedRight,
        blackRookMovedLeft, blackRookMovedRight
    });

    // Olingan dona
    if (captured) {
        if (captured[0] === 'w') capturedWhite.push(captured);
        else capturedBlack.push(captured);
    }

    // En passant olish
    if (piece[1] === 'P' && toCol !== fromCol && !captured) {
        const capturedPawn = board[fromRow][toCol];
        if (capturedPawn) {
            if (capturedPawn[0] === 'w') capturedWhite.push(capturedPawn);
            else capturedBlack.push(capturedPawn);
        }
        board[fromRow][toCol] = '';
        moveHistory[moveHistory.length - 1].enPassantCapture = { row: fromRow, col: toCol, piece: capturedPawn };
    }

    // En passant imkoniyati
    enPassantTarget = null;
    if (piece[1] === 'P' && Math.abs(toRow - fromRow) === 2) {
        enPassantTarget = { row: (fromRow + toRow) / 2, col: fromCol };
    }

    // Rokirovka
    if (piece[1] === 'K') {
        if (Math.abs(toCol - fromCol) === 2) {
            if (toCol === 6) { // Qisqa rokirovka
                board[fromRow][5] = board[fromRow][7];
                board[fromRow][7] = '';
            } else if (toCol === 2) { // Uzun rokirovka
                board[fromRow][3] = board[fromRow][0];
                board[fromRow][0] = '';
            }
        }
        if (piece[0] === 'w') whiteKingMoved = true;
        else blackKingMoved = true;
    }

    // Tura harakati
    if (piece[1] === 'R') {
        if (piece[0] === 'w') {
            if (fromCol === 0) whiteRookMovedLeft = true;
            if (fromCol === 7) whiteRookMovedRight = true;
        } else {
            if (fromCol === 0) blackRookMovedLeft = true;
            if (fromCol === 7) blackRookMovedRight = true;
        }
    }

    // Yurish
    board[toRow][toCol] = piece;
    board[fromRow][fromCol] = '';

    // Piyoda ko'tarilishi (Farzinga aylantirish)
    if (piece[1] === 'P' && (toRow === 0 || toRow === 7)) {
        board[toRow][toCol] = piece[0] + 'Q';
    }

    lastMove = { fromRow, fromCol, toRow, toCol };

    // Navbatni almashtirish
    currentTurn = currentTurn === 'w' ? 'b' : 'w';
    updateTurnIndicator();
    updateCaptured();
    checkGameState();
}

function undoMove() {
    if (moveHistory.length === 0) return;

    const last = moveHistory.pop();
    board[last.from.row][last.from.col] = last.piece;
    board[last.to.row][last.to.col] = last.captured || '';

    // En passant orqaga
    if (last.enPassantCapture) {
        board[last.enPassantCapture.row][last.enPassantCapture.col] = last.enPassantCapture.piece;
        if (last.enPassantCapture.piece[0] === 'w') capturedWhite.pop();
        else capturedBlack.pop();
    } else if (last.captured) {
        if (last.captured[0] === 'w') capturedWhite.pop();
        else capturedBlack.pop();
    }

    // Rokirovka orqaga
    if (last.piece[1] === 'K' && Math.abs(last.to.col - last.from.col) === 2) {
        if (last.to.col === 6) {
            board[last.from.row][7] = board[last.from.row][5];
            board[last.from.row][5] = '';
        } else if (last.to.col === 2) {
            board[last.from.row][0] = board[last.from.row][3];
            board[last.from.row][3] = '';
        }
    }

    enPassantTarget = last.enPassantTarget;
    whiteKingMoved = last.whiteKingMoved;
    blackKingMoved = last.blackKingMoved;
    whiteRookMovedLeft = last.whiteRookMovedLeft;
    whiteRookMovedRight = last.whiteRookMovedRight;
    blackRookMovedLeft = last.blackRookMovedLeft;
    blackRookMovedRight = last.blackRookMovedRight;

    currentTurn = currentTurn === 'w' ? 'b' : 'w';
    selectedSquare = null;
    lastMove = null;
    document.getElementById('game-status').textContent = '';
    updateTurnIndicator();
    updateCaptured();
    renderBoard();
}

function getValidMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];

    const moves = getPossibleMoves(row, col);

    // Faqat shah holatidan chiqaradigan yurishlar
    return moves.filter(move => {
        return !wouldBeInCheck(row, col, move.row, move.col, piece[0]);
    });
}

function getPossibleMoves(row, col) {
    const piece = board[row][col];
    if (!piece) return [];

    const color = piece[0];
    const type = piece[1];
    const moves = [];

    switch (type) {
        case 'P': getPawnMoves(row, col, color, moves); break;
        case 'R': getSlidingMoves(row, col, color, [[0,1],[0,-1],[1,0],[-1,0]], moves); break;
        case 'N': getKnightMoves(row, col, color, moves); break;
        case 'B': getSlidingMoves(row, col, color, [[1,1],[1,-1],[-1,1],[-1,-1]], moves); break;
        case 'Q': getSlidingMoves(row, col, color, [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]], moves); break;
        case 'K': getKingMoves(row, col, color, moves); break;
    }

    return moves;
}

function getPawnMoves(row, col, color, moves) {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;

    // Oldinga bir qadam
    if (isInBounds(row + dir, col) && !board[row + dir][col]) {
        moves.push({ row: row + dir, col });
        // Oldinga ikki qadam
        if (row === startRow && !board[row + 2 * dir][col]) {
            moves.push({ row: row + 2 * dir, col });
        }
    }

    // Diagonal olish
    for (const dc of [-1, 1]) {
        const nr = row + dir;
        const nc = col + dc;
        if (isInBounds(nr, nc)) {
            if (board[nr][nc] && board[nr][nc][0] !== color) {
                moves.push({ row: nr, col: nc });
            }
            // En passant
            if (enPassantTarget && enPassantTarget.row === nr && enPassantTarget.col === nc) {
                moves.push({ row: nr, col: nc });
            }
        }
    }
}

function getSlidingMoves(row, col, color, directions, moves) {
    for (const [dr, dc] of directions) {
        let r = row + dr;
        let c = col + dc;
        while (isInBounds(r, c)) {
            if (!board[r][c]) {
                moves.push({ row: r, col: c });
            } else {
                if (board[r][c][0] !== color) {
                    moves.push({ row: r, col: c });
                }
                break;
            }
            r += dr;
            c += dc;
        }
    }
}

function getKnightMoves(row, col, color, moves) {
    const offsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (isInBounds(r, c) && (!board[r][c] || board[r][c][0] !== color)) {
            moves.push({ row: r, col: c });
        }
    }
}

function getKingMoves(row, col, color, moves) {
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const r = row + dr;
            const c = col + dc;
            if (isInBounds(r, c) && (!board[r][c] || board[r][c][0] !== color)) {
                moves.push({ row: r, col: c });
            }
        }
    }

    // Rokirovka
    if (color === 'w' && !whiteKingMoved && row === 7 && col === 4) {
        // Qisqa rokirovka
        if (!whiteRookMovedRight && board[7][7] === 'wR' && !board[7][5] && !board[7][6]) {
            if (!isSquareAttacked(7, 4, 'b') && !isSquareAttacked(7, 5, 'b') && !isSquareAttacked(7, 6, 'b')) {
                moves.push({ row: 7, col: 6 });
            }
        }
        // Uzun rokirovka
        if (!whiteRookMovedLeft && board[7][0] === 'wR' && !board[7][1] && !board[7][2] && !board[7][3]) {
            if (!isSquareAttacked(7, 4, 'b') && !isSquareAttacked(7, 3, 'b') && !isSquareAttacked(7, 2, 'b')) {
                moves.push({ row: 7, col: 2 });
            }
        }
    } else if (color === 'b' && !blackKingMoved && row === 0 && col === 4) {
        // Qisqa rokirovka
        if (!blackRookMovedRight && board[0][7] === 'bR' && !board[0][5] && !board[0][6]) {
            if (!isSquareAttacked(0, 4, 'w') && !isSquareAttacked(0, 5, 'w') && !isSquareAttacked(0, 6, 'w')) {
                moves.push({ row: 0, col: 6 });
            }
        }
        // Uzun rokirovka
        if (!blackRookMovedLeft && board[0][0] === 'bR' && !board[0][1] && !board[0][2] && !board[0][3]) {
            if (!isSquareAttacked(0, 4, 'w') && !isSquareAttacked(0, 3, 'w') && !isSquareAttacked(0, 2, 'w')) {
                moves.push({ row: 0, col: 2 });
            }
        }
    }
}

function isInBounds(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function isSquareAttacked(row, col, byColor) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece[0] === byColor) {
                const moves = getPossibleMoves(r, c);
                if (moves.some(m => m.row === row && m.col === col)) {
                    return true;
                }
            }
        }
    }
    return false;
}

function findKing(color) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] === color + 'K') {
                return { row: r, col: c };
            }
        }
    }
    return null;
}

function isInCheck(color) {
    const king = findKing(color);
    if (!king) return false;
    const enemy = color === 'w' ? 'b' : 'w';
    return isSquareAttacked(king.row, king.col, enemy);
}

function wouldBeInCheck(fromRow, fromCol, toRow, toCol, color) {
    // Vaqtinchalik yurish
    const originalFrom = board[fromRow][fromCol];
    const originalTo = board[toRow][toCol];
    const piece = board[fromRow][fromCol];

    board[toRow][toCol] = piece;
    board[fromRow][fromCol] = '';

    // En passant vaqtida
    let enPassantCaptured = '';
    if (piece[1] === 'P' && toCol !== fromCol && !originalTo) {
        enPassantCaptured = board[fromRow][toCol];
        board[fromRow][toCol] = '';
    }

    const inCheck = isInCheck(color);

    // Orqaga qaytarish
    board[fromRow][fromCol] = originalFrom;
    board[toRow][toCol] = originalTo;
    if (enPassantCaptured) {
        board[fromRow][toCol] = enPassantCaptured;
    }

    return inCheck;
}

function hasValidMoves(color) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] && board[r][c][0] === color) {
                if (getValidMoves(r, c).length > 0) return true;
            }
        }
    }
    return false;
}

function checkGameState() {
    const statusEl = document.getElementById('game-status');

    if (!hasValidMoves(currentTurn)) {
        if (isInCheck(currentTurn)) {
            const winner = currentTurn === 'w' ? 'Qora' : 'Oq';
            statusEl.textContent = `Shoh va mat! ${winner} g'alaba qozondi!`;
            statusEl.style.color = '#ff6b6b';
        } else {
            statusEl.textContent = 'Pat! O\'yin durrang!';
            statusEl.style.color = '#ffa500';
        }
    } else if (isInCheck(currentTurn)) {
        statusEl.textContent = 'Shah!';
        statusEl.style.color = '#ff4444';
    } else {
        statusEl.textContent = '';
    }
}

function updateTurnIndicator() {
    const el = document.getElementById('current-turn');
    el.textContent = currentTurn === 'w' ? 'Oq yuradi' : 'Qora yuradi';
}

function updateCaptured() {
    document.getElementById('captured-white').innerHTML = capturedWhite.map(p => PIECES[p]).join(' ');
    document.getElementById('captured-black').innerHTML = capturedBlack.map(p => PIECES[p]).join(' ');
}

// O'yinni boshlash
newGame();
