import { useEffect, useRef, useState } from 'react';

export default function HealthGauge({ score = 0, label = '', riskLevel = '' }) {
    const [displayScore, setDisplayScore] = useState(0);
    const animRef = useRef(null);

    useEffect(() => {
        let start = 0;
        const duration = 1200;
        const startTime = performance.now();

        const animate = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplayScore(Math.round(eased * score));
            if (progress < 1) animRef.current = requestAnimationFrame(animate);
        };

        animRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animRef.current);
    }, [score]);

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const progress = displayScore / 100;
    const dashOffset = circumference * (1 - progress);

    const getColor = (s) => {
        if (s >= 70) return '#00d4a0';
        if (s >= 40) return '#f59e0b';
        return '#ef4444';
    };

    const getRiskColor = (r) => {
        if (!r) return '#94a3b8';
        const l = r.toLowerCase();
        if (l === 'high' || l === 'critical') return '#ef4444';
        if (l === 'medium') return '#f59e0b';
        return '#00d4a0';
    };

    const color = getColor(displayScore);
    const riskColor = getRiskColor(riskLevel);

    const segments = [
        { color: '#ef4444', start: 0, end: 0.4 },
        { color: '#f59e0b', start: 0.4, end: 0.7 },
        { color: '#00d4a0', start: 0.7, end: 1 },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative', width: 140, height: 140 }}>
                <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
                    {/* Track */}
                    <circle
                        cx="70" cy="70" r={radius}
                        fill="none"
                        stroke="#1a3050"
                        strokeWidth="10"
                    />
                    {/* Segment ticks */}
                    {[0.4, 0.7].map((pos, i) => {
                        const angle = pos * 2 * Math.PI - Math.PI / 2;
                        const x1 = 70 + (radius - 8) * Math.cos(angle);
                        const y1 = 70 + (radius - 8) * Math.sin(angle);
                        const x2 = 70 + (radius + 2) * Math.cos(angle);
                        const y2 = 70 + (radius + 2) * Math.sin(angle);
                        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0a1628" strokeWidth="2" />;
                    })}
                    {/* Progress arc */}
                    <circle
                        cx="70" cy="70" r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        style={{ transition: 'stroke-dashoffset 0.05s linear, stroke 0.5s ease', filter: `drop-shadow(0 0 6px ${color}60)` }}
                    />
                </svg>
                {/* Center content */}
                <div style={{
                    position: 'absolute', inset: 0,
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center'
                }}>
                    <span style={{
                        fontSize: 32, fontWeight: 700,
                        color, fontFamily: 'JetBrains Mono, monospace',
                        lineHeight: 1, textShadow: `0 0 20px ${color}60`
                    }}>
                        {displayScore}
                    </span>
                    <span style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>/ 100</span>
                </div>
            </div>
            {label && (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                        Health Score
                    </div>
                    {riskLevel && (
                        <div style={{
                            marginTop: 4, fontSize: 12, fontWeight: 700,
                            color: riskColor, padding: '2px 10px',
                            borderRadius: 999,
                            background: riskColor + '18',
                            border: `1px solid ${riskColor}40`,
                            display: 'inline-block'
                        }}>
                            Risk: {riskLevel}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}