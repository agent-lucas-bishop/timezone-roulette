import { useState, useCallback, useEffect } from 'react';
import { inject } from '@vercel/analytics';
import { cities } from './cities';
import type { City } from './cities';
import SplitFlap from './SplitFlap';
import './App.css';

inject();

function getRandomCity(exclude?: City): City {
  let city: City;
  do {
    city = cities[Math.floor(Math.random() * cities.length)];
  } while (exclude && city.name === exclude.name && city.timezone === exclude.timezone);
  return city;
}

function getActualTime(timezone: string): { hour: number; minute: number; period: 'AM' | 'PM'; formatted: string } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const parts = formatter.formatToParts(now);
  const hour = parseInt(parts.find(p => p.type === 'hour')!.value);
  const minute = parseInt(parts.find(p => p.type === 'minute')!.value);
  const period = parts.find(p => p.type === 'dayPeriod')!.value.toUpperCase() as 'AM' | 'PM';
  const formatted = `${hour}:${minute.toString().padStart(2, '0')} ${period}`;
  return { hour, minute, period, formatted };
}

function calculateHourDiff(guessHour: number, guessPeriod: string, actualHour: number, actualPeriod: string): number {
  // Convert to 24h
  let g = guessHour % 12 + (guessPeriod === 'PM' ? 12 : 0);
  let a = actualHour % 12 + (actualPeriod === 'PM' ? 12 : 0);
  let diff = Math.abs(g - a);
  if (diff > 12) diff = 24 - diff;
  return diff;
}

interface Stats {
  rounds: number;
  exact: number;
  totalOff: number;
  streak: number;
  bestStreak: number;
}

export default function App() {
  const [city, setCity] = useState<City>(getRandomCity);
  const [guessHour, setGuessHour] = useState(12);
  const [guessPeriod, setGuessPeriod] = useState<'AM' | 'PM'>('PM');
  const [revealed, setRevealed] = useState(false);
  const [actualTime, setActualTime] = useState<ReturnType<typeof getActualTime> | null>(null);
  const [hourDiff, setHourDiff] = useState(0);
  const [stats, setStats] = useState<Stats>({ rounds: 0, exact: 0, totalOff: 0, streak: 0, bestStreak: 0 });
  const [animating, setAnimating] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const handleGuess = useCallback(() => {
    if (revealed || animating) return;
    setAnimating(true);
    const actual = getActualTime(city.timezone);
    const diff = calculateHourDiff(guessHour, guessPeriod, actual.hour, actual.period);
    
    // Delay reveal for animation
    setTimeout(() => {
      setActualTime(actual);
      setHourDiff(diff);
      setRevealed(true);
      setAnimating(false);
      setStats(prev => {
        const isExact = diff === 0;
        const newStreak = isExact ? prev.streak + 1 : 0;
        return {
          rounds: prev.rounds + 1,
          exact: prev.exact + (isExact ? 1 : 0),
          totalOff: prev.totalOff + diff,
          streak: newStreak,
          bestStreak: Math.max(prev.bestStreak, newStreak),
        };
      });
    }, 1200);
  }, [city, guessHour, guessPeriod, revealed, animating]);

  const handleNext = useCallback(() => {
    setCity(getRandomCity(city));
    setRevealed(false);
    setActualTime(null);
    setGuessHour(12);
    setGuessPeriod('PM');
  }, [city]);

  const handleShare = useCallback(() => {
    const text = `✈️ Time Zone Roulette\n${stats.exact}/${stats.rounds} exact guesses\nAvg off by ${stats.rounds ? (stats.totalOff / stats.rounds).toFixed(1) : 0}h\nBest streak: ${stats.bestStreak} 🔥\n\ntimezone-roulette.vercel.app`;
    navigator.clipboard.writeText(text).then(() => {
      setShowShare(true);
      setTimeout(() => setShowShare(false), 2000);
    });
  }, [stats]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (revealed) handleNext();
        else handleGuess();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [revealed, handleGuess, handleNext]);

  const resultMessage = hourDiff === 0 ? '✨ EXACT!' : hourDiff === 1 ? '🔥 Off by 1 hour' : `Off by ${hourDiff} hours`;
  const resultClass = hourDiff === 0 ? 'exact' : hourDiff <= 1 ? 'close' : hourDiff <= 3 ? 'okay' : 'far';

  return (
    <div className="app">
      <div className="globe-bg" />
      <header>
        <h1>✈️ TIME ZONE ROULETTE</h1>
        <p className="subtitle">GUESS THE LOCAL TIME</p>
      </header>

      <main>
        <div className="city-card">
          <span className="flag">{city.flag}</span>
          <h2 className="city-name">{city.name}</h2>
          <p className="country">{city.country}</p>
        </div>

        {!revealed && !animating && (
          <div className="guess-section">
            <div className="guess-input">
              <button className="hour-btn" onClick={() => setGuessHour(h => h <= 1 ? 12 : h - 1)}>▲</button>
              <span className="hour-display">{guessHour}</span>
              <button className="hour-btn" onClick={() => setGuessHour(h => h >= 12 ? 1 : h + 1)}>▼</button>
              <span className="colon">:</span>
              <span className="minute-display">00</span>
              <button className="period-btn" onClick={() => setGuessPeriod(p => p === 'AM' ? 'PM' : 'AM')}>
                {guessPeriod}
              </button>
            </div>
            <button className="submit-btn" onClick={handleGuess}>
              REVEAL TIME ⏱
            </button>
          </div>
        )}

        {animating && (
          <div className="reveal-section">
            <SplitFlap text="??:?? ??" />
          </div>
        )}

        {revealed && actualTime && (
          <div className="reveal-section">
            <SplitFlap text={actualTime.formatted} />
            <div className={`result ${resultClass}`}>
              {resultMessage}
            </div>
            <p className="your-guess">Your guess: {guessHour}:00 {guessPeriod}</p>
            <button className="submit-btn next-btn" onClick={handleNext}>
              NEXT CITY →
            </button>
          </div>
        )}
      </main>

      <footer>
        <div className="stats">
          <div className="stat">
            <span className="stat-value">{stats.rounds}</span>
            <span className="stat-label">ROUNDS</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.exact}</span>
            <span className="stat-label">EXACT</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.rounds ? (stats.totalOff / stats.rounds).toFixed(1) : '—'}</span>
            <span className="stat-label">AVG OFF</span>
          </div>
          <div className="stat">
            <span className="stat-value">{stats.bestStreak}🔥</span>
            <span className="stat-label">STREAK</span>
          </div>
        </div>
        {stats.rounds >= 3 && (
          <button className="share-btn" onClick={handleShare}>
            {showShare ? '✓ Copied!' : '📋 Share Results'}
          </button>
        )}
      </footer>
    </div>
  );
}
