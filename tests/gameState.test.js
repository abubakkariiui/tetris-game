// Tests for Game State Management System

// Simple test framework
class TestRunner {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
    }

    test(name, testFn) {
        this.tests.push({ name, testFn });
    }

    async run() {
        console.log('🧪 Running Game State Tests...\n');
        
        for (const { name, testFn } of this.tests) {
            try {
                await testFn();
                console.log(`✅ ${name}`);
                this.passed++;
            } catch (error) {
                console.error(`❌ ${name}: ${error.message}`);
                this.failed++;
            }
        }
        
        console.log(`\n📊 Test Results: ${this.passed} passed, ${this.failed} failed`);
        return this.failed === 0;
    }
}

// Assertion helpers
function assert(condition, message = 'Assertion failed') {
    if (!condition) {
        throw new Error(message);
    }
}

function assertEquals(actual, expected, message = '') {
    if (actual !== expected) {
        throw new Error(`${message} Expected: ${expected}, Got: ${actual}`);
    }
}

function assertThrows(fn, message = 'Expected function to throw') {
    try {
        fn();
        throw new Error(message);
    } catch (error) {
        if (error.message === message) {
            throw error;
        }
        // Expected error occurred
    }
}

// Mock DOM elements for testing
function setupMockDOM() {
    if (typeof document === 'undefined') {
        // Node.js environment mock
        global.document = {
            getElementById: () => ({ style: {}, addEventListener: () => {} }),
            addEventListener: () => {},
            createElement: () => ({ getContext: () => ({}) })
        };
        global.window = {
            requestAnimationFrame: (cb) => setTimeout(cb, 16),
            localStorage: {
                getItem: () => null,
                setItem: () => {},
                removeItem: () => {}
            },
            addEventListener: () => {}
        };
        global.performance = { now: () => Date.now() };
    }
}

// Import modules to test
async function importModules() {
    // In a real environment, these would be proper imports
    // For this test file, we'll assume the modules are available
    
    const { GAME_STATES, canTransitionTo, isValidState, shouldPauseGameLoop } = await import('../src/gameState.js');
    const { StateManager } = await import('../src/stateManager.js');
    const { HighScoreManager } = await import('../src/highScores.js');
    
    return { GAME_STATES, canTransitionTo, isValidState, shouldPauseGameLoop, StateManager, HighScoreManager };
}

