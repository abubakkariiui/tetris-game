// Game State Constants and Utilities

export const GAME_STATES = {
    MENU: 'MENU',
    PLAYING: 'PLAYING', 
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER'
};

// Valid state transitions
export const STATE_TRANSITIONS = {
    [GAME_STATES.MENU]: [GAME_STATES.PLAYING],
    [GAME_STATES.PLAYING]: [GAME_STATES.PAUSED, GAME_STATES.GAME_OVER],
    [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.MENU, GAME_STATES.GAME_OVER],
    [GAME_STATES.GAME_OVER]: [GAME_STATES.MENU, GAME_STATES.PLAYING]
};

// State configuration metadata
export const STATE_CONFIG = {
    [GAME_STATES.MENU]: {
        pauseGameLoop: true,
        showUI: ['start-screen'],
        hideUI: ['game-ui', 'pause-menu', 'game-over-screen'],
        allowedInputs: ['start', 'navigate']
    },
    [GAME_STATES.PLAYING]: {
        pauseGameLoop: false,
        showUI: ['game-ui'],
        hideUI: ['start-screen', 'pause-menu', 'game-over-screen'],
        allowedInputs: ['move', 'rotate', 'pause', 'drop']
    },
    [GAME_STATES.PAUSED]: {
        pauseGameLoop: true,
        showUI: ['pause-menu', 'game-ui'],
        hideUI: ['start-screen', 'game-over-screen'],
        allowedInputs: ['resume', 'menu', 'navigate']
    },
    [GAME_STATES.GAME_OVER]: {
        pauseGameLoop: true,
        showUI: ['game-over-screen'],
        hideUI: ['game-ui', 'pause-menu', 'start-screen'],
        allowedInputs: ['restart', 'menu', 'navigate']
    }
};

// Utility functions
export function isValidState(state) {
    return Object.values(GAME_STATES).includes(state);
}

export function canTransitionTo(fromState, toState) {
    if (!isValidState(fromState) || !isValidState(toState)) {
        return false;
    }
    return STATE_TRANSITIONS[fromState]?.includes(toState) || false;
}

export function getStateConfig(state) {
    return STATE_CONFIG[state] || null;
}

export function shouldPauseGameLoop(state) {
    return getStateConfig(state)?.pauseGameLoop || false;
}

export function getAllowedInputs(state) {
    return getStateConfig(state)?.allowedInputs || [];
}

export function getUIVisibility(state) {
    const config = getStateConfig(state);
    return {
        show: config?.showUI || [],
        hide: config?.hideUI || []
    };
}