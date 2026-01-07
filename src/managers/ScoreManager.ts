import { GAME_CONFIG } from '../config/constants';
import { HighScore } from '../types';

export class ScoreManager {
  private static instance: ScoreManager;
  private highScores: HighScore[] = [];

  private constructor() {
    this.loadHighScores();
  }

  static getInstance(): ScoreManager {
    if (!ScoreManager.instance) {
      ScoreManager.instance = new ScoreManager();
    }
    return ScoreManager.instance;
  }

  private loadHighScores(): void {
    try {
      const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORES);
      if (saved) {
        this.highScores = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to load high scores:', e);
      this.highScores = [];
    }
  }

  private saveHighScores(): void {
    try {
      localStorage.setItem(
        GAME_CONFIG.STORAGE_KEYS.HIGH_SCORES,
        JSON.stringify(this.highScores)
      );
    } catch (e) {
      console.warn('Failed to save high scores:', e);
    }
  }

  addScore(name: string, score: number): boolean {
    const newScore: HighScore = {
      name: name.substring(0, 10),
      score,
      date: new Date().toISOString().split('T')[0],
    };

    // Check if this score makes it to the leaderboard
    const isHighScore =
      this.highScores.length < GAME_CONFIG.MAX_HIGH_SCORES ||
      score > this.highScores[this.highScores.length - 1]?.score;

    if (isHighScore) {
      this.highScores.push(newScore);
      this.highScores.sort((a, b) => b.score - a.score);
      this.highScores = this.highScores.slice(0, GAME_CONFIG.MAX_HIGH_SCORES);
      this.saveHighScores();
      return true;
    }

    return false;
  }

  getHighScores(): HighScore[] {
    return [...this.highScores];
  }

  getHighestScore(): number {
    return this.highScores[0]?.score || 0;
  }

  isHighScore(score: number): boolean {
    return (
      this.highScores.length < GAME_CONFIG.MAX_HIGH_SCORES ||
      score > (this.highScores[this.highScores.length - 1]?.score || 0)
    );
  }

  clearScores(): void {
    this.highScores = [];
    this.saveHighScores();
  }
}
