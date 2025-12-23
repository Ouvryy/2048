import React, { useState, useEffect, useCallback, useRef } from 'react';

// --- PALETTE DE COULEURS ---
const THEME = {
  50: '#F2EFF5',
  100: '#D9D3E4',
  200: '#C1B6D2',
  300: '#A99AC1',
  400: '#8C78AD',
  500: '#78619E',
  600: '#634F82',
  700: '#4D3E65',
  800: '#372D49',
  900: '#221B2C',
  950: '#0C0A10',
};

// --- LOGIQUE DU JEU (Helpers) ---
const getEmptyBoard = () => Array(4).fill().map(() => Array(4).fill(0));

const addRandomTile = (board) => {
  let emptyTiles = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) emptyTiles.push({ r, c });
    }
  }
  if (emptyTiles.length === 0) return board;
  const { r, c } = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
  const newBoard = JSON.parse(JSON.stringify(board));
  newBoard[r][c] = Math.random() < 0.9 ? 2 : 4;
  return newBoard;
};

const checkGameOver = (board) => {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) return false;
    }
  }
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (c < 3 && board[r][c] === board[r][c + 1]) return false;
      if (r < 3 && board[r][c] === board[r + 1][c]) return false;
    }
  }
  return true;
};

const slideRow = (row) => {
  let arr = row.filter((val) => val);
  let scoreGained = 0;
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] !== 0 && arr[i] === arr[i + 1]) {
      arr[i] *= 2;
      scoreGained += arr[i];
      arr[i + 1] = 0;
    }
  }
  arr = arr.filter((val) => val);
  while (arr.length < 4) {
    arr.push(0);
  }
  return { newRow: arr, points: scoreGained };
};

const rotateLeft = (board) => {
  const newBoard = getEmptyBoard();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      newBoard[r][c] = board[c][3 - r];
    }
  }
  return newBoard;
};

