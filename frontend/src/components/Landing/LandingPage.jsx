import { useEffect, useState } from 'react';
import {
    ActivityIcon,
    ArrowRightIcon,
    BugIcon,
    FileCodeIcon,
    GitBranchIcon,
    HistoryIcon,
    MoonIcon,
    PlayIcon,
    PlugIcon,
    SparklesIcon,
    SunIcon,
} from '../Common/Icons';

const PIPELINE_MODES = [
    {
        id: 'ast',
        badge: '01 AST Control Flow',
        file: 'eligibility.py',
        metric: 'TTLCache · 0.4ms AST',
        codeLines: [
            { ln: 1, text: 'def check_eligibility(age, has_id):', active: false },
            { ln: 2, text: '    if age >= 18:', active: true },
            { ln: 3, text: '        if has_id:', active: false },
            { ln: 4, text: '            return "Eligible"', active: false },
            { ln: 5, text: '        return "Missing ID"', active: false },
            { ln: 6, text: '    return "Too young"', active: false },
        ],
    },
    {
        id: 'sandbox',
        badge: '02 Safe 5s Sandbox',
        file: 'even_odd.py',
        metric: 'Exit 0 · 38.4 ms',
        codeLines: [
            { ln: 1, text: 'n = int(input("Enter a number: "))', active: false },
            { ln: 2, text: 'if n % 2 == 0:', active: true },
            { ln: 3, text: '    print("Even number")', active: true },
            { ln: 4, text: 'else:', active: false },
            { ln: 5, text: '    print("Odd number")', active: false },
        ],
        stdin: '14',
        stdout: 'Enter a number: Even number',
    },
    {
        id: 'debugger',
        badge: '03 Intelligent Debugger',
        file: 'bug_demo.py',
        metric: 'Confidence · High',
        codeLines: [
            { ln: 1, text: 'def find_average(nums):', active: false },
            { ln: 2, text: '    total = sum(nums)', active: false },
            { ln: 3, text: '    return total / len(nums)', error: true },
            { ln: 4, text: '', active: false },
            { ln: 5, text: 'print(find_average([]))', error: true },
        ],
        rootCause: 'ZeroDivisionError: division by zero',
        concept: 'Arithmetic Division by Zero',
        fix: 'if not nums: return 0',
    },
];

const FLOW_STAGES = [
    {
        step: '01',
        title: 'Parse & Index',
        detail: 'Deterministic Python AST + Tree-sitter symbol indexing across functions, classes, and imports.',
        Icon: FileCodeIcon,
    },
    {
        step: '02',
        title: 'Visualize Logic Flow',
        detail: 'Auto-generate Mermaid control-flow diagrams, interactive pan/zoom folder maps, and import graphs.',
        Icon: GitBranchIcon,
    },
    {
        step: '03',
        title: 'Execute & Diagnose',
        detail: 'Run Python/C++ in a 5-second timeout subprocess sandbox and trace runtime exceptions to exact lines.',
        Icon: BugIcon,
    },
    {
        step: '04',
        title: 'Audit & Rollback',
        detail: 'Inspect security findings, technical debt, and AI refactors with one-click snapshot rollback.',
        Icon: HistoryIcon,
    },
];

const FEATURE_CARDS = [
    {
        title: 'Live Split-Screen Studio',
        tag: '400ms Debounce · TTLCache',
        description:
            'Type code on the left and watch real-time AST flowcharts, complexity counters, and beginner-friendly Code Tutor breakdowns render concurrently.',
        Icon: FileCodeIcon,
    },
    {
        title: 'Interactive Architecture Map',
        tag: 'Tree-Sitter · Bezier Graph',
        description:
            'Explore local codebases visually across hierarchical folder trees or cross-file import dependency edges with an integrated 5-tab Inspector.',
        Icon: GitBranchIcon,
    },
    {
        title: 'AI + Static Debugger',
        tag: 'Root Cause & Code Fix',
        description:
            'Captures sandbox stderr tracebacks automatically, explains underlying CS concepts in plain English, and suggests safe fixes online or offline.',
        Icon: BugIcon,
    },
    {
        title: 'Health & Security Center',
        tag: '0–100 Tech Debt Score',
        description:
            'Scans for hardcoded credentials, eval/exec, XSS/SQLi patterns, circular imports, oversized modules, and dependency risks with Markdown export.',
        Icon: ActivityIcon,
    },
    {
        title: 'RAG Workspace Copilot',
        tag: 'Semantic + Keyword Index',
        description:
            'Ask architecture questions grounded directly in your indexed project chunks, or generate unit tests, docstrings, and cleanup patches.',
        Icon: SparklesIcon,
    },
    {
        title: 'API Explorer & Snapshots',
        tag: 'Zero-Risk Refactors',
        description:
            'Automatically extracts backend REST routes and persists SQLite file snapshots before every refactor so you can roll back any change cleanly.',
        Icon: PlugIcon,
    },
];

