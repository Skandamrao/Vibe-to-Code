# ──────────────────────────────────────────────────────────
#  flowchart.py  –  Code → Mermaid.js Diagram
#  Parses Python via `ast`, C++ via regex, and outputs
#  Mermaid graph TD syntax.
# ──────────────────────────────────────────────────────────

import ast
import re
import textwrap


# ═══════════════════════════════════════════════════════════
#  PUBLIC API
# ═══════════════════════════════════════════════════════════

def generate_flowchart(code: str, language: str) -> dict:
    """Return { mermaidCode, summary } for the given source code."""
    code = code.strip()
    if not code:
        return {"mermaidCode": _empty_diagram(), "summary": "Empty source file."}

    if language == "python":
        return _python_flowchart(code)
    elif language in ("cpp", "c++", "c"):
        return _cpp_flowchart(code)
    else:
        return {"mermaidCode": _empty_diagram(), "summary": f"Language '{language}' not yet supported."}


# ═══════════════════════════════════════════════════════════
#  PYTHON  →  Mermaid  (via ast)
# ═══════════════════════════════════════════════════════════

class _MermaidBuilder:
    """Accumulates nodes / edges and renders Mermaid syntax."""

    def __init__(self):
        self.nodes: list[str] = []
        self.edges: list[str] = []
        self._counter = 0

    def node(self, label: str, shape: str = "rect") -> str:
        nid = f"N{self._counter}"
        self._counter += 1
        safe = label.replace('"', "'").replace("\n", " ")
        if shape == "diamond":
            self.nodes.append(f'    {nid}{{{{{safe}}}}}')
        elif shape == "round":
            self.nodes.append(f'    {nid}(["{safe}"])')
        elif shape == "stadium":
            self.nodes.append(f'    {nid}(["{safe}"])')
        else:
            self.nodes.append(f'    {nid}["{safe}"]')
        return nid

    def edge(self, src: str, dst: str, label: str = ""):
        if label:
            self.edges.append(f"    {src} -->|{label}| {dst}")
        else:
            self.edges.append(f"    {src} --> {dst}")

    def render(self) -> str:
        lines = ["graph TD"] + self.nodes + self.edges
        return "\n".join(lines)


def _python_flowchart(code: str) -> dict:
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return {
            "mermaidCode": _error_diagram(f"SyntaxError: {e.msg}"),
            "summary": f"Could not parse — {e.msg} (line {e.lineno}).",
        }

    mb = _MermaidBuilder()
    summary_parts: list[str] = []

    # Walk top-level statements
    for node in ast.iter_child_nodes(tree):
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef):
            _walk_function(node, mb, summary_parts)
        elif isinstance(node, ast.ClassDef):
            _walk_class(node, mb, summary_parts)
        elif isinstance(node, ast.Import | ast.ImportFrom):
            pass  # skip imports for cleaner diagrams
        else:
            _walk_stmt(node, mb, None, summary_parts)

    if not mb.nodes:
        return {"mermaidCode": _empty_diagram(), "summary": "No analysable statements found."}

    summary = "; ".join(summary_parts[:6]) or "Code analysed."
    return {"mermaidCode": mb.render(), "summary": summary}


def _walk_function(func: ast.FunctionDef, mb: _MermaidBuilder, sp: list):
    args = ", ".join(a.arg for a in func.args.args)
    start = mb.node(f"def {func.name}({args})", "round")
    sp.append(f"Function `{func.name}`")

    prev = start
    for stmt in func.body:
        prev = _walk_stmt(stmt, mb, prev, sp)

    end = mb.node(f"return ({func.name})", "round")
    if prev:
        mb.edge(prev, end)


def _walk_class(cls: ast.ClassDef, mb: _MermaidBuilder, sp: list):
    cid = mb.node(f"class {cls.name}", "stadium")
    sp.append(f"Class `{cls.name}`")
    for item in cls.body:
        if isinstance(item, ast.FunctionDef | ast.AsyncFunctionDef):
            _walk_function(item, mb, sp)
            mb.edge(cid, mb.nodes[-1].split("[")[0].split("(")[0].strip() if mb.nodes else cid)


