import { useEffect, useRef, useState } from 'react';

function AnimatedNumber({ value, suffix = '', decimals = 0 }) {
    const [display, setDisplay] = useState(0);
    const ref = useRef(null);

    useEffect(() => {
        if (value === undefined || value === null) return;
        const numVal = parseFloat(value);
        if (isNaN(numVal)) { setDisplay(value); return; }
        let start = 0;
        const duration = 1000;
        const startTime = performance.now();
        const animate = (now) => {
            const p = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            const current = eased * numVal;
            setDisplay(decimals > 0 ? current.toFixed(decimals) : Math.round(current));
            if (p < 1) ref.current = requestAnimationFrame(animate);
        };
        ref.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(ref.current);
    }, [value, decimals]);

    return <span className="count-animate">{display}{suffix}</span>;
}

function MetricCard({ label, value, suffix, decimals, color, icon, sublabel, trend }) {
    const trendColor = trend === 'up' ? '#00d4a0' : trend === 'down' ? '#ef4444' : '#f59e0b';
    const trendSymbol = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

    return (
        <div className="card" style={{ padding: '16px 18px', flex: 1, minWidth: 130 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="section-label">{label}</span>
                {icon && <span style={{ fontSize: 16 }}>{icon}</span>}
            </div>
            <div style={{
                fontSize: 28, fontWeight: 700,
                color: color || '#e2e8f0',
                fontFamily: 'JetBrains Mono, monospace',
                margin: '8px 0 4px',
                textShadow: color ? `0 0 20px ${color}40` : 'none'
            }}>
                {value !== null && value !== undefined
                    ? <AnimatedNumber value={value} suffix={suffix || ''} decimals={decimals || 0} />
                    : <span style={{ opacity: 0.3 }}>—</span>
                }
            </div>
            {sublabel && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: '#475569' }}>{sublabel}</span>
                    {trend && (
                        <span style={{ fontSize: 11, color: trendColor, fontWeight: 600 }}>
                            {trendSymbol}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

export default function MetricsPanel({ data }) {
    const {
        health_score, sprint_velocity, prev_velocity,
        open_incidents, sla_compliance,
        stakeholder_sentiment, risk_level
    } = data || {};

    const healthColor = !health_score ? '#475569' :
        health_score >= 70 ? '#00d4a0' :
            health_score >= 40 ? '#f59e0b' : '#ef4444';

    const velocityTrend = sprint_velocity && prev_velocity
        ? (sprint_velocity >= prev_velocity ? 'up' : 'down') : null;

    return (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {/* Health Score — featured */}
            <div className="card" style={{
                padding: '16px 18px', minWidth: 130,
                border: `1px solid ${healthColor}30`,
                boxShadow: health_score ? `0 0 16px ${healthColor}12` : 'none'
            }}>
                <span className="section-label">Health Score</span>
                <div style={{
                    fontSize: 28, fontWeight: 700,
                    color: healthColor,
                    fontFamily: 'JetBrains Mono, monospace',
                    margin: '8px 0 4px',
                    textShadow: `0 0 20px ${healthColor}40`
                }}>
                    {health_score !== undefined
                        ? <AnimatedNumber value={health_score} />
                        : <span style={{ opacity: 0.3 }}>—</span>}
                </div>
                {risk_level && (
                    <span className={`badge ${risk_level.toLowerCase() === 'low' ? 'badge-green' :
                            risk_level.toLowerCase() === 'medium' ? 'badge-yellow' : 'badge-red'
                        }`} style={{ fontSize: 10 }}>
                        Risk: {risk_level}
                    </span>
                )}
            </div>

            <MetricCard
                label="Sprint Velocity"
                value={sprint_velocity}
                suffix=" pts"
                color="#3b82f6"
                icon="📈"
                sublabel={prev_velocity ? `Prev: ${prev_velocity}` : null}
                trend={velocityTrend}
            />

            <MetricCard
                label="Open Incidents"
                value={open_incidents}
                color={open_incidents > 2 ? '#ef4444' : open_incidents > 0 ? '#f59e0b' : '#00d4a0'}
                icon="🛡️"
                sublabel={open_incidents === 0 ? 'All clear' : 'Needs attention'}
                trend={open_incidents > 2 ? 'down' : open_incidents > 0 ? null : 'up'}
            />

            <MetricCard
                label="SLA Compliance"
                value={sla_compliance}
                suffix="%"
                color={sla_compliance >= 95 ? '#00d4a0' : sla_compliance >= 80 ? '#f59e0b' : '#ef4444'}
                icon="✓"
                sublabel={sla_compliance >= 95 ? 'On track' : 'At risk'}
                trend={sla_compliance >= 90 ? 'up' : 'down'}
            />

            <MetricCard
                label="Stakeholder Sentiment"
                value={stakeholder_sentiment}
                suffix="%"
                color={stakeholder_sentiment >= 70 ? '#00d4a0' : stakeholder_sentiment >= 50 ? '#f59e0b' : '#ef4444'}
                icon="💬"
                sublabel="Email signals"
            />
        </div>
    );
}