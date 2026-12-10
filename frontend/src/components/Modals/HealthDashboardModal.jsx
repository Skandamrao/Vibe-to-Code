import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
    getWorkspaceHealth,
    getCircularDependencies,
    runSecurityScan,
    getPackageIntelligence,
    getArchitectureReview,
} from '../../services/api';
import { ActivityIcon, CloseIcon } from '../Common/Icons';

export default function HealthDashboardModal({ workspaceId, onClose }) {
    const [activeTab, setActiveTab] = useState('health');

    const [health, setHealth] = useState(null);
    const [cycles, setCycles] = useState(null);
    const [security, setSecurity] = useState(null);
    const [packages, setPackages] = useState(null);
    const [architecture, setArchitecture] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!workspaceId) return;

        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [healthData, cyclesData] = await Promise.all([
                    getWorkspaceHealth(workspaceId),
                    getCircularDependencies(workspaceId),
                ]);
                setHealth(healthData);
                setCycles(cyclesData.cycles || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, [workspaceId]);

    const handleRunSecurity = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await runSecurityScan(workspaceId);
            setSecurity(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRunPackageIntel = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await getPackageIntelligence(workspaceId);
            setPackages(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRunArchitecture = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await getArchitectureReview(workspaceId);
            setArchitecture(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleExportReport = (reportType, data) => {
        if (!data) return;
        let content = '';
        const filename = `${reportType}-report.md`;

        if (reportType === 'security') {
            content = `# Security Review Report\n\n**Summary:** ${data.summary}\n\n## Findings\n\n`;
            data.vulnerabilities?.forEach((v) => {
                content += `### [${v.severity}] ${v.file}\n**Description:** ${v.description}\n**Remediation:** ${v.remediation}\n\n`;
            });
        } else if (reportType === 'architecture') {
            content = `# Architecture Review Report\n\n**Score:** ${data.score}\n**Summary:** ${data.summary}\n\n## Findings\n\n`;
            data.findings?.forEach((f) => {
                content += `### ${f.title} (Impact: ${f.impact})\n${f.description}\n\n`;
            });
        }

        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    };

    const renderHealthCard = (title, value, subtitle, accentClass = '') => (
        <div className={`p-5 rounded-xl border vibe-surface flex flex-col ${accentClass}`}>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-2">{title}</span>
            <span className="text-3xl font-extrabold text-[var(--text)]">{value}</span>
            <span className="text-xs text-[var(--text-muted)] mt-2">{subtitle}</span>
        </div>
    );

    const tabs = [
        { id: 'health', label: 'Overview' },
        { id: 'security', label: 'Security Scanner' },
        { id: 'architecture', label: 'Architecture' },
        { id: 'cycles', label: 'Circular Imports' },
        { id: 'packages', label: 'Package Audit' },
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 vibe-modal-backdrop animate-fadeIn">
            <div className="vibe-modal-card rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-scaleIn">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 vibe-modal-header">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center text-[var(--primary)]">
                            <ActivityIcon size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-[var(--text)]">Code Health &amp; Intelligence Center</h2>
                            <p className="text-[11px] text-[var(--text-subtle)]">Static complexity, security audit, cycles, and dependency diagnostics</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-lg vibe-btn-ghost" aria-label="Close health dashboard">
                        <CloseIcon size={16} />
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Tabs */}
                    <div className="w-56 vibe-surface-elevated border-r border-[var(--border)] p-3 flex flex-col gap-1.5">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-3.5 py-2.5 rounded-lg text-left text-xs font-semibold transition-colors ${
                                    activeTab === tab.id
                                        ? 'bg-[var(--primary-strong)] text-white shadow-sm'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--panel-soft)]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 p-6 overflow-y-auto vibe-surface-soft relative">
                        {loading && (
                            <div className="absolute inset-0 bg-[var(--bg)]/60 backdrop-blur-xs z-10 flex items-center justify-center">
                                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl vibe-surface border text-xs font-semibold text-[var(--primary)]">
                                    <span className="w-4 h-4 border-2 border-[var(--border-strong)] border-t-[var(--primary)] rounded-full animate-spin" />
                                    Analyzing Workspace…
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                                {error}
                            </div>
                        )}

                        {activeTab === 'health' && health && (
                            <div className="space-y-5 animate-fadeIn">
                                <h3 className="text-sm font-bold text-[var(--text)]">Workspace Health Metrics</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {renderHealthCard(
                                        'Technical Debt Score',
                                        health.tech_debt_score,
                                        '0–100 scale (lower is healthier)',
                                        health.tech_debt_score > 50 ? '!border-rose-500/40' : '!border-emerald-500/40'
                                    )}
                                    {renderHealthCard('Avg Cyclomatic Complexity', health.avg_complexity, 'Branch decision points per file')}
                                    {renderHealthCard('Total Lines of Code', health.total_loc.toLocaleString(), `Across ${health.file_count} indexed files`)}
                                </div>
                                <div className="p-5 vibe-surface rounded-xl border">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)] mb-2">Interpretation</h4>
                                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                                        The <strong className="text-[var(--text)]">Technical Debt Score</strong> combines average Tree-sitter cyclomatic complexity and codebase size. Files with elevated branching density benefit from decomposition into smaller single-purpose functions.
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === 'security' && (
                            <div className="space-y-5 animate-fadeIn">
                                <div className="flex justify-between items-center gap-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-[var(--text)]">Vulnerability Scanner</h3>
                                        <p className="text-xs text-[var(--text-muted)]">Scans for hardcoded secrets, unsafe execution sinks, XSS, and SQLi patterns.</p>
                                    </div>
                                    <div className="flex gap-2 shrink-0">
                                        {security && (
                                            <button onClick={() => handleExportReport('security', security)} className="px-3.5 py-2 vibe-btn-secondary text-xs font-semibold rounded-lg">
                                                Export MD
                                            </button>
                                        )}
                                        <button onClick={handleRunSecurity} disabled={loading} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50">
                                            Run Security Scan
                                        </button>
                                    </div>
                                </div>

                                {security ? (
                                    <div className="space-y-4">
                                        <div className="p-4 vibe-surface border rounded-xl text-xs text-[var(--text-muted)]">
                                            <strong className="text-[var(--text)]">Summary:</strong> {security.summary}
                                        </div>
                                        {security.vulnerabilities?.length === 0 ? (
                                            <div className="p-6 text-center text-emerald-400 font-semibold text-xs bg-emerald-500/10 rounded-xl border border-emerald-500/25">
                                                No major vulnerabilities detected.
                                            </div>
                                        ) : (
                                            security.vulnerabilities?.map((vuln, idx) => (
                                                <div key={idx} className="vibe-surface border border-rose-500/30 rounded-xl overflow-hidden">
                                                    <div className="bg-rose-500/10 px-4 py-2.5 border-b border-rose-500/20 flex justify-between items-center">
                                                        <span className="font-mono text-xs font-bold text-rose-300 truncate w-2/3">{vuln.file}</span>
                                                        <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-rose-500/20 text-rose-300 rounded-full">
                                                            {vuln.severity}
                                                        </span>
                                                    </div>
                                                    <div className="p-4 text-xs space-y-2.5">
                                                        <p className="text-[var(--text)] font-semibold">{vuln.description}</p>
                                                        <div className="vibe-surface-soft p-3 rounded-lg border text-[var(--text-muted)] prose prose-sm max-w-none">
                                                            <strong className="text-[var(--text)]">Remediation:</strong>
                                                            <ReactMarkdown>{vuln.remediation}</ReactMarkdown>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-xs text-[var(--text-subtle)]">
                                        Click “Run Security Scan” to audit the workspace.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'cycles' && (
                            <div className="space-y-4 animate-fadeIn">
                                <div>
                                    <h3 className="text-sm font-bold text-[var(--text)]">Circular Dependencies</h3>
                                    <p className="text-xs text-[var(--text-muted)]">Circular imports increase coupling and can trigger initialization errors.</p>
                                </div>

                                {!cycles ? (
                                    <div className="text-xs text-[var(--text-subtle)]">Loading…</div>
                                ) : cycles.length === 0 ? (
                                    <div className="p-6 text-center text-emerald-400 font-semibold text-xs bg-emerald-500/10 rounded-xl border border-emerald-500/25">
                                        No circular dependencies detected.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {cycles.map((cycle, idx) => (
                                            <div key={idx} className="vibe-surface p-4 rounded-xl border border-amber-500/35">
                                                <div className="text-xs font-semibold text-amber-400 mb-2.5">Cycle #{idx + 1}</div>
                                                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
                                                    {cycle.map((node, i) => (
                                                        <React.Fragment key={i}>
                                                            <span className="vibe-surface-soft px-2 py-1 rounded border truncate max-w-[200px]" title={node}>
                                                                {node.split('/').pop()}
                                                            </span>
                                                            {i < cycle.length - 1 && <span className="text-amber-400">→</span>}
                                                        </React.Fragment>
                                                    ))}
                                                    <span className="text-amber-400">→</span>
                                                    <span className="vibe-surface-soft px-2 py-1 rounded border opacity-75 truncate max-w-[200px]" title={cycle[0]}>
                                                        {cycle[0].split('/').pop()}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'packages' && (
                            <div className="space-y-5 animate-fadeIn">
                                <div className="flex justify-between items-center gap-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-[var(--text)]">Package Intelligence</h3>
                                        <p className="text-xs text-[var(--text-muted)]">Inspects `package.json` and `requirements.txt` manifests.</p>
                                    </div>
                                    <button onClick={handleRunPackageIntel} disabled={loading} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50">
                                        Analyze Dependencies
                                    </button>
                                </div>

                                {packages ? (
                                    <div className="space-y-4">
                                        <div className="p-4 vibe-surface border rounded-xl text-xs text-[var(--text-muted)]">
                                            <strong className="text-[var(--text)]">Summary:</strong> {packages.summary}
                                        </div>
                                        {packages.insights?.length === 0 ? (
                                            <div className="p-6 text-center text-xs text-[var(--text-subtle)] vibe-surface rounded-xl border">
                                                No insights generated or no dependency manifests found.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-3">
                                                {packages.insights?.map((insight, idx) => (
                                                    <div key={idx} className="vibe-surface border rounded-xl p-4">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="font-mono text-xs font-bold text-[var(--text)]">{insight.package}</span>
                                                            <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--primary)] bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 rounded-full">
                                                                {insight.type}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-[var(--text-muted)]">{insight.description}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-xs text-[var(--text-subtle)]">
                                        Click “Analyze Dependencies” to audit package manifests.
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'architecture' && (
                            <div className="space-y-5 animate-fadeIn">
                                <div className="flex justify-between items-center gap-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-[var(--text)]">Architecture Review</h3>
                                        <p className="text-xs text-[var(--text-muted)]">Evaluates coupling, oversized modules, and structural bottlenecks.</p>
                                    </div>
                                    <div className="flex gap-2 shrink-0">
                                        {architecture && (
                                            <button onClick={() => handleExportReport('architecture', architecture)} className="px-3.5 py-2 vibe-btn-secondary text-xs font-semibold rounded-lg">
                                                Export MD
                                            </button>
                                        )}
                                        <button onClick={handleRunArchitecture} disabled={loading} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50">
                                            Review Architecture
                                        </button>
                                    </div>
                                </div>

                                {architecture ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-5 p-5 vibe-surface border rounded-xl">
                                            <div className="flex items-center justify-center w-20 h-20 rounded-full vibe-surface-soft border-2 border-[var(--border-strong)] shrink-0">
                                                <span className={`text-3xl font-black ${
                                                    ['A', 'B'].includes(architecture.score) ? 'text-emerald-400' :
                                                    architecture.score === 'C' ? 'text-amber-400' : 'text-rose-400'
                                                }`}>
                                                    {architecture.score}
                                                </span>
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-[var(--text)] mb-1">Architecture Grade</h4>
                                                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{architecture.summary}</p>
                                            </div>
                                        </div>

                                        {architecture.findings?.length === 0 ? (
                                            <div className="p-6 text-center text-xs text-[var(--text-subtle)] vibe-surface rounded-xl border">
                                                No major architectural findings.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-3">
                                                {architecture.findings?.map((finding, idx) => (
                                                    <div key={idx} className="vibe-surface border rounded-xl p-4">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <span className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded-full ${
                                                                finding.impact === 'High' ? 'bg-rose-500/15 text-rose-400' :
                                                                finding.impact === 'Medium' ? 'bg-amber-500/15 text-amber-400' : 'bg-sky-500/15 text-sky-400'
                                                            }`}>
                                                                {finding.impact} Impact
                                                            </span>
                                                            <span className="font-bold text-[var(--text)] text-xs">{finding.title}</span>
                                                        </div>
                                                        <p className="text-xs text-[var(--text-muted)]">{finding.description}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-xs text-[var(--text-subtle)]">
                                        Click “Review Architecture” to evaluate the workspace.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
