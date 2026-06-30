import React, { useRef, useState, MouseEvent } from 'react';

interface Card3DProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function Card3D({ children, className = '', id }: Card3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    
    const rect = cardRef.current.getBoundingClientRect();
    
    // Relative mouse position within card (from -0.5 to 0.5)
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    
    setCoords({ x, y });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setCoords({ x: 0, y: 0 });
  };

  // Compute 3D rotation (tilt factor of up to 10 degrees)
  const tiltY = isHovered ? coords.x * 12 : 0;
  const tiltX = isHovered ? -coords.y * 12 : 0;

  // Compute shiny glare background position
  const glareX = isHovered ? (coords.x + 0.5) * 100 : 50;
  const glareY = isHovered ? (coords.y + 0.5) * 100 : 50;

  return (
    <div
      ref={cardRef}
      id={id}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden transition-all duration-300 ease-out will-change-transform ${className}`}
      style={{
        transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(${isHovered ? 1.02 : 1}, ${isHovered ? 1.02 : 1}, 1)`,
        boxShadow: isHovered 
          ? '0 20px 40px rgba(6, 182, 212, 0.15), 0 0 15px rgba(168, 85, 247, 0.1)' 
          : '0 4px 20px rgba(0, 0, 0, 0.2)',
      }}
    >
      {/* Glare effect overlay */}
      <div 
        className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-300 ease-out opacity-0"
        style={{
          opacity: isHovered ? 0.15 : 0,
          background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 60%)`,
        }}
      />
      
      {/* Border glow effect overlay */}
      <div 
        className="absolute inset-0 pointer-events-none z-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          border: '1.5px solid rgba(6, 182, 212, 0.4)',
        }}
      />

      <div className="relative z-1">
        {children}
      </div>
    </div>
  );
}
