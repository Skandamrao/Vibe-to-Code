# ──────────────────────────────────────────────────────────
#  python_ast_flowchart.py  –  Deterministic Python AST → Mermaid Control-Flow
#  Supports: FunctionDef, AsyncFunctionDef, If, While, For,
#            Assign, AugAssign, AnnAssign, Return, Expr, Try
# ──────────────────────────────────────────────────────────

import ast
from typing import Optional


def _clean_label(text: str, max_len: int = 56) -> str:
    """Sanitize Python source fragments so Mermaid node labels stay valid."""
    cleaned = " ".join(text.strip().split())
    cleaned = (
        cleaned.replace('"', "'")
        .replace("[", "(")
        .replace("]", ")")
        .replace("{", "(")
        .replace("}", ")")
        .replace(";", ",")
    )
    if len(cleaned) > max_len:
        cleaned = cleaned[: max_len - 3] + "..."
    return cleaned or "stmt"


def _unparse_safe(node: ast.AST) -> str:
    try:
        return ast.unparse(node)
    except Exception:
        return type(node).__name__


class _ControlFlowBuilder:
    def __init__(self) -> None:
        self.lines: list[str] = ["graph TD"]
        self._counter = 0
        self.functions = 0
        self.branches = 0
        self.loops = 0
        self.returns = 0

    def _next_id(self, prefix: str = "N") -> str:
        self._counter += 1
        return f"{prefix}{self._counter}"

    def _add_node(self, node_id: str, label: str, shape: str = "rect") -> str:
        safe = _clean_label(label)
        if shape == "diamond":
            self.lines.append(f'    {node_id}{{"{safe}"}}')
        elif shape == "stadium":
            self.lines.append(f'    {node_id}(["{safe}"])')
        elif shape == "sub":
            self.lines.append(f'    {node_id}[["{safe}"]]')
        else:
            self.lines.append(f'    {node_id}["{safe}"]')
        return node_id

    def _link(self, sources: list[str], target: str, edge_label: Optional[str] = None) -> None:
        for src in sources:
            if not src:
                continue
            if edge_label:
                safe_edge = _clean_label(edge_label, max_len=20)
                self.lines.append(f"    {src} -->|{safe_edge}| {target}")
            else:
                self.lines.append(f"    {src} --> {target}")

    def build_module(self, tree: ast.Module) -> str:
        start_id = self._add_node("Start", "Start", shape="stadium")
        end_id = self._add_node("End", "End", shape="stadium")

        exits = self._process_block(tree.body, [start_id], end_id)
        if exits:
            self._link(exits, end_id)

        self.lines.extend(
            [
                "    classDef term fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#f8fafc;",
                "    classDef cond fill:#312e81,stroke:#818cf8,stroke-width:2px,color:#eef2ff;",
                "    class Start,End term;",
            ]
        )
        return "\n".join(self.lines)

    def _process_block(
        self,
        stmts: list[ast.stmt],
        incoming: list[str],
        end_id: str,
        pending_edge_label: Optional[str] = None,
    ) -> list[str]:
        frontier = incoming
        edge_label = pending_edge_label

        for stmt in stmts:
            if not frontier:
                break
            frontier, edge_label = self._process_stmt(stmt, frontier, end_id, edge_label)

        return frontier

    def _connect_entry(
        self,
        incoming: list[str],
        target: str,
        edge_label: Optional[str],
    ) -> None:
        self._link(incoming, target, edge_label)

    def _process_stmt(
        self,
        stmt: ast.stmt,
        incoming: list[str],
        end_id: str,
        edge_label: Optional[str],
    ) -> tuple[list[str], Optional[str]]:
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef)):
            self.functions += 1
            args = ", ".join(a.arg for a in stmt.args.args)
            fn_id = self._add_node(self._next_id("FN"), f"def {stmt.name}({args})", shape="sub")
            self._connect_entry(incoming, fn_id, edge_label)
            body_exits = self._process_block(stmt.body, [fn_id], end_id)
            return (body_exits if body_exits else [fn_id]), None

        if isinstance(stmt, ast.If):
            self.branches += 1
            cond_text = _unparse_safe(stmt.test)
            cond_id = self._add_node(self._next_id("IF"), f"If {cond_text}", shape="diamond")
            self._connect_entry(incoming, cond_id, edge_label)

            true_exits = self._process_block(stmt.body, [cond_id], end_id, pending_edge_label="True")
            if stmt.orelse:
                false_exits = self._process_block(stmt.orelse, [cond_id], end_id, pending_edge_label="False")
                return true_exits + false_exits, None
            # When no else branch exists, False bypasses straight to next statement
            noop_id = self._add_node(self._next_id("JOIN"), "Continue")
            self._link([cond_id], noop_id, "False")
            self._link(true_exits, noop_id)
            return [noop_id], None

        if isinstance(stmt, ast.While):
            self.loops += 1
            cond_text = _unparse_safe(stmt.test)
            loop_id = self._add_node(self._next_id("WH"), f"While {cond_text}", shape="diamond")
            self._connect_entry(incoming, loop_id, edge_label)

            body_exits = self._process_block(stmt.body, [loop_id], end_id, pending_edge_label="True")
            self._link(body_exits, loop_id, "Loop")

            exit_id = self._add_node(self._next_id("EX"), "Exit While")
            self._link([loop_id], exit_id, "False")
            return [exit_id], None

        if isinstance(stmt, (ast.For, ast.AsyncFor)):
            self.loops += 1
            target_text = _unparse_safe(stmt.target)
            iter_text = _unparse_safe(stmt.iter)
            loop_id = self._add_node(self._next_id("FOR"), f"For {target_text} in {iter_text}", shape="diamond")
            self._connect_entry(incoming, loop_id, edge_label)

            body_exits = self._process_block(stmt.body, [loop_id], end_id, pending_edge_label="Next")
            self._link(body_exits, loop_id, "Loop")

            exit_id = self._add_node(self._next_id("EX"), "Done")
            self._link([loop_id], exit_id, "End")
            return [exit_id], None

        if isinstance(stmt, ast.Return):
            self.returns += 1
            val = _unparse_safe(stmt.value) if stmt.value else "None"
            ret_id = self._add_node(self._next_id("RET"), f"Return {val}", shape="stadium")
            self._connect_entry(incoming, ret_id, edge_label)
            self._link([ret_id], end_id)
            return [], None

        if isinstance(stmt, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            node_id = self._add_node(self._next_id("AS"), _unparse_safe(stmt))
            self._connect_entry(incoming, node_id, edge_label)
            return [node_id], None

        if isinstance(stmt, ast.Expr):
            # Skip module/function docstrings
            if isinstance(stmt.value, ast.Constant) and isinstance(stmt.value.value, str):
                return incoming, edge_label
            node_id = self._add_node(self._next_id("EXP"), _unparse_safe(stmt.value))
            self._connect_entry(incoming, node_id, edge_label)
            return [node_id], None

        if isinstance(stmt, ast.Try):
            try_id = self._add_node(self._next_id("TRY"), "Try Block")
            self._connect_entry(incoming, try_id, edge_label)
            exits = self._process_block(stmt.body, [try_id], end_id)
            for handler in stmt.handlers:
                exc_name = _unparse_safe(handler.type) if handler.type else "Exception"
                ex_id = self._add_node(self._next_id("EXC"), f"Except {exc_name}")
                self._link([try_id], ex_id, "Error")
                exits.extend(self._process_block(handler.body, [ex_id], end_id))
            return exits, None

        # Fallback for imports, pass, raise, etc.
        node_id = self._add_node(self._next_id("ST"), _unparse_safe(stmt))
        self._connect_entry(incoming, node_id, edge_label)
        if isinstance(stmt, ast.Raise):
            self._link([node_id], end_id)
            return [], None
        return [node_id], None


def build_python_ast_flowchart(code: str) -> dict:
    """
    Deterministically parse Python source code into a Mermaid `graph TD` flowchart.
    Returns { mermaidCode, summary, astStats, syntaxError }.
    """
    stripped = code.strip()
    if not stripped:
        return {
            "mermaidCode": "graph TD\n    Empty([Empty source editor])",
            "summary": "No Python code provided yet.",
            "astStats": {"functions": 0, "branches": 0, "loops": 0, "returns": 0, "loc": 0},
            "syntaxError": None,
        }

    loc = len(code.splitlines())
    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        msg = _clean_label(f"SyntaxError line {exc.lineno or '?'}: {exc.msg}")
        return {
            "mermaidCode": f'graph TD\n    ERR["{msg}"]',
            "summary": f"Syntax error on line {exc.lineno or '?'}: {exc.msg}",
            "astStats": {"functions": 0, "branches": 0, "loops": 0, "returns": 0, "loc": loc},
            "syntaxError": {
                "line": exc.lineno,
                "offset": exc.offset,
                "message": exc.msg,
            },
        }

    builder = _ControlFlowBuilder()
    mermaid_code = builder.build_module(tree)
    summary = (
        f"Parsed {loc} line(s) via Python AST: "
        f"{builder.functions} function(s), {builder.branches} conditional branch(es), "
        f"{builder.loops} loop(s), and {builder.returns} return statement(s)."
    )

    return {
        "mermaidCode": mermaid_code,
        "summary": summary,
        "astStats": {
            "functions": builder.functions,
            "branches": builder.branches,
            "loops": builder.loops,
            "returns": builder.returns,
            "loc": loc,
        },
        "syntaxError": None,
    }