export default function LandingPage({
    theme,
    onToggleTheme,
    onEnterDashboard,
    onEnterLiveStudio,
    onEnterImport,
}) {
    const [activeStageIdx, setActiveStageIdx] = useState(0);
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveStageIdx((prev) => (prev + 1) % PIPELINE_MODES.length);
        }, 4200);
        return () => clearInterval(timer);
    }, []);

    const triggerTransition = (callback) => {
        setIsExiting(true);
        setTimeout(() => {
            callback();
        }, 210);
    };

    const currentMode = PIPELINE_MODES[activeStageIdx];

    return (
        <div className={`landing-root ${isExiting ? 'landing-root--exiting' : ''}`}>
            <div className="landing-backdrop" aria-hidden="true">
                <div className="landing-grid-pattern" />
                <div className="landing-glow landing-glow--one" />
                <div className="landing-glow landing-glow--two" />
            </div>

            {/* ── Top Navbar ─────────────────────────────────── */}
            <header className="landing-nav">
                <div className="landing-nav-inner">
                    <a href="#top" className="landing-brand" aria-label="Vibe-To-Code Logic Visualizer home">
                        <img
                            src="/logo-dark.png"
                            alt="Vibe-To-Code Logic Visualizer"
                            className="brand-wordmark brand-wordmark--dark landing-logo-img"
                        />
                        <img
                            src="/logo-light.png"
                            alt="Vibe-To-Code Logic Visualizer"
                            className="brand-wordmark brand-wordmark--light landing-logo-img"
                        />
                    </a>

                    <nav className="landing-nav-links" aria-label="Landing sections">
                        <a href="#workflow">Pipeline</a>
                        <a href="#capabilities">Capabilities</a>
                        <a href="#architecture">Stack</a>
                    </nav>

                    <div className="landing-nav-actions">
                        <button
                            type="button"
                            className="icon-command"
                            onClick={onToggleTheme}
                            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                            aria-label="Toggle theme"
                        >
                            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                        </button>
                        <button
                            type="button"
                            className="landing-btn-secondary"
                            onClick={() => triggerTransition(onEnterLiveStudio)}
                        >
                            <PlayIcon size={13} />
                            <span>Live Studio</span>
                        </button>
                        <button
                            type="button"
                            className="landing-btn-primary"
                            onClick={() => triggerTransition(onEnterDashboard)}
                        >
                            <span>Enter Workspace</span>
                            <ArrowRightIcon size={14} />
                        </button>
                    </div>
                </div>
            </header>

            <main id="top" className="landing-main">
                {/* ── Hero Section ───────────────────────────── */}
                <section className="landing-hero">
                    <div className="landing-hero-copy">
                        <div className="landing-pill landing-stagger-1">
                            <span className="landing-pill-dot" />
                            <span>AST Logic Engine · 5s Sandbox · Gemini AI Ready</span>
                        </div>

                        <h1 className="landing-title landing-stagger-2">
                            Turn Raw Code into{' '}
                            <span className="landing-title-accent">Visual Logic & Clarity.</span>
                        </h1>

                        <p className="landing-subtitle landing-stagger-3">
                            <strong>Vibe-To-Code Logic Visualizer</strong> —{' '}
                            <em>AI-Powered Programming Logic Visualisation and Intelligent Debugging Assistant</em>.
                            Convert raw scripts and full repositories into live AST flowcharts, cross-file
                            dependency maps, security audits, and step-by-step bug fixes.
                        </p>

                        <div className="landing-cta-row landing-stagger-4">
                            <button
                                type="button"
                                className="landing-cta-primary"
                                onClick={() => triggerTransition(onEnterDashboard)}
                            >
                                <span>Enter Workspace</span>
                                <ArrowRightIcon size={16} />
                            </button>
                            <button
                                type="button"
                                className="landing-cta-secondary"
                                onClick={() => triggerTransition(onEnterLiveStudio)}
                            >
                                <PlayIcon size={14} />
                                <span>Try Live Code Studio</span>
                            </button>
                            <button
                                type="button"
                                className="landing-cta-ghost"
                                onClick={() => triggerTransition(onEnterImport)}
                            >
                                <span>Import Project</span>
                            </button>
                        </div>

                        <div className="landing-stats-row landing-stagger-5">
                            <div className="landing-stat">
                                <span className="landing-stat-value">31</span>
                                <span className="landing-stat-label">REST API Endpoints</span>
                            </div>
                            <div className="landing-stat">
                                <span className="landing-stat-value">&lt;1ms</span>
                                <span className="landing-stat-label">Cached AST Response</span>
                            </div>
                            <div className="landing-stat">
                                <span className="landing-stat-value">5s</span>
                                <span className="landing-stat-label">Isolated Sandbox</span>
                            </div>
                            <div className="landing-stat">
                                <span className="landing-stat-value">100%</span>
                                <span className="landing-stat-label">Offline AST Fallback</span>
                            </div>
                        </div>
                    </div>

                    {/* ── Right Column: Live Animated Logic Pipeline Showcase ── */}
                    <div className="landing-showcase landing-stagger-3">
                        <div className="landing-stage-tabs" role="tablist" aria-label="Interactive pipeline preview">
                            {PIPELINE_MODES.map((mode, idx) => (
                                <button
                                    key={mode.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeStageIdx === idx}
                                    onClick={() => setActiveStageIdx(idx)}
                                    className={`landing-stage-tab ${
                                        activeStageIdx === idx ? 'landing-stage-tab--active' : ''
                                    }`}
                                >
                                    {mode.badge}
                                </button>
                            ))}
                        </div>

                        <div className="landing-preview-card">
                            <div className="landing-preview-topbar">
                                <div className="landing-window-dots" aria-hidden="true">
                                    <span />
                                    <span />
                                    <span />
                                </div>
                                <span className="landing-preview-file">{currentMode.file}</span>
                                <span className="landing-preview-metric">{currentMode.metric}</span>
                            </div>

                            <div className="landing-preview-split" key={currentMode.id}>
                                {/* Source Code Pane */}
                                <div className="landing-code-pane">
                                    <div className="landing-pane-caption">SOURCE INPUT</div>
                                    <pre className="landing-code-block">
                                        {currentMode.codeLines.map((line) => (
                                            <div
                                                key={line.ln}
                                                className={`landing-code-line ${
                                                    line.error
                                                        ? 'landing-code-line--error'
                                                        : line.active
                                                            ? 'landing-code-line--active'
                                                            : ''
                                                }`}
                                            >
                                                <span className="landing-ln">{line.ln}</span>
                                                <code>{line.text || ' '}</code>
                                            </div>
                                        ))}
                                    </pre>
                                </div>

                                {/* Animated Bridge */}
                                <div className="landing-flow-connector" aria-hidden="true">
                                    <div className="landing-connector-line" />
                                    <div className="landing-connector-pulse" />
                                </div>

                                {/* Dynamic Output Pane */}
                                <div className="landing-visual-pane">
                                    {currentMode.id === 'ast' && (
                                        <div className="landing-ast-stage">
                                            <div className="landing-pane-caption">AST MERMAID FLOW</div>
                                            <svg
                                                viewBox="0 0 240 165"
                                                className="landing-flow-svg"
                                                aria-label="Animated AST control flow preview"
                                            >
                                                <path
                                                    d="M120 22 L120 46"
                                                    className="landing-svg-edge"
                                                />
                                                <path
                                                    d="M120 76 L62 96 L62 122"
                                                    className="landing-svg-edge landing-svg-edge--yes"
                                                />
                                                <path
                                                    d="M120 76 L178 96 L178 122"
                                                    className="landing-svg-edge landing-svg-edge--no"
                                                />

                                                <rect x="86" y="4" width="68" height="20" rx="10" className="landing-svg-node" />
                                                <text x="120" y="17" textAnchor="middle" className="landing-svg-text">
                                                    Start AST
                                                </text>

                                                <polygon
                                                    points="120,44 166,64 120,84 74,64"
                                                    className="landing-svg-decision"
                                                />
                                                <text x="120" y="67" textAnchor="middle" className="landing-svg-text">
                                                    age &gt;= 18?
                                                </text>

                                                <text x="72" y="90" className="landing-svg-label landing-svg-label--yes">
                                                    True
                                                </text>
                                                <text x="158" y="90" className="landing-svg-label landing-svg-label--no">
                                                    False
                                                </text>

                                                <rect x="14" y="122" width="96" height="28" rx="6" className="landing-svg-node landing-svg-node--ok" />
                                                <text x="62" y="139" textAnchor="middle" className="landing-svg-text">
                                                    Check ID
                                                </text>

                                                <rect x="130" y="122" width="96" height="28" rx="6" className="landing-svg-node" />
                                                <text x="178" y="139" textAnchor="middle" className="landing-svg-text">
                                                    Too Young
                                                </text>

                                                <circle cx="120" cy="44" r="3.5" className="landing-svg-dot" />
                                                <circle cx="62" cy="122" r="3.5" className="landing-svg-dot landing-svg-dot--delayed" />
                                            </svg>
                                        </div>
                                    )}

                                    {currentMode.id === 'sandbox' && (
                                        <div className="landing-sandbox-stage">
                                            <div className="landing-pane-caption">SUBPROCESS SANDBOX</div>
                                            <div className="landing-terminal-box">
                                                <div className="landing-terminal-row">
                                                    <span className="landing-term-label">STDIN</span>
                                                    <code>{currentMode.stdin}</code>
                                                </div>
                                                <div className="landing-terminal-row landing-terminal-row--ok">
                                                    <span className="landing-term-label">STDOUT</span>
                                                    <code>{currentMode.stdout}</code>
                                                </div>
                                                <div className="landing-term-foot">
                                                    <span>✓ Exited cleanly (code 0)</span>
                                                    <span>No network · Temp cwd</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {currentMode.id === 'debugger' && (
                                        <div className="landing-debug-stage">
                                            <div className="landing-pane-caption">INTELLIGENT DIAGNOSIS</div>
                                            <div className="landing-debug-box">
                                                <div className="landing-debug-chip">
                                                    Concept: {currentMode.concept}
                                                </div>
                                                <div className="landing-debug-err">{currentMode.rootCause}</div>
                                                <div className="landing-debug-fix">
                                                    <span>Suggested Guard:</span>
                                                    <code>{currentMode.fix}</code>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="landing-progress-bar" aria-hidden="true">
                                <div
                                    key={activeStageIdx}
                                    className="landing-progress-fill"
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── 4-Stage Pipeline Flow ─────────────────── */}
                <section id="workflow" className="landing-section">
                    <div className="landing-section-head">
                        <span className="landing-section-eyebrow">End-to-End Architecture Flow</span>
                        <h2>Built for live exploration, debugging, and zero-regret refactoring</h2>
                    </div>

                    <div className="landing-flow-grid">
                        {FLOW_STAGES.map((item, idx) => {
                            const IconComp = item.Icon;
                            return (
                                <div
                                    key={item.step}
                                    className="landing-flow-card"
                                    style={{ animationDelay: `${idx * 80}ms` }}
                                >
                                    <div className="landing-flow-card-top">
                                        <span className="landing-flow-step">{item.step}</span>
                                        <span className="landing-flow-icon">
                                            <IconComp size={16} />
                                        </span>
                                    </div>
                                    <h3>{item.title}</h3>
                                    <p>{item.detail}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* ── Capabilities Grid ─────────────────────── */}
                <section id="capabilities" className="landing-section">
                    <div className="landing-section-head">
                        <span className="landing-section-eyebrow">Full-Stack Developer Suite</span>
                        <h2>Everything inside one fast, unified workspace</h2>
                    </div>

                    <div className="landing-bento-grid">
                        {FEATURE_CARDS.map((card) => {
                            const CardIcon = card.Icon;
                            return (
                                <article key={card.title} className="landing-bento-card">
                                    <div className="landing-bento-head">
                                        <div className="landing-bento-icon">
                                            <CardIcon size={17} />
                                        </div>
                                        <span className="landing-bento-tag">{card.tag}</span>
                                    </div>
                                    <h3>{card.title}</h3>
                                    <p>{card.description}</p>
                                </article>
                            );
                        })}
                    </div>
                </section>

                {/* ── Bottom Launch Banner ───────────────────── */}
                <section id="architecture" className="landing-bottom-cta">
                    <div className="landing-bottom-card">
                        <img
                            src="/vite.svg"
                            alt=""
                            aria-hidden="true"
                            className="landing-bottom-emblem"
                        />
                        <h2>Ready to visualize your code logic?</h2>
                        <p>
                            Jump into the interactive Live Code Studio or import an entire project folder to inspect
                            its architecture, security, dependencies, and AI diagnostics.
                        </p>
                        <div className="landing-cta-row justify-center">
                            <button
                                type="button"
                                className="landing-cta-primary"
                                onClick={() => triggerTransition(onEnterDashboard)}
                            >
                                <span>Launch Workspace Dashboard</span>
                                <ArrowRightIcon size={16} />
                            </button>
                            <button
                                type="button"
                                className="landing-cta-secondary"
                                onClick={() => triggerTransition(onEnterLiveStudio)}
                            >
                                <PlayIcon size={14} />
                                <span>Open Live Studio</span>
                            </button>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <span>Vibe-To-Code Logic Visualizer · React 19 + FastAPI + Tree-sitter + Mermaid</span>
                <span>Both Dark &amp; Light themes supported · Ctrl+K Command Palette inside workspace</span>
            </footer>
        </div>
    );
}
