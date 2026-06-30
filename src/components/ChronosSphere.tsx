import { useEffect, useRef, useState, MouseEvent } from 'react';
import { Task } from '../types';
import { Shield, Sparkles, AlertTriangle, Eye } from 'lucide-react';

interface ChronosSphereProps {
  tasks: Task[];
  onSelectTask?: (taskId: string) => void;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  originalX: number;
  originalY: number;
  originalZ: number;
  color: string;
  size: number;
  task?: Task;
  angle: number;
  speed: number;
  radius: number;
  orbitPlane: 'x' | 'y' | 'z';
}

export function ChronosSphere({ tasks, onSelectTask }: ChronosSphereProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Projection variables
  const focalLength = 300;
  
  // Rotation states
  const rotationX = useRef(0.005);
  const rotationY = useRef(0.008);
  const dragStart = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  
  const [hoveredTask, setHoveredTask] = useState<Task | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [viewMode, setViewMode] = useState<'sphere' | 'galaxy'>('galaxy'); // 3D layouts
  
  const particles = useRef<Point3D[]>([]);
  const animationFrameId = useRef<number | null>(null);

  // Initialize particles from tasks
  useEffect(() => {
    const activeTasks = tasks.filter(t => !t.completed);
    const count = Math.max(activeTasks.length, 6); // At least 6 decorative elements if no tasks
    const list: Point3D[] = [];

    for (let i = 0; i < count; i++) {
      const task = activeTasks[i % activeTasks.length];
      const isMock = i >= activeTasks.length;

      // Assign custom color based on priority
      let color = 'rgba(6, 182, 212, 0.85)'; // cyan for low/medium
      let size = 4;
      
      if (task) {
        if (task.procrastinationRisk === 'high' || task.priority === 'urgent-important') {
          color = 'rgba(239, 68, 68, 0.95)'; // bright red
          size = 7;
        } else if (task.procrastinationRisk === 'medium') {
          color = 'rgba(168, 85, 247, 0.9)'; // purple
          size = 5.5;
        } else if (task.priority === 'delegatable') {
          color = 'rgba(234, 179, 8, 0.85)'; // amber
          size = 4;
        }
      } else {
        // Decorative points
        const colors = [
          'rgba(6, 182, 212, 0.3)',
          'rgba(168, 85, 247, 0.3)',
          'rgba(236, 72, 153, 0.3)'
        ];
        color = colors[i % colors.length];
        size = 2;
      }

      // Generate initial 3D positions
      if (viewMode === 'sphere') {
        // Spherical coordinates
        const phi = Math.acos(-1 + (2 * i) / count);
        const theta = Math.sqrt(count * Math.PI) * phi;
        const radius = 100 + (i % 3) * 10;
        
        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.sin(phi) * Math.sin(theta);
        const z = radius * Math.cos(phi);

        list.push({
          x, y, z,
          originalX: x, originalY: y, originalZ: z,
          color,
          size,
          task,
          angle: theta,
          speed: 0.01 + (i % 5) * 0.005,
          radius,
          orbitPlane: 'y'
        });
      } else {
        // Galaxy multi-ring layout
        const ring = i % 3; // 3 concentric rings
        const radius = 60 + ring * 45 + (i % 2) * 15;
        const angle = (i * (2 * Math.PI)) / (count / 3 + 1);
        
        // Tilt the orbits for beautiful 3D layered ring effects
        let x = radius * Math.cos(angle);
        let y = (radius * Math.sin(angle)) * 0.35; // squashed y to represent tilted ring
        let z = radius * Math.sin(angle) * 0.85;

        // Add variance to simulate depth
        if (ring === 0) {
          // Central Ring
          y += Math.sin(angle * 2) * 10;
        } else if (ring === 1) {
          // Tilted orbit X
          const tempX = x;
          x = tempX * 0.8 - y * 0.6;
          y = tempX * 0.6 + y * 0.8;
        } else {
          // Tilted orbit Z
          const tempZ = z;
          z = tempZ * 0.7 - y * 0.71;
          y = tempZ * 0.71 + y * 0.7;
        }

        list.push({
          x, y, z,
          originalX: x, originalY: y, originalZ: z,
          color,
          size,
          task,
          angle,
          speed: (0.015 - ring * 0.003) * (task?.priority === 'urgent-important' ? 2 : 1),
          radius,
          orbitPlane: ring === 0 ? 'y' : ring === 1 ? 'x' : 'z'
        });
      }
    }
    particles.current = list;
  }, [tasks, viewMode]);

  // Handle high-dpi canvas resize & animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const updateSize = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      width = rect?.width || 300;
      height = rect?.height || 300;
      
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    };

    updateSize();

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    // Interactive mouse coordinates relative to canvas center
    let mouseX = 0;
    let mouseY = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      const centerX = width / 2;
      const centerY = height / 2;

      // 1. Draw Background Grid and Ambient Aura
      const grad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, Math.min(width, height) / 2);
      grad.addColorStop(0, 'rgba(6, 182, 212, 0.05)');
      grad.addColorStop(0.5, 'rgba(147, 51, 234, 0.02)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Draw futuristic orbital lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      
      // Horizontal central locator rings
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, 120, 40, Math.PI / 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(centerX, centerY, 180, 60, -Math.PI / 8, 0, Math.PI * 2);
      ctx.stroke();

      // Dynamic Auto-Rotation drift
      if (!isDragging.current) {
        // Slow natural momentum
        rotationX.current += (0.003 - rotationX.current) * 0.1;
        rotationY.current += (0.004 - rotationY.current) * 0.1;
      }

      const sinX = Math.sin(rotationX.current);
      const cosX = Math.cos(rotationX.current);
      const sinY = Math.sin(rotationY.current);
      const cosY = Math.cos(rotationY.current);

      // 2. Rotate & Project all particles
      particles.current.forEach(p => {
        // Update orbital positions over time if not dragging
        if (!isDragging.current) {
          p.angle += p.speed;
          
          if (viewMode === 'galaxy') {
            // Recalculate basic coordinates in orbit plane
            const cosAngle = Math.cos(p.angle);
            const sinAngle = Math.sin(p.angle);
            
            if (p.orbitPlane === 'y') {
              p.originalX = p.radius * cosAngle;
              p.originalY = (p.radius * sinAngle) * 0.35 + Math.sin(p.angle * 2) * 8;
              p.originalZ = p.radius * sinAngle * 0.85;
            } else if (p.orbitPlane === 'x') {
              const rx = p.radius * cosAngle;
              const ry = (p.radius * sinAngle) * 0.35;
              p.originalX = rx * 0.8 - ry * 0.6;
              p.originalY = rx * 0.6 + ry * 0.8;
              p.originalZ = p.radius * sinAngle * 0.9;
            } else {
              const rz = p.radius * sinAngle * 0.85;
              const ry = (p.radius * sinAngle) * 0.35;
              p.originalX = p.radius * cosAngle;
              p.originalY = rz * 0.71 + ry * 0.7;
              p.originalZ = rz * 0.7 - ry * 0.71;
            }
          } else {
            // Spherical rotation updates
            p.originalX = p.radius * Math.sin(p.angle) * Math.cos(p.angle * 0.5);
            p.originalY = p.radius * Math.sin(p.angle) * Math.sin(p.angle * 0.5);
            p.originalZ = p.radius * Math.cos(p.angle);
          }
        }

        // Apply 3D Matrix Rotation (Y axis then X axis)
        // Rotate Y
        let x1 = p.originalX * cosY - p.originalZ * sinY;
        let z1 = p.originalX * sinY + p.originalZ * cosY;

        // Rotate X
        let y2 = p.originalY * cosX - z1 * sinX;
        let z2 = p.originalY * sinX + z1 * cosX;

        p.x = x1;
        p.y = y2;
        p.z = z2;
      });

      // 3. Depth Sorting (so particles in front render last and overlay correctly)
      const sortedParticles = [...particles.current].sort((a, b) => b.z - a.z);

      // 4. Render Chronos Core Quantum Sphere (Z-index middle)
      const coreZ = 0;
      const coreScale = focalLength / (focalLength + coreZ);
      const coreRadius = 18 * coreScale;
      
      // draw core aura glow
      const coreGlow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, coreRadius * 3);
      coreGlow.addColorStop(0, 'rgba(6, 182, 212, 0.4)');
      coreGlow.addColorStop(0.3, 'rgba(168, 85, 247, 0.15)');
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius * 3, 0, Math.PI * 2);
      ctx.fill();

      // draw solid core nucleus
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Outer holographic rings on core
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dashed tracker around core
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius * 1.5, Date.now() / 300, Date.now() / 300 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]); // Reset line dash

      // 5. Draw particles and depth-dependent orbital trails
      sortedParticles.forEach(p => {
        // Perspective mapping
        const scale = focalLength / (focalLength + p.z);
        const screenX = centerX + p.x * scale;
        const screenY = centerY + p.y * scale;
        const currentSize = Math.max(0.5, p.size * scale);

        // Alpha values fade as particles go deeper in Z
        const alpha = Math.min(1, Math.max(0.15, (focalLength - p.z) / (focalLength * 1.5)));
        
        // Draw orbital trail segment behind
        if (p.task && alpha > 0.4) {
          ctx.strokeStyle = p.color.replace(/[\d.]+\)$/, `${alpha * 0.12})`);
          ctx.lineWidth = 0.5 * scale;
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, p.radius * scale, p.radius * 0.3 * scale, p.orbitPlane === 'x' ? Math.PI / 6 : p.orbitPlane === 'z' ? -Math.PI / 6 : 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Highlight selected node on hover
        const isHoveredNode = hoveredTask && p.task && hoveredTask.id === p.task.id;

        if (isHoveredNode) {
          // Draw target indicator crosshairs
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.8)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(screenX, screenY, currentSize + 10, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(screenX - currentSize - 15, screenY);
          ctx.lineTo(screenX + currentSize + 15, screenY);
          ctx.moveTo(screenX, screenY - currentSize - 15);
          ctx.lineTo(screenX, screenY + currentSize + 15);
          ctx.stroke();

          // Outer pulsing ring
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(screenX, screenY, currentSize + 15 + Math.sin(Date.now() / 100) * 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Render solid particle node
        ctx.fillStyle = p.color.replace(/[\d.]+\)$/, `${alpha})`);
        ctx.beginPath();
        ctx.arc(screenX, screenY, currentSize, 0, Math.PI * 2);
        ctx.fill();

        // Node glow aura
        if (p.task && (p.task.procrastinationRisk === 'high' || isHoveredNode)) {
          const nodeGlow = ctx.createRadialGradient(screenX, screenY, 0, screenX, screenY, currentSize * 3);
          nodeGlow.addColorStop(0, p.color.replace(/[\d.]+\)$/, `${alpha * 0.5})`));
          nodeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = nodeGlow;
          ctx.beginPath();
          ctx.arc(screenX, screenY, currentSize * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw small micro-label for high priority nodes
        if (p.task && p.task.procrastinationRisk === 'high' && alpha > 0.65) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.font = '7px monospace';
          ctx.fillText('CRITICAL', screenX + currentSize + 4, screenY + 2);
        }
      });

      animationFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      resizeObserver.disconnect();
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [tasks, viewMode, hoveredTask]);

  // Handle Dragging
  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // 1. Handle dragging to rotate sphere
    if (isDragging.current) {
      const deltaX = e.clientX - dragStart.current.x;
      const deltaY = e.clientY - dragStart.current.y;

      // Adjust rotation speed based on drag offset
      rotationY.current += deltaX * 0.007;
      rotationX.current -= deltaY * 0.007;

      dragStart.current = { x: e.clientX, y: e.clientY };
      return;
    }

    // 2. Handle hover detection on particles
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    let closestNode: Point3D | null = null;
    let minDistance = 14; // Hover sensitivity radius (pixels)

    particles.current.forEach(p => {
      if (!p.task) return; // ignore background nodes

      const scale = focalLength / (focalLength + p.z);
      const screenX = centerX + p.x * scale;
      const screenY = centerY + p.y * scale;

      const dist = Math.hypot(mouseX - screenX, mouseY - screenY);
      if (dist < minDistance) {
        minDistance = dist;
        closestNode = p;
      }
    });

    if (closestNode) {
      const p = closestNode as Point3D;
      const scale = focalLength / (focalLength + p.z);
      const screenX = centerX + p.x * scale;
      const screenY = centerY + p.y * scale;

      setHoveredTask(p.task || null);
      setTooltipPos({ x: screenX, y: screenY - 20 });
    } else {
      setHoveredTask(null);
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleNodeClick = () => {
    if (hoveredTask && onSelectTask) {
      onSelectTask(hoveredTask.id);
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-[280px] bg-slate-950/20 rounded-2xl border border-white/5 overflow-hidden flex flex-col justify-between p-4 group select-none"
    >
      {/* HUD Headers */}
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center space-x-2">
          <Shield className="h-4 w-4 text-cyan-400 animate-pulse" />
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
            3D Chronos Gravity Core
          </span>
        </div>
        
        {/* Toggle Visual Mode */}
        <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('galaxy')}
            className={`px-2 py-1 text-[9px] font-mono rounded cursor-pointer transition-all ${
              viewMode === 'galaxy' 
                ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/20' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Orbits
          </button>
          <button
            onClick={() => setViewMode('sphere')}
            className={`px-2 py-1 text-[9px] font-mono rounded cursor-pointer transition-all ${
              viewMode === 'sphere' 
                ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/20' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Sphere
          </button>
        </div>
      </div>

      {/* Real-time Canvas Rendering */}
      <div 
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleNodeClick}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Holographic HUD Overlay Tooltip */}
      {hoveredTask && (
        <div 
          className="absolute z-20 pointer-events-none p-3.5 rounded-xl border bg-slate-950/95 border-cyan-500/50 shadow-2xl backdrop-blur-md transition-all duration-150"
          style={{
            left: `${Math.min(Math.max(10, tooltipPos.x - 110), 160)}px`,
            top: `${Math.min(Math.max(10, tooltipPos.y - 120), 140)}px`,
            width: '220px'
          }}
        >
          {/* Corner Decors */}
          <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-400" />
          <span className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyan-400" />
          <span className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyan-400" />
          <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-400" />

          <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
            <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5" /> Core Target Node
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[7px] font-mono uppercase ${
              hoveredTask.procrastinationRisk === 'high' 
                ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                : hoveredTask.procrastinationRisk === 'medium'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
            }`}>
              {hoveredTask.procrastinationRisk} risk
            </span>
          </div>

          <h5 className="font-display font-semibold text-xs text-white leading-snug line-clamp-2">
            {hoveredTask.title}
          </h5>

          {hoveredTask.description && (
            <p className="text-[10px] text-slate-400 leading-normal mt-1.5 line-clamp-2 italic">
              "{hoveredTask.description}"
            </p>
          )}

          <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-white/5 text-[9px] font-mono">
            <div>
              <span className="text-slate-500 block">DUE WINDOW:</span>
              <span className="text-slate-300 font-bold">
                {new Date(hoveredTask.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">EST. DEMAND:</span>
              <span className="text-slate-300 font-bold flex items-center gap-1">
                {hoveredTask.estimatedHours} Hrs
              </span>
            </div>
          </div>

          <div className="mt-2 text-center text-[8px] font-mono text-cyan-400 tracking-wider font-semibold animate-pulse">
            ✦ CLICK NODE TO INSPECT DETAILS
          </div>
        </div>
      )}

      {/* Decorative footer metrics */}
      <div className="flex items-center justify-between text-[8px] font-mono text-slate-500 mt-auto relative z-10">
        <span className="flex items-center gap-1">
          <Eye className="h-3 w-3 text-slate-600" />
          Drag to spin core • Hover to target
        </span>
        <span>
          Total Nodes: {tasks.filter(t => !t.completed).length}
        </span>
      </div>
    </div>
  );
}
