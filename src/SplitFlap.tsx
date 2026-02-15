import { useState, useEffect } from 'react';
import './SplitFlap.css';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:  ';

interface Props {
  text: string;
}

export default function SplitFlap({ text }: Props) {
  const [display, setDisplay] = useState(text.split('').map(() => ' '));
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    setSettled(false);
    const target = text.toUpperCase().split('');
    const intervals: ReturnType<typeof setInterval>[] = [];

    target.forEach((char, i) => {
      let ticks = 0;
      const maxTicks = 4 + Math.floor(Math.random() * 8);
      const interval = setInterval(() => {
        ticks++;
        if (ticks >= maxTicks) {
          setDisplay(prev => {
            const next = [...prev];
            next[i] = char;
            return next;
          });
          clearInterval(interval);
          if (i === target.length - 1) {
            setTimeout(() => setSettled(true), 100);
          }
        } else {
          setDisplay(prev => {
            const next = [...prev];
            next[i] = CHARS[Math.floor(Math.random() * CHARS.length)];
            return next;
          });
        }
      }, 80 + i * 20);
      intervals.push(interval);
    });

    return () => intervals.forEach(clearInterval);
  }, [text]);

  return (
    <div className={`split-flap ${settled ? 'settled' : ''}`}>
      {display.map((char, i) => (
        <div key={i} className={`flap ${char !== ' ' ? 'active' : ''}`}>
          <div className="flap-top">
            <span>{char}</span>
          </div>
          <div className="flap-bottom">
            <span>{char}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
