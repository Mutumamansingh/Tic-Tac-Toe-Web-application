// script.js - Tic Tac Toe with PvP and Minimax AI + UI/Accessibility

(() => {
  /* ---------- DOM ---------- */
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const newGameBtn = document.getElementById('newGame');
  const aiToggle = document.getElementById('aiToggle');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreDrawEl = document.getElementById('scoreDraw');
  const undoBtn = document.getElementById('undo');

  /* ---------- State ---------- */
  let board = Array(9).fill(null); // cells: null | 'X' | 'O'
  let currentPlayer = 'X';
  let running = true;
  let scores = { X: 0, O: 0, Draws: 0 };
  let moveHistory = []; // store indices to support undo
  let aiEnabled = false;
  const winningLines = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  /* ---------- UI helpers ---------- */
  function createBoardUI() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell empty';
      cell.setAttribute('role', 'button');
      cell.setAttribute('aria-label', `Cell ${i+1}`);
      cell.setAttribute('data-index', i);
      cell.setAttribute('tabindex', i === 0 ? '0' : '-1'); // initial focus on first cell
      cell.addEventListener('click', onCellClick);
      cell.addEventListener('keydown', onCellKeydown);
      boardEl.appendChild(cell);
    }
  }

  function updateUI() {
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach((el, idx) => {
      const val = board[idx];
      el.classList.toggle('empty', !val);
      el.classList.remove('win','lose');
      el.textContent = val || '';
      el.setAttribute('aria-pressed', val ? 'true' : 'false');
    });
    // Announce status
    if (!running) {
      const winner = checkWinner(board);
      if (winner === 'draw') statusEl.textContent = "It's a draw!";
      else statusEl.textContent = `Player ${winner} wins!`;
    } else {
      statusEl.textContent = `Turn: ${currentPlayer}${aiEnabled && currentPlayer === 'O' ? ' (AI)' : ''}`;
    }
    // update scores
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreDrawEl.textContent = scores.Draws;
    // undo availability
    undoBtn.disabled = moveHistory.length === 0;
  }

  function setFocusToCell(index) {
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach((c,i)=> c.setAttribute('tabindex', i === index ? '0' : '-1'));
    cells[index]?.focus();
  }

  /* ---------- Game logic ---------- */
  function onCellClick(e) {
    const idx = Number(e.currentTarget.dataset.index);
    handleMove(idx);
  }

  function onCellKeydown(e) {
    const idx = Number(e.currentTarget.dataset.index);
    // Enter/Space activates
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleMove(idx);
      return;
    }
    // Arrow navigation
    const mapping = {
      ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3
    };
    if (mapping[e.key]) {
      e.preventDefault();
      let next = idx + mapping[e.key];
      if (next < 0) next = idx; 
      if (next > 8) next = idx;
      // wrap horizontally small logic
      if (e.key === 'ArrowRight' && idx % 3 === 2) next = idx; 
      if (e.key === 'ArrowLeft' && idx % 3 === 0) next = idx;
      setFocusToCell(next);
      return;
    }
  }

  function handleMove(index) {
    if (!running) return;
    if (board[index] !== null) return; // occupied
    // place
    board[index] = currentPlayer;
    moveHistory.push(index);
    // check for win/draw
    const winner = checkWinner(board);
    if (winner) {
      running = false;
      highlightWinningCells(winner === 'draw' ? [] : winner);
      if (winner === 'draw') scores.Draws++;
      else scores[winner]++;
      updateUI();
      return;
    }
    // switch player
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateUI();

    // If AI is enabled and it's AI's turn (we'll make AI play 'O')
    if (aiEnabled && running && currentPlayer === 'O') {
      // small delay to feel natural
      setTimeout(() => {
        const aiMove = bestMove(board, 'O');
        if (aiMove !== null) {
          handleMove(aiMove);
        }
      }, 220);
    }
  }

  function checkWinner(bd) {
    // returns 'X' or 'O' or 'draw' or null
    for (const line of winningLines) {
      const [a,b,c] = line;
      if (bd[a] && bd[a] === bd[b] && bd[a] === bd[c]) {
        return bd[a];
      }
    }
    if (bd.every(cell => cell !== null)) return 'draw';
    return null;
  }

  function highlightWinningCells(winner) {
    if (!winner || winner === 'draw') return;
    // find the winning line and add 'win' class
    for (const line of winningLines) {
      const [a,b,c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        const cells = boardEl.querySelectorAll('.cell');
        [a,b,c].forEach(i => cells[i].classList.add('win'));
        break;
      }
    }
  }

  /* ---------- Undo ---------- */
  function undoLast() {
    if (!moveHistory.length || !running) return;
    // Remove last move
    const last = moveHistory.pop();
    board[last] = null;
    // Switch player back
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateUI();
  }

  /* ---------- New Game ---------- */
  function newGame(resetScores = false) {
    board = Array(9).fill(null);
    currentPlayer = 'X';
    running = true;
    moveHistory = [];
    if (resetScores) scores = { X:0, O:0, Draws:0 };
    // remove highlight classes
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach(c => c.classList.remove('win','lose'));
    updateUI();
    setFocusToCell(0);
    // If AI is enabled and AI is X (not in this implementation), handle accordingly.
  }

  /* ---------- Minimax AI (optimal) ---------- */
  // We'll implement minimax where AI plays 'O'
  function bestMove(bd, aiPlayer) {
    // If board empty, choose center for faster good play
    if (bd.every(cell => cell === null)) return 4;
    const opponent = aiPlayer === 'X' ? 'O' : 'X';

    function minimax(state, player) {
      const winner = checkWinner(state);
      if (winner === aiPlayer) return { score: 10 };
      if (winner === opponent) return { score: -10 };
      if (winner === 'draw') return { score: 0 };

      const moves = [];
      for (let i = 0; i < 9; i++) {
        if (state[i] === null) {
          const move = { index: i };
          state[i] = player;
          const result = minimax(state, player === 'X' ? 'O' : 'X');
          move.score = result.score;
          state[i] = null;
          moves.push(move);
        }
      }

      // Choose best move depending on player
      let best;
      if (player === aiPlayer) {
        // maximize
        let bestScore = -Infinity;
        for (const m of moves) if (m.score > bestScore) { bestScore = m.score; best = m; }
      } else {
        // minimize
        let bestScore = Infinity;
        for (const m of moves) if (m.score < bestScore) { bestScore = m.score; best = m; }
      }
      return best || { score: 0 };
    }

    const move = minimax(bd.slice(), aiPlayer);
    return move.index ?? null;
  }

  /* ---------- Event wiring ---------- */
  newGameBtn.addEventListener('click', () => newGame(false));
  aiToggle.addEventListener('change', (e) => {
    aiEnabled = e.target.checked;
    // If enabling AI and it's O's turn, let AI play
    updateUI();
    if (aiEnabled && running && currentPlayer === 'O') {
      setTimeout(()=> {
        const m = bestMove(board, 'O');
        if (m !== null) handleMove(m);
      }, 200);
    }
  });
  undoBtn.addEventListener('click', undoLast);

  // Keyboard shortcuts on document
  document.addEventListener('keydown', (e) => {
    // avoid interfering when focus is in inputs (none here), still keep safe
    if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key.toLowerCase() === 'u') undoLast();
    if (e.key.toLowerCase() === 'n') newGame(false);
    if (e.key.toLowerCase() === 'a') {
      aiToggle.checked = !aiToggle.checked;
      aiToggle.dispatchEvent(new Event('change'));
    }
  });

  /* ---------- Init ---------- */
  createBoardUI();
  newGame(true); // start with cleared scores and board

  /* ---------- Expose for debugging (optional) ---------- */
  window.TicTacToe = {
    newGame, handleMove, get board(){ return board.slice(); }, setAI: (v)=> { aiToggle.checked = v; aiToggle.dispatchEvent(new Event('change')); }
  };
})();