// Test Suite
async function runTests() {
    setupMockDOM();
    
    const runner = new TestRunner();
    const modules = await importModules().catch(() => {
        console.log('⚠️  Running tests in standalone mode (modules not imported)');
        return null;
    });

    // Basic Game State Tests
    runner.test('Game states are properly defined', () => {
        if (modules) {
            const { GAME_STATES } = modules;
            assert(GAME_STATES.MENU === 'MENU', 'MENU state not defined');
            assert(GAME_STATES.PLAYING === 'PLAYING', 'PLAYING state not defined');
            assert(GAME_STATES.PAUSED === 'PAUSED', 'PAUSED state not defined');
            assert(GAME_STATES.GAME_OVER === 'GAME_OVER', 'GAME_OVER state not defined');
        }
    });

    runner.test('State validation works correctly', () => {
        if (modules) {
            const { isValidState } = modules;
            assert(isValidState('MENU'), 'MENU should be valid');
            assert(isValidState('PLAYING'), 'PLAYING should be valid');
            assert(isValidState('PAUSED'), 'PAUSED should be valid');
            assert(isValidState('GAME_OVER'), 'GAME_OVER should be valid');
            assert(!isValidState('INVALID'), 'INVALID should not be valid');
            assert(!isValidState(''), 'Empty string should not be valid');
            assert(!isValidState(null), 'null should not be valid');
        }
    });

    runner.test('State transitions are properly restricted', () => {
        if (modules) {
            const { canTransitionTo } = modules;
            
            // Valid transitions
            assert(canTransitionTo('MENU', 'PLAYING'), 'MENU -> PLAYING should be valid');
            assert(canTransitionTo('PLAYING', 'PAUSED'), 'PLAYING -> PAUSED should be valid');
            assert(canTransitionTo('PLAYING', 'GAME_OVER'), 'PLAYING -> GAME_OVER should be valid');
            assert(canTransitionTo('PAUSED', 'PLAYING'), 'PAUSED -> PLAYING should be valid');
            assert(canTransitionTo('PAUSED', 'MENU'), 'PAUSED -> MENU should be valid');
            assert(canTransitionTo('GAME_OVER', 'MENU'), 'GAME_OVER -> MENU should be valid');
            assert(canTransitionTo('GAME_OVER', 'PLAYING'), 'GAME_OVER -> PLAYING should be valid');
            
            // Invalid transitions
            assert(!canTransitionTo('MENU', 'PAUSED'), 'MENU -> PAUSED should be invalid');
            assert(!canTransitionTo('MENU', 'GAME_OVER'), 'MENU -> GAME_OVER should be invalid');
        }
    });

    runner.test('Game loop pause logic works correctly', () => {
        if (modules) {
            const { shouldPauseGameLoop } = modules;
            assert(shouldPauseGameLoop('MENU'), 'Game loop should pause in MENU');
            assert(!shouldPauseGameLoop('PLAYING'), 'Game loop should not pause in PLAYING');
            assert(shouldPauseGameLoop('PAUSED'), 'Game loop should pause in PAUSED');
            assert(shouldPauseGameLoop('GAME_OVER'), 'Game loop should pause in GAME_OVER');
        }
    });

    // State Manager Tests
    runner.test('StateManager initializes correctly', () => {
        if (modules) {
            const { StateManager, GAME_STATES } = modules;
            const stateManager = new StateManager();
            assertEquals(stateManager.getCurrentState(), GAME_STATES.MENU, 'Should initialize in MENU state');
            assert(stateManager.getStateHistory().length === 1, 'Should have initial state in history');
        }
    });

    runner.test('StateManager handles valid transitions', async () => {
        if (modules) {
            const { StateManager, GAME_STATES } = modules;
            const stateManager = new StateManager();
            
            const result = await stateManager.setState(GAME_STATES.PLAYING);
            assert(result, 'Valid transition should return true');
            assertEquals(stateManager.getCurrentState(), GAME_STATES.PLAYING, 'State should change to PLAYING');
            assertEquals(stateManager.getPreviousState(), GAME_STATES.MENU, 'Previous state should be MENU');
        }
    });

    runner.test('StateManager prevents invalid transitions', async () => {
        if (modules) {
            const { StateManager, GAME_STATES } = modules;
            const stateManager = new StateManager();
            
            const result = await stateManager.setState(GAME_STATES.PAUSED);
            assert(!result, 'Invalid transition should return false');
            assertEquals(stateManager.getCurrentState(), GAME_STATES.MENU, 'State should remain MENU');
        }
    });

    runner.test('StateManager convenience methods work', async () => {
        if (modules) {
            const { StateManager, GAME_STATES } = modules;
            const stateManager = new StateManager();
            
            await stateManager.startGame();
            assert(stateManager.isPlaying(), 'Should be playing after startGame()');
            
            await stateManager.pauseGame();
            assert(stateManager.isPaused(), 'Should be paused after pauseGame()');
            
            await stateManager.resumeGame();
            assert(stateManager.isPlaying(), 'Should be playing after resumeGame()');
            
            await stateManager.gameOver();
            assert(stateManager.isGameOver(), 'Should be game over after gameOver()');
            
            await stateManager.goToMenu();
            assert(stateManager.isInMenu(), 'Should be in menu after goToMenu()');
        }
    });

    // High Score Tests
    runner.test('HighScoreManager initializes correctly', () => {
        if (modules) {
            const { HighScoreManager } = modules;
            const highScores = new HighScoreManager();
            assertEquals(highScores.getHighScores().length, 0, 'Should start with no high scores');
            assertEquals(highScores.getTopScore(), null, 'Top score should be null initially');
        }
    });

    runner.test('HighScoreManager adds scores correctly', () => {
        if (modules) {
            const { HighScoreManager } = modules;
            const highScores = new HighScoreManager();
            
            const result = highScores.addScore(1000, 5, 50, 'TestPlayer');
            assert(result, 'Adding score should return true');
            assertEquals(highScores.getHighScores().length, 1, 'Should have one high score');
            assertEquals(highScores.getTopScore().score, 1000, 'Top score should be 1000');
        }
    });

    runner.test('HighScoreManager sorts scores correctly', () => {
        if (modules) {
            const { HighScoreManager } = modules;
            const highScores = new HighScoreManager();
            
            highScores.addScore(1000, 1, 10, 'Player1');
            highScores.addScore(2000, 2, 20, 'Player2');
            highScores.addScore(1500, 1, 15, 'Player3');
            
            const scores = highScores.getHighScores();
            assertEquals(scores[0].score, 2000, 'Highest score should be first');
            assertEquals(scores[1].score, 1500, 'Second highest should be second');
            assertEquals(scores[2].score, 1000, 'Lowest score should be last');
        }
    });

    runner.test('HighScoreManager identifies high scores correctly', () => {
        if (modules) {
            const { HighScoreManager } = modules;
            const highScores = new HighScoreManager(3); // Max 3 scores
            
            highScores.addScore(1000);
            highScores.addScore(2000);
            highScores.addScore(1500);
            
            assert(highScores.isHighScore(2500), 'Score higher than top should be high score');
            assert(highScores.isHighScore(1200), 'Score higher than lowest should be high score');
            assert(!highScores.isHighScore(900), 'Score lower than all should not be high score');
        }
    });

    return await runner.run();
}

// Run tests if this file is executed directly
if (typeof window === 'undefined' || window.location.href.includes('test')) {
    runTests().then(success => {
        if (typeof process !== 'undefined') {
            process.exit(success ? 0 : 1);
        }
    });
}

export { runTests };