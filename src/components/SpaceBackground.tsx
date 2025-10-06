import { useEffect, useRef } from 'react';

export default function SpaceBackground() {
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const stars = Array.from({ length: 200 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 1,
      delay: Math.random() * 3,
      duration: Math.random() * 2 + 2,
    }));

    stars.forEach((star) => {
      const starEl = document.createElement('div');
      starEl.className = 'star';
      starEl.style.left = `${star.x}%`;
      starEl.style.top = `${star.y}%`;
      starEl.style.width = `${star.size}px`;
      starEl.style.height = `${star.size}px`;
      starEl.style.animationDelay = `${star.delay}s`;
      starEl.style.animationDuration = `${star.duration}s`;
      canvasRef.current?.appendChild(starEl);
    });

    const shootingStars = Array.from({ length: 3 }, (_, i) => ({
      delay: i * 5,
    }));

    shootingStars.forEach((star) => {
      const starEl = document.createElement('div');
      starEl.className = 'shooting-star';
      starEl.style.top = `${Math.random() * 30}%`;
      starEl.style.right = '0';
      starEl.style.animationDelay = `${star.delay}s`;
      canvasRef.current?.appendChild(starEl);
    });
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900" />
      <div ref={canvasRef} className="absolute inset-0" />

      <div
        className="planet absolute top-20 right-20 w-32 h-32 bg-gradient-to-br from-orange-400 to-red-600 opacity-20 blur-sm"
        style={{ animationDelay: '0s' }}
      />

      <div
        className="planet absolute bottom-32 left-16 w-48 h-48 bg-gradient-to-br from-blue-400 to-cyan-600 opacity-15 blur-sm"
        style={{ animationDelay: '1s' }}
      />

      <div
        className="planet absolute top-1/3 left-1/4 w-24 h-24 bg-gradient-to-br from-purple-400 to-pink-600 opacity-10 blur-sm"
        style={{ animationDelay: '2s' }}
      />

      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />
    </div>
  );
}
