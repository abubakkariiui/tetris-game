import { storageManager, STORAGE_KEYS } from './storage.js';

// High Score Management System

export class HighScoreManager {
    constructor(maxScores = 10) {
        this.maxScores = maxScores;
        this.scores = this.loadHighScores();
    }

    loadHighScores() {
        const defaultScores = [];
        return storageManager.getItem(STORAGE_KEYS.HIGH_SCORES, defaultScores);
    }

    saveHighScores() {
        return storageManager.setItem(STORAGE_KEYS.HIGH_SCORES, this.scores);
    }

    addScore(score, level = 1, lines = 0, playerName = 'Player') {
        if (typeof score !== 'number' || score < 0) {
            console.error('Invalid score provided');
            return false;
        }

        const newScore = {
            score: score,
            level: level,
            lines: lines,
            playerName: playerName,
            date: new Date().toISOString(),
            timestamp: Date.now()
        };

        this.scores.push(newScore);
        this.scores.sort((a, b) => b.score - a.score);
        
        // Keep only the top scores
        if (this.scores.length > this.maxScores) {
            this.scores = this.scores.slice(0, this.maxScores);
        }

        return this.saveHighScores();
    }

    getHighScores() {
        return [...this.scores];
    }

    getTopScore() {
        return this.scores.length > 0 ? this.scores[0] : null;
    }

    isHighScore(score) {
        if (typeof score !== 'number' || score < 0) {
            return false;
        }

        // If we have less than max scores, any positive score is a high score
        if (this.scores.length < this.maxScores) {
            return score > 0;
        }

        // Check if score is higher than the lowest high score
        const lowestHighScore = this.scores[this.scores.length - 1];
        return score > lowestHighScore.score;
    }

    getRank(score) {
        if (!this.isHighScore(score)) {
            return -1;
        }

        // Find what rank this score would have
        let rank = 1;
        for (const highScore of this.scores) {
            if (score > highScore.score) {
                return rank;
            }
            rank++;
        }

        return rank;
    }

    clearHighScores() {
        this.scores = [];
        return this.saveHighScores();
    }

    // Get statistics about high scores
    getStatistics() {
        if (this.scores.length === 0) {
            return {
                totalScores: 0,
                averageScore: 0,
                topScore: 0,
                averageLevel: 0,
                averageLines: 0
            };
        }

        const totalScore = this.scores.reduce((sum, score) => sum + score.score, 0);
        const totalLevel = this.scores.reduce((sum, score) => sum + score.level, 0);
        const totalLines = this.scores.reduce((sum, score) => sum + score.lines, 0);

        return {
            totalScores: this.scores.length,
            averageScore: Math.round(totalScore / this.scores.length),
            topScore: this.scores[0].score,
            averageLevel: Math.round(totalLevel / this.scores.length),
            averageLines: Math.round(totalLines / this.scores.length),
            oldestScore: new Date(this.scores[this.scores.length - 1]?.date),
            newestScore: new Date(this.scores[0]?.date)
        };
    }

    // Export scores for backup/sharing
    exportScores() {
        return JSON.stringify({
            scores: this.scores,
            exportDate: new Date().toISOString(),
            version: '1.0'
        }, null, 2);
    }

    // Import scores from backup
    importScores(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (!data.scores || !Array.isArray(data.scores)) {
                throw new Error('Invalid data format');
            }

            // Validate each score entry
            const validScores = data.scores.filter(score => 
                typeof score.score === 'number' && 
                score.score >= 0 &&
                typeof score.level === 'number' &&
                typeof score.lines === 'number'
            );

            // Merge with existing scores and sort
            this.scores = [...this.scores, ...validScores];
            this.scores.sort((a, b) => b.score - a.score);
            
            // Keep only top scores
            if (this.scores.length > this.maxScores) {
                this.scores = this.scores.slice(0, this.maxScores);
            }

            return this.saveHighScores();
        } catch (error) {
            console.error('Error importing scores:', error);
            return false;
        }
    }

    // Get formatted score display
    getFormattedScores() {
        return this.scores.map((score, index) => ({
            rank: index + 1,
            score: score.score.toLocaleString(),
            level: score.level,
            lines: score.lines,
            playerName: score.playerName,
            date: new Date(score.date).toLocaleDateString(),
            isRecent: Date.now() - score.timestamp < 24 * 60 * 60 * 1000 // Within 24 hours
        }));
    }
}

// Singleton instance
export const highScoreManager = new HighScoreManager();

// Convenience functions
export const addHighScore = (score, level, lines, playerName) => 
    highScoreManager.addScore(score, level, lines, playerName);

export const getHighScores = () => highScoreManager.getHighScores();

export const isHighScore = (score) => highScoreManager.isHighScore(score);

export const getTopScore = () => highScoreManager.getTopScore();

export const clearHighScores = () => highScoreManager.clearHighScores();

export const getFormattedHighScores = () => highScoreManager.getFormattedScores();