// --- COMPOSANT PRINCIPAL ---
const Game2048 = () => {
  const [board, setBoard] = useState(getEmptyBoard());
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  
  // États pour l'IA
  const [aiRunning, setAiRunning] = useState(false);
  const [currentAlgo, setCurrentAlgo] = useState(null);
  
  // Ref pour accéder à l'état à jour dans les timeouts
  const boardRef = useRef(board);
  boardRef.current = board;
  const gameOverRef = useRef(gameOver);
  gameOverRef.current = gameOver;

  // Configuration globale styles
  useEffect(() => {
    const originalBodyStyle = document.body.style.cssText;
    const originalHtmlStyle = document.documentElement.style.cssText;
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.width = "100%";
    document.body.style.height = "100%";
    document.documentElement.style.width = "100%";
    document.documentElement.style.height = "100%";
    document.body.style.backgroundColor = THEME[50];
    document.documentElement.style.backgroundColor = THEME[50];
    document.body.style.fontFamily = '"Clear Sans", "Helvetica Neue", Arial, sans-serif';
    return () => {
      document.body.style.cssText = originalBodyStyle;
      document.documentElement.style.cssText = originalHtmlStyle;
    };
  }, []);

  const initGame = () => {
    let initialBoard = getEmptyBoard();
    initialBoard = addRandomTile(initialBoard);
    initialBoard = addRandomTile(initialBoard);
    setBoard(initialBoard);
    setScore(0);
    setGameOver(false);
    setAiRunning(false); // Stop AI on reset
  };

  useEffect(() => {
    initGame();
  }, []);

  // Logique de mouvement centralisée (appelée par clavier ou IA)
  const executeMove = useCallback((direction) => {
    if (gameOverRef.current) return false;

    let currentBoard = boardRef.current;
    let points = 0;
    let moved = false;

    const moveLeft = (b) => {
      let newB = [];
      let totalPoints = 0;
      for (let r = 0; r < 4; r++) {
        const { newRow, points: p } = slideRow(b[r]);
        newB.push(newRow);
        totalPoints += p;
      }
      return { board: newB, points: totalPoints };
    };

    let processed;

    if (direction === 'ArrowLeft') {
      processed = moveLeft(currentBoard);
      if (JSON.stringify(currentBoard) !== JSON.stringify(processed.board)) {
        currentBoard = processed.board;
        points = processed.points;
        moved = true;
      }
    } else if (direction === 'ArrowRight') {
      let rotated = currentBoard.map(row => [...row].reverse());
      processed = moveLeft(rotated);
      currentBoard = processed.board.map(row => [...row].reverse());
      if (JSON.stringify(boardRef.current) !== JSON.stringify(currentBoard)) {
        points = processed.points;
        moved = true;
      }
    } else if (direction === 'ArrowUp') {
      let rotated = rotateLeft(currentBoard);
      processed = moveLeft(rotated);
      currentBoard = rotateLeft(rotateLeft(rotateLeft(processed.board)));
      if (JSON.stringify(boardRef.current) !== JSON.stringify(currentBoard)) {
        points = processed.points;
        moved = true;
      }
    } else if (direction === 'ArrowDown') {
      let rotated = rotateLeft(rotateLeft(rotateLeft(currentBoard)));
      processed = moveLeft(rotated);
      currentBoard = rotateLeft(processed.board);
      if (JSON.stringify(boardRef.current) !== JSON.stringify(currentBoard)) {
        points = processed.points;
        moved = true;
      }
    }

    if (moved) {
      const boardWithNewTile = addRandomTile(currentBoard);
      setBoard(boardWithNewTile);
      setScore(s => s + points);
      if (checkGameOver(boardWithNewTile)) {
        setGameOver(true);
        setAiRunning(false); // Stop AI si perdu
      }
      return true;
    }
    return false;
  }, []);

  const handleKeyDown = useCallback((e) => {
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.key) > -1) {
        e.preventDefault();
        executeMove(e.key);
    }
  }, [executeMove]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // --- LOGIQUE PYTHON AI ---
  
  const fetchAiMove = async (algoId) => {
    try {
        const response = await fetch('http://127.0.0.1:5000/get-move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                board: boardRef.current,
                algo_id: algoId 
            }),
        });
        const data = await response.json();
        return data.move;
    } catch (error) {
        console.error("Erreur connexion Python:", error);
        setAiRunning(false);
        return null;
    }
  };

  // Boucle de jeu IA
  useEffect(() => {
    let timeoutId;

    const runAiLoop = async () => {
        if (aiRunning && !gameOverRef.current && currentAlgo) {
            const move = await fetchAiMove(currentAlgo);
            if (move) {
                executeMove(move);
                // Vitesse de l'IA (en ms) - plus petit = plus rapide
                timeoutId = setTimeout(runAiLoop, 100); 
            } else {
                setAiRunning(false);
            }
        }
    };

    if (aiRunning) {
        runAiLoop();
    }

    return () => clearTimeout(timeoutId);
  }, [aiRunning, currentAlgo, executeMove]);

  const toggleAi = (algoId) => {
    if (aiRunning && currentAlgo === algoId) {
        setAiRunning(false);
        setCurrentAlgo(null);
    } else {
        setCurrentAlgo(algoId);
        setAiRunning(true);
    }
  };

  // --- STYLES ---
  const styles = {
    mainWrapper: {
      width: '100vw', minHeight: '100vh',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      backgroundColor: THEME[50], overflowX: 'hidden',
    },
    scrollContainer: {
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '20px', boxSizing: 'border-box',
    },
    header: {
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      marginBottom: '30px', width: '400px', maxWidth: '100%',
    },
    title: {
      fontSize: '60px', fontWeight: 'bold', margin: 0,
      color: THEME[800], textAlign: 'center', lineHeight: 1.1,
    },
    subtitle: {
      fontSize: '18px', color: THEME[500], margin: '5px 0 20px 0',
      fontWeight: 'normal', textAlign: 'center',
    },
    // Nouvelle barre d'IA
    aiControls: {
        display: 'flex', gap: '10px', marginBottom: '20px',
        flexWrap: 'wrap', justifyContent: 'center'
    },
    aiButton: (isActive) => ({
        backgroundColor: isActive ? THEME[800] : THEME[300],
        color: 'white', border: 'none', padding: '8px 15px',
        borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold',
        fontSize: '14px', transition: 'all 0.2s',
        boxShadow: isActive ? `0 0 10px ${THEME[500]}` : 'none'
    }),
    controlsRow: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      width: '100%', marginBottom: '20px',
    },
    button: {
      backgroundColor: THEME[600], color: 'white', border: 'none',
      padding: '12px 25px', fontSize: '18px', borderRadius: '5px',
      cursor: 'pointer', fontWeight: 'bold', boxShadow: `0 4px 0 ${THEME[800]}`,
      transition: 'transform 0.1s', outline: 'none',
    },
    scoreBox: {
      backgroundColor: THEME[800], padding: '8px 25px',
      borderRadius: '5px', color: 'white', textAlign: 'center',
      minWidth: '100px', boxShadow: `0 4px 0 ${THEME[950]}`,
    },
    scoreLabel: { fontSize: '13px', color: THEME[200], textTransform: 'uppercase', fontWeight: 'bold' },
    scoreValue: { fontSize: '25px', fontWeight: 'bold', lineHeight: '1.2' },
    gameContainer: {
      position: 'relative', padding: '15px', backgroundColor: THEME[800],
      borderRadius: '6px', width: '400px', height: '400px',
      boxShadow: '0 20px 50px rgba(0,0,0,0.1)', maxWidth: '100%',
      aspectRatio: '1/1', boxSizing: 'border-box',
    },
    grid: {
      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
      gridTemplateRows: 'repeat(4, 1fr)', gap: '15px', width: '100%', height: '100%',
    },
    tileBase: {
      width: '100%', height: '100%', borderRadius: '3px',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      fontWeight: 'bold', fontSize: '35px', transition: 'all 0.1s ease-in-out',
    },
    overlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(238, 228, 218, 0.73)', display: 'flex',
      flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
      zIndex: 10, borderRadius: '6px',
    },
    gameOverText: { fontSize: '50px', fontWeight: 'bold', color: THEME[800], marginBottom: '20px' }
  };

  const getTileStyle = (value) => {
    const style = { ...styles.tileBase };
    if (value === 0) { style.backgroundColor = THEME[700]; return style; }
    style.color = value < 8 ? THEME[900] : '#fff';
    switch (value) {
      case 2: style.backgroundColor = THEME[100]; break;
      case 4: style.backgroundColor = THEME[200]; break;
      case 8: style.backgroundColor = THEME[300]; style.color = '#fff'; break;
      case 16: style.backgroundColor = THEME[400]; style.color = '#fff'; break;
      case 32: style.backgroundColor = THEME[500]; style.color = '#fff'; break;
      case 64: style.backgroundColor = THEME[600]; style.color = '#fff'; break;
      case 128: case 256: case 512: case 1024: case 2048:
        style.backgroundColor = THEME[900];
        style.boxShadow = `0 0 30px 10px ${THEME[500]}, inset 0 0 0 1px rgba(255,255,255,0.2)`;
        style.fontSize = '25px'; break;
      default: style.backgroundColor = THEME[950]; break;
    }
    return style;
  };

  return (
    <div style={styles.mainWrapper}>
        <div style={styles.scrollContainer}>
            <div style={styles.header}>
                <h1 style={styles.title}>IA VS 2048</h1>
                <h3 style={styles.subtitle}>By Clément Mara Ouvry</h3>
                
                {/* --- BARRE DE TEST IA --- */}
                <div style={styles.aiControls}>
                    <button 
                        style={styles.aiButton(aiRunning && currentAlgo === 1)} 
                        onClick={() => toggleAi(1)}
                    >
                        {aiRunning && currentAlgo === 1 ? '■ Stop' : '▶ Random'}
                    </button>
                    <button 
                        style={styles.aiButton(aiRunning && currentAlgo === 2)} 
                        onClick={() => toggleAi(2)}
                    >
                        {aiRunning && currentAlgo === 2 ? '■ Stop' : '▶ Coin Strat'}
                    </button>
                    <button 
                        style={styles.aiButton(aiRunning && currentAlgo === 3)} 
                        onClick={() => toggleAi(3)}
                    >
                        {aiRunning && currentAlgo === 3 ? '■ Stop' : '▶ Algo 3'}
                    </button>
                </div>

                <div style={styles.controlsRow}>
                    <button 
                        style={styles.button} 
                        onClick={initGame}
                        onMouseDown={(e) => e.target.style.transform = 'translateY(4px)'}
                        onMouseUp={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                        Recommencer
                    </button>
                    
                    <div style={styles.scoreBox}>
                        <div style={styles.scoreLabel}>SCORE</div>
                        <div style={styles.scoreValue}>{score}</div>
                    </div>
                </div>
            </div>

            <div style={styles.gameContainer}>
                <div style={styles.grid}>
                {board.map((row, r) =>
                    row.map((val, c) => (
                    <div key={`${r}-${c}`} style={getTileStyle(val)}>
                        {val !== 0 ? val : ''}
                    </div>
                    ))
                )}
                </div>

                {gameOver && (
                <div style={styles.overlay}>
                    <div style={styles.gameOverText}>Perdu !</div>
                    <button style={styles.button} onClick={initGame}>Réessayer</button>
                </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default Game2048;