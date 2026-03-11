import React, { useEffect, useRef } from 'react';

export const ParticleNetworkIcon = ({ className = '', isActive = false }: { className?: string, isActive?: boolean }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const activeRef = useRef(isActive);

    useEffect(() => {
        activeRef.current = isActive;
    }, [isActive]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;

        const W = 300;
        const H = 300;
        canvas.width = W;
        canvas.height = H;

        const CX = W / 2;
        const CY = H / 2;
        const RADIUS = Math.min(W, H) * 0.32;
        const NUM_NODES = 28;

        const nodes: any[] = [];
        for (let i = 0; i < NUM_NODES; i++) {
            const angle = (i / NUM_NODES) * Math.PI * 2;
            const r = RADIUS * (0.85 + Math.random() * 0.3);
            nodes.push({
                baseX: CX + Math.cos(angle) * r,
                baseY: CY + Math.sin(angle) * r,
                x: 0,
                y: 0,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                offsetX: 0,
                offsetY: 0,
                angle: angle,
                phase: Math.random() * Math.PI * 2,
                speed: 0.003 + Math.random() * 0.004,
                orbitRadius: 18 + Math.random() * 28
            });
        }

        for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = RADIUS * (0.25 + Math.random() * 0.45);
            nodes.push({
                baseX: CX + Math.cos(angle) * r,
                baseY: CY + Math.sin(angle) * r,
                x: 0,
                y: 0,
                vx: (Math.random() - 0.5) * 0.3,
                vy: (Math.random() - 0.5) * 0.3,
                offsetX: 0,
                offsetY: 0,
                angle: angle,
                phase: Math.random() * Math.PI * 2,
                speed: 0.002 + Math.random() * 0.003,
                orbitRadius: 12 + Math.random() * 20
            });
        }

        let t = 0;

        const connections: number[][] = [];
        const allNodes = nodes.length;
        for (let i = 0; i < NUM_NODES; i++) {
            connections.push([i, (i + 1) % NUM_NODES]);
            connections.push([i, (i + 2) % NUM_NODES]);
            connections.push([i, (i + 4) % NUM_NODES]);
            if (i % 3 === 0) {
                const target = (i + Math.floor(NUM_NODES / 2) + Math.floor(Math.random() * 4 - 2)) % NUM_NODES;
                connections.push([i, target]);
            }
        }
        for (let i = NUM_NODES; i < allNodes; i++) {
            for (let j = 0; j < 4; j++) {
                const target = Math.floor(Math.random() * NUM_NODES);
                connections.push([i, target]);
            }
        }

        const cpCache: Record<string, { ox: number, oy: number }> = {};
        connections.forEach((conn) => {
            const key = `${conn[0]}-${conn[1]}`;
            cpCache[key] = {
                ox: (Math.random() - 0.5) * 60,
                oy: (Math.random() - 0.5) * 60
            };
        });

        const draw = () => {
            ctx.clearRect(0, 0, W, H);
            // We don't fill a white background so that it remains transparent for the bubble effect

            const speedMultiplier = activeRef.current ? 4.5 : 1.0;

            t += 0.005 * speedMultiplier;

            nodes.forEach((node) => {
                node.phase += (node.speed * 4) * speedMultiplier;
                node.x = node.baseX + Math.cos(node.phase) * node.orbitRadius + Math.sin(node.phase * 1.3) * node.orbitRadius * 0.6;
                node.y = node.baseY + Math.sin(node.phase * 0.9) * node.orbitRadius + Math.cos(node.phase * 1.7) * node.orbitRadius * 0.6;
            });

            connections.forEach((conn) => {
                const a = nodes[conn[0]];
                const b = nodes[conn[1]];
                if (!a || !b) return;

                const key = `${conn[0]}-${conn[1]}`;
                const cp = cpCache[key];

                const dist = Math.hypot(b.x - a.x, b.y - a.y);
                const maxDist = RADIUS * 1.4;
                const alpha = Math.max(0, 0.25 - (dist / maxDist) * 0.1);

                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;

                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.quadraticCurveTo(mx + cp.ox, my + cp.oy, b.x, b.y);
                // Changed to use blue/primary color instead of black for more cohesive look in the app? 
                // Actually, user specified rgba(0,0,0,x). I'll stick to original black so it matches their HTML, 
                // but maybe lightened for transparency.
                ctx.strokeStyle = `rgba(0, 0, 0, ${alpha + 0.1})`;
                ctx.lineWidth = 0.6;
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.quadraticCurveTo(mx + cp.ox * 0.8, my + cp.oy * 0.8, b.x, b.y);
                ctx.strokeStyle = `rgba(0, 0, 0, ${alpha * 0.4})`;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });

            nodes.forEach((node) => {
                const grad = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 8);
                grad.addColorStop(0, 'rgba(0,0,0,0.9)');
                grad.addColorStop(0.4, 'rgba(0,0,0,0.3)');
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.beginPath();
                ctx.arc(node.x, node.y, 8, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(node.x, node.y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0,0,0,0.95)';
                ctx.fill();
            });

            animationFrameId = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return <canvas ref={canvasRef} className={`w-full h-full object-contain ${className}`} />;
};
