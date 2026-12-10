/* ──────────────────────────────────────────────────────────
   MermaidDiagram
   Renders a Mermaid.js diagram string into an SVG.
   Includes a click-to-enlarge lightbox modal.
   ────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState, useId } from 'react';
import mermaid from 'mermaid';
import { createPortal } from 'react-dom';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

mermaid.initialize({
    startOnLoad: false,
    theme: 'neutral',
    securityLevel: 'loose',
    fontFamily: 'Inter, system-ui, sans-serif',
});

export default function MermaidDiagram({ code }) {
    const containerRef = useRef(null);
    const modalRef = useRef(null);
    const uniqueId = useId().replace(/:/g, '');
    const [svgContent, setSvgContent] = useState('');
    const [error, setError] = useState('');
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!code) return;

        const render = async () => {
            try {
                setError('');
                // Unique ID for the diagram container
                const id = `mermaid-${uniqueId}`;
                const { svg } = await mermaid.render(id, code);
                setSvgContent(svg);
            } catch (err) {
                console.error('Mermaid render error:', err);
                setError(err.message);
            }
        };
        render();
    }, [code, uniqueId]);

    // keydown handler for ESC close
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        if (isOpen) window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    const handleExport = async (e) => {
        e.stopPropagation();
        if (!modalRef.current) return;
        try {
            const { default: html2canvas } = await import('html2canvas');
            const canvas = await html2canvas(modalRef.current, { backgroundColor: null });
            const link = document.createElement('a');
            link.download = 'logic-map.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        } catch (err) {
            console.error('Export failed:', err);
        }
    };

    if (error) {
        return (
            <div className="text-xs text-red-500 p-2 bg-red-50 rounded border border-red-100">
                ⚠️ Failed to render diagram.
                <br />
                <span className="opacity-75">{error}</span>
            </div>
        );
    }

    if (!svgContent) {
        return <div className="animate-pulse h-32 bg-slate-100 rounded-lg"></div>;
    }

    return (
        <>
            {/* ── Small Preview in Panel ─────────────────── */}
            <div
                className="group relative overflow-hidden bg-white rounded-lg border border-[var(--border)] cursor-zoom-in hover:shadow-md transition-all"
                onClick={() => setIsOpen(true)}
            >
                <div
                    ref={containerRef}
                    className="p-4 flex items-center justify-center min-h-[200px]"
                    dangerouslySetInnerHTML={{ __html: svgContent }}
                />

                {/* Hover Hint */}
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <span className="vibe-surface border text-[var(--text)] text-xs font-medium px-2.5 py-1 rounded-md shadow-sm">
                        Click to enlarge
                    </span>
                </div>
            </div>

            {/* ── Fullscreen Modal ───────────────────────── */}
            {isOpen && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center vibe-modal-backdrop animate-fadeIn p-4 md:p-8"
                    onClick={() => setIsOpen(false)}>

                    <div
                        className="vibe-modal-card rounded-xl relative w-full h-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header / Toolbar */}
                        <div className="flex items-center justify-between px-4 py-3 vibe-modal-header">
                            <h3 className="text-sm font-semibold text-[var(--text)]">Logic Map</h3>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleExport}
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[var(--primary-strong)] hover:opacity-90 rounded-lg transition-opacity"
                                >
                                    Export PNG
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 rounded-lg vibe-btn-ghost transition-colors"
                                    title="Close (Esc)"
                                >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                </button>
                            </div>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-auto bg-slate-50 relative cursor-grab active:cursor-grabbing">
                            <TransformWrapper
                                initialScale={1}
                                minScale={0.1}
                                maxScale={8}
                                centerOnInit={true}
                                wheel={{ step: 0.1 }}
                            >
                                <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full flex items-center justify-center">
                                    <div
                                        ref={modalRef}
                                        className="w-full h-full flex items-center justify-center"
                                        dangerouslySetInnerHTML={{ __html: svgContent }}
                                        style={{ minHeight: '400px' }} 
                                    />
                                </TransformComponent>
                            </TransformWrapper>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