def _walk_stmt(stmt, mb: _MermaidBuilder, prev: str | None, sp: list) -> str:
    """Walk a single statement, return the last node id."""
    if isinstance(stmt, ast.If):
        test_src = _unparse_safe(stmt.test)
        cond = mb.node(f"if {test_src}?", "diamond")
        if prev:
            mb.edge(prev, cond)

        # True branch
        last_true = cond
        for s in stmt.body:
            last_true = _walk_stmt(s, mb, last_true, sp)

        # False / elif branch
        last_false = cond
        if stmt.orelse:
            for s in stmt.orelse:
                last_false = _walk_stmt(s, mb, last_false, sp)

        # Merge
        merge = mb.node("•", "round")
        mb.edge(last_true, merge)
        if stmt.orelse:
            mb.edge(last_false, merge)
        else:
            mb.edge(cond, merge, "no")
        mb.edge(cond, (mb.nodes[-3].split('"')[0].strip().split()[0] if len(mb.nodes) > 2 else merge), "yes") if False else None

        sp.append("Conditional branch")
        return merge

    elif isinstance(stmt, (ast.For, ast.While)):
        if isinstance(stmt, ast.For):
            loop_label = f"for {_unparse_safe(stmt.target)} in {_unparse_safe(stmt.iter)}"
        else:
            loop_label = f"while {_unparse_safe(stmt.test)}"
        loop = mb.node(loop_label, "diamond")
        if prev:
            mb.edge(prev, loop)

        last = loop
        for s in stmt.body:
            last = _walk_stmt(s, mb, last, sp)
        mb.edge(last, loop, "loop")

        exit_node = mb.node("end loop", "round")
        mb.edge(loop, exit_node, "done")
        sp.append("Loop")
        return exit_node

    elif isinstance(stmt, ast.Return):
        val = _unparse_safe(stmt.value) if stmt.value else ""
        nid = mb.node(f"return {val}", "round")
        if prev:
            mb.edge(prev, nid)
        return nid

    elif isinstance(stmt, ast.Assign):
        targets = ", ".join(_unparse_safe(t) for t in stmt.targets)
        val = _unparse_safe(stmt.value)
        label = f"{targets} = {val}"
        if len(label) > 50:
            label = label[:47] + "..."
        nid = mb.node(label)
        if prev:
            mb.edge(prev, nid)
        return nid

    elif isinstance(stmt, ast.Expr):
        label = _unparse_safe(stmt.value)
        if len(label) > 50:
            label = label[:47] + "..."
        nid = mb.node(label)
        if prev:
            mb.edge(prev, nid)
        return nid

    elif isinstance(stmt, (ast.Try,)):
        nid = mb.node("try / except", "diamond")
        if prev:
            mb.edge(prev, nid)
        sp.append("Exception handling")
        last = nid
        for s in stmt.body:
            last = _walk_stmt(s, mb, last, sp)
        return last

    else:
        label = type(stmt).__name__
        nid = mb.node(label)
        if prev:
            mb.edge(prev, nid)
        return nid


def _unparse_safe(node) -> str:
    """Best-effort unparse of an AST node to source text."""
    try:
        return ast.unparse(node)
    except Exception:
        return "..."


# ═══════════════════════════════════════════════════════════
#  C++  →  Mermaid  (regex MVP)
# ═══════════════════════════════════════════════════════════

def _cpp_flowchart(code: str) -> dict:
    mb = _MermaidBuilder()
    start = mb.node("Start", "round")
    prev = start
    sp = []

    lines = code.split("\n")
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("//") or stripped.startswith("#"):
            continue

        if re.match(r'\b(int|void|float|double|string|bool|auto)\s+\w+\s*\(', stripped):
            label = stripped.split("{")[0].strip()
            nid = mb.node(label, "round")
            mb.edge(prev, nid)
            prev = nid
            sp.append(f"Function: {label}")

        elif re.match(r'\bif\s*\(', stripped):
            cond_match = re.search(r'if\s*\((.+?)\)', stripped)
            cond = cond_match.group(1) if cond_match else "?"
            nid = mb.node(f"if ({cond})?", "diamond")
            mb.edge(prev, nid)
            prev = nid
            sp.append("Conditional")

        elif re.match(r'\belse\b', stripped):
            nid = mb.node("else", "round")
            mb.edge(prev, nid)
            prev = nid

        elif re.match(r'\b(for|while)\s*\(', stripped):
            loop_match = re.search(r'(for|while)\s*\((.+?)\)', stripped)
            label = loop_match.group(0) if loop_match else stripped
            nid = mb.node(label, "diamond")
            mb.edge(prev, nid)
            prev = nid
            sp.append("Loop")

        elif re.match(r'\breturn\b', stripped):
            val = stripped.replace("return", "").strip().rstrip(";")
            nid = mb.node(f"return {val}", "round")
            mb.edge(prev, nid)
            prev = nid

        elif "cout" in stripped or "printf" in stripped or "cin" in stripped:
            nid = mb.node(stripped[:50])
            mb.edge(prev, nid)
            prev = nid

    end = mb.node("End", "round")
    mb.edge(prev, end)
    summary = "; ".join(sp[:6]) or "C++ code analysed (regex MVP)."
    return {"mermaidCode": mb.render(), "summary": summary}


# ═══════════════════════════════════════════════════════════
#  Helpers
# ═══════════════════════════════════════════════════════════

def _empty_diagram() -> str:
    return 'graph TD\n    A(["No code to analyse"])'


def _error_diagram(msg: str) -> str:
    safe = msg.replace('"', "'")
    return f'graph TD\n    ERR["{safe}"]'
