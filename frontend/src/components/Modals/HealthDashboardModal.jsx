import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
    getWorkspaceHealth, 
    getCircularDependencies, 
    runSecurityScan, 
    getPackageIntelligence,
    getArchitectureReview
} from '../../services/api';

export default function HealthDashboardModal({ workspaceId, onClose }) {
    const [activeTab, setActiveTab] = useState('health');
    
    // States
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
                    getCircularDependencies(workspaceId)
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
        let filename = `${reportType}-report.md`;

        if (reportType === 'security') {
            content = `# Security Review Report\n\n**Summary:** ${data.summary}\n\n## Findings\n\n`;
            data.vulnerabilities?.forEach(v => {
                content += `### [${v.severity}] ${v.file}\n**Description:** ${v.description}\n**Remediation:** ${v.remediation}\n\n`;
            });
        } else if (reportType === 'architecture') {
            content = `# Architecture Review Report\n\n**Score:** ${data.score}\n**Summary:** ${data.summary}\n\n## Findings\n\n`;
            data.findings?.forEach(f => {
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

    const renderHealthCard = (title, value, subtitle, colorClass) => (
        <div className={`p-4 rounded-xl border ${colorClass} bg-white shadow-sm flex flex-col`}>
            <span className="text-sm font-semibold text-slate-500 mb-1">{title}</span>
            <span className="text-3xl font-bold text-slate-800">{value}</span>
            <span className="text-xs text-slate-400 mt-2">{subtitle}</span>
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-fadeInUp">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl">
                            🩺
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">Code Health Dashboard</h2>
                            <p className="text-xs text-slate-500">Workspace Engineering Intelligence</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors">
                        ✕
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Tabs */}
                    <div className="w-64 bg-slate-50 border-r border-slate-200 p-4 flex flex-col gap-2">
                        <button 
                            onClick={() => setActiveTab('health')}
                            className={`p-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'health' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                            📊 Overview
                        </button>
                        <button 
                            onClick={() => setActiveTab('security')}
                            className={`p-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'security' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                            🛡️ Security Scanner
                        </button>
                        <button 
                            onClick={() => setActiveTab('architecture')}
                            className={`p-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'architecture' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                            🏛️ Architecture
                        </button>
                        <button 
                            onClick={() => setActiveTab('cycles')}
                            className={`p-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'cycles' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                            🔄 Circular Dependencies
                        </button>
                        <button 
                            onClick={() => setActiveTab('packages')}
                            className={`p-3 rounded-xl text-left text-sm font-semibold transition-colors ${activeTab === 'packages' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}
                        >
                            📦 Package Intelligence
                        </button>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 relative">
                        {loading && (
                            <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center">
                                <div className="text-indigo-600 font-bold animate-pulse">Analyzing Workspace...</div>
                            </div>
                        )}
                        
                        {error && (
                            <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                                ❌ {error}
                            </div>
                        )}

                        {/* --- TAB: HEALTH OVERVIEW --- */}
                        {activeTab === 'health' && health && (
                            <div className="space-y-6 animate-fadeIn">
                                <h3 className="text-lg font-bold text-slate-700 mb-4">Workspace Health Metrics</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {renderHealthCard(
                                        "Technical Debt Score", 
                                        health.tech_debt_score, 
                                        "0-100 (Lower is better)", 
                                        health.tech_debt_score > 50 ? "border-rose-200 bg-rose-50/30" : "border-emerald-200 bg-emerald-50/30"
                                    )}
                                    {renderHealthCard(
                                        "Avg Cyclomatic Complexity", 
                                        health.avg_complexity, 
                                        "Decision points per file", 
                                        "border-indigo-200"
                                    )}
                                    {renderHealthCard(
                                        "Total Lines of Code", 
                                        health.total_loc.toLocaleString(), 
                                        `Across ${health.file_count} files`, 
                                        "border-sky-200"
                                    )}
                                </div>
                                <div className="mt-8 p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
                                    <h4 className="text-md font-bold text-slate-700 mb-2">What does this mean?</h4>
                                    <p className="text-sm text-slate-600 leading-relaxed">
                                        The <strong>Technical Debt Score</strong> is a heuristic calculated from the average structural complexity and total volume of code. High cyclomatic complexity indicates files with many conditional branches, which are harder to test and maintain.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* --- TAB: SECURITY SCANNER --- */}
                        {activeTab === 'security' && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="flex justify-between items-center mb-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-700">AI Vulnerability Scanner</h3>
                                        <p className="text-sm text-slate-500">Scan code for XSS, SQLi, exposed secrets, and logic flaws.</p>
                                    </div>
                                    <div className="flex gap-2">
                                        {security && (
                                            <button 
                                                onClick={() => handleExportReport('security', security)}
                                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-semibold rounded-lg shadow-sm transition-colors"
                                            >
                                                📥 Export Report
                                            </button>
                                        )}
                                        <button 
                                            onClick={handleRunSecurity}
                                            disabled={loading}
                                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
                                        >
                                            Run Security Scan
                                        </button>
                                    </div>
                                </div>
                                
                                {security ? (
                                    <div className="space-y-4">
                                        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm text-sm text-slate-700 mb-6">
                                            <strong>AI Summary:</strong> {security.summary}
                                        </div>
                                        {security.vulnerabilities?.length === 0 ? (
                                            <div className="p-6 text-center text-emerald-600 font-semibold bg-emerald-50 rounded-xl border border-emerald-200">
                                                ✅ No major vulnerabilities detected!
                                            </div>
                                        ) : (
                                            security.vulnerabilities?.map((vuln, idx) => (
                                                <div key={idx} className="bg-white border border-rose-200 rounded-xl overflow-hidden shadow-sm">
                                                    <div className="bg-rose-50 px-4 py-2 border-b border-rose-200 flex justify-between items-center">
                                                        <span className="font-mono text-xs font-bold text-rose-700 truncate w-2/3">{vuln.file}</span>
                                                        <span className="px-2 py-1 text-[10px] uppercase font-bold bg-rose-200 text-rose-800 rounded-full">
                                                            {vuln.severity}
                                                        </span>
                                                    </div>
                                                    <div className="p-4 text-sm">
                                                        <p className="text-slate-800 font-semibold mb-2">{vuln.description}</p>
                                                        <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 mt-3 text-slate-700 prose prose-sm max-w-none">
                                                            <strong>Remediation:</strong>
                                                            <ReactMarkdown>{vuln.remediation}</ReactMarkdown>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-slate-400">
                                        Click "Run Security Scan" to analyze the workspace.
                                    </div>
                                )}
                            </div>
                        )}

                        {/* --- TAB: CIRCULAR DEPENDENCIES --- */}
                        {activeTab === 'cycles' && (
                            <div className="space-y-6 animate-fadeIn">
                                <h3 className="text-lg font-bold text-slate-700 mb-2">Circular Dependencies</h3>
                                <p className="text-sm text-slate-500 mb-6">
                                    Circular imports can cause runtime errors and make code refactoring difficult.
                                </p>
                                
                                {!cycles ? (
                                    <div className="text-slate-400">Loading...</div>
                                ) : cycles.length === 0 ? (
                                    <div className="p-6 text-center text-emerald-600 font-semibold bg-emerald-50 rounded-xl border border-emerald-200">
                                        ✅ No circular dependencies found!
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {cycles.map((cycle, idx) => (
                                            <div key={idx} className="bg-white p-4 rounded-xl border border-amber-300 shadow-sm">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <span className="text-amber-500">⚠️</span>
                                                    <span className="font-semibold text-amber-900">Cycle Detected</span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 text-sm font-mono text-slate-600">
                                                    {cycle.map((node, i) => (
                                                        <React.Fragment key={i}>
                                                            <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 truncate max-w-[200px]" title={node}>
                                                                {node.split('/').pop()}
                                                            </span>
                                                            {i < cycle.length - 1 && <span className="text-amber-500">→</span>}
                                                        </React.Fragment>
                                                    ))}
                                                    <span className="text-amber-500">→</span>
                                                    <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200 truncate max-w-[200px] opacity-70" title={cycle[0]}>
                                                        {cycle[0].split('/').pop()}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* --- TAB: PACKAGE INTELLIGENCE --- */}
                        {activeTab === 'packages' && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="flex justify-between items-center mb-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-700">Package Intelligence</h3>
                                        <p className="text-sm text-slate-500">Analyze package.json or requirements.txt for outdated deps and CVEs.</p>
                                    </div>
                                    <button 
                                        onClick={handleRunPackageIntel}
                                        disabled={loading}
                                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
                                    >
                                        Analyze Dependencies
                                    </button>
                                </div>

                                {packages ? (
                                    <div className="space-y-4">
                                        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm text-sm text-slate-700 mb-6">
                                            <strong>AI Summary:</strong> {packages.summary}
                                        </div>
                                        {packages.insights?.length === 0 ? (
                                            <div className="p-6 text-center text-slate-500 bg-slate-100 rounded-xl border border-slate-200">
                                                No specific insights generated or no dependency files found.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-4">
                                                {packages.insights?.map((insight, idx) => (
                                                    <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex gap-4">
                                                        <div className="mt-1">
                                                            {insight.type === 'security' ? '🚨' : insight.type === 'outdated' ? '🕰️' : '💡'}
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="font-mono text-sm font-bold text-slate-800">{insight.package}</span>
                                                                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                                                    {insight.type}
                                                                </span>
                                                            </div>
                                                            <p className="text-sm text-slate-600">{insight.description}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-slate-400">
                                        Click "Analyze Dependencies" to read dependency files.
                                    </div>
                                )}
                            </div>
                        )}

                        {/* --- TAB: ARCHITECTURE REVIEW --- */}
                        {activeTab === 'architecture' && (
                            <div className="space-y-6 animate-fadeIn">
                                <div className="flex justify-between items-center mb-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-700">Architecture Review</h3>
                                        <p className="text-sm text-slate-500">Analyze coupling, structural bottlenecks, and separation of concerns.</p>
                                    </div>
                                    <div className="flex gap-2">
                                        {architecture && (
                                            <button 
                                                onClick={() => handleExportReport('architecture', architecture)}
                                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-semibold rounded-lg shadow-sm transition-colors"
                                            >
                                                📥 Export Report
                                            </button>
                                        )}
                                        <button 
                                            onClick={handleRunArchitecture}
                                            disabled={loading}
                                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
                                        >
                                            Review Architecture
                                        </button>
                                    </div>
                                </div>

                                {architecture ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-6 p-6 bg-white border border-slate-200 rounded-xl shadow-sm mb-6">
                                            <div className="flex flex-col items-center justify-center w-24 h-24 rounded-full bg-slate-50 border-4 border-slate-200 shrink-0">
                                                <span className={`text-4xl font-black ${
                                                    ['A', 'B'].includes(architecture.score) ? 'text-emerald-500' :
                                                    ['C'].includes(architecture.score) ? 'text-amber-500' : 'text-rose-500'
                                                }`}>
                                                    {architecture.score}
                                                </span>
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-bold text-slate-800 mb-1">AI Architecture Grade</h4>
                                                <p className="text-sm text-slate-600">{architecture.summary}</p>
                                            </div>
                                        </div>

                                        {architecture.findings?.length === 0 ? (
                                            <div className="p-6 text-center text-slate-500 bg-slate-100 rounded-xl border border-slate-200">
                                                No specific architectural findings.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-4">
                                                {architecture.findings?.map((finding, idx) => (
                                                    <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <span className={`px-2 py-1 text-[10px] uppercase font-bold rounded-full ${
                                                                finding.impact === 'High' ? 'bg-rose-100 text-rose-700' :
                                                                finding.impact === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
                                                            }`}>
                                                                {finding.impact} Impact
                                                            </span>
                                                            <span className="font-bold text-slate-800 text-sm">{finding.title}</span>
                                                        </div>
                                                        <p className="text-sm text-slate-600">{finding.description}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-slate-400">
                                        Click "Review Architecture" to analyze the workspace.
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
