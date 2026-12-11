# ──────────────────────────────────────────────────────────
#  live_analyzer.py  –  Parallel AST + AI Tutor + TTL Cache
#  Implements Slide 7 & 10 architecture:
#    - cachetools.TTLCache (500 entries, 300s TTL, MD5 keys)
#    - asyncio.gather concurrent AST + AI explanation
#    - asyncio.to_thread for blocking AST & sandbox tasks
# ──────────────────────────────────────────────────────────

import ast
import asyncio
import hashlib
import time
from cachetools import TTLCache

from app.config import get_effective_gemini_key
from app.services.ast_parser import parse_code
from app.services.flowchart import generate_flowchart
from app.services.python_ast_flowchart import build_python_ast_flowchart
from app.services.sandbox import run_code
from app.utils.ai_client import chat

CACHE_MAXSIZE = 500
CACHE_TTL_SECONDS = 300

_analysis_cache: TTLCache = TTLCache(maxsize=CACHE_MAXSIZE, ttl=CACHE_TTL_SECONDS)


def clear_live_cache() -> None:
    """Invalidate cached live studio analyses (e.g. when API key changes)."""
    _analysis_cache.clear()


CODE_TUTOR_SYSTEM_PROMPT = """
You are a friendly Computer Science Teaching Assistant and Code Tutor.
Explain the provided source code in clear, beginner-friendly Markdown:
- Give a 1-2 sentence overview of what the code does.
- Explain the step-by-step control flow (functions, conditions, loops, returns).
- Highlight key programming concepts used (e.g. conditionals, iteration, recursion, scope).
Keep the explanation concise, accurate, and easy to understand.
"""


def _make_cache_key(code: str, language: str, include_ai: bool) -> str:
    key_tag = hashlib.md5(get_effective_gemini_key().encode("utf-8")).hexdigest()[:8]
    payload = f"{language.lower().strip()}::{int(include_ai)}::{key_tag}::{code}"
    return hashlib.md5(payload.encode("utf-8")).hexdigest()


def _deterministic_python_tutor(code: str, ast_result: dict) -> str:
    """Build a clear plain-English Code Tutor explanation when AI is unavailable."""
    if ast_result.get("syntaxError"):
        err = ast_result["syntaxError"]
        return (
            f"### Syntax Check\n"
            f"A Python syntax error was detected on **line {err.get('line') or '?'}**: `{err.get('message')}`.\n\n"
            f"Fix the syntax issue to unlock full control-flow analysis and sandbox execution."
        )

    try:
        tree = ast.parse(code)
    except SyntaxError:
        return ast_result.get("summary", "Unable to parse code.")

    funcs = [n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
    ifs = [ast.unparse(n.test) for n in ast.walk(tree) if isinstance(n, ast.If)]
    whiles = [ast.unparse(n.test) for n in ast.walk(tree) if isinstance(n, ast.While)]
    fors = [f"{ast.unparse(n.target)} in {ast.unparse(n.iter)}" for n in ast.walk(tree) if isinstance(n, (ast.For, ast.AsyncFor))]
    calls = sorted({
        ast.unparse(n.func)
        for n in ast.walk(tree)
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)
    })

    lines = ["### Code Tutor Breakdown (Deterministic AST)"]
    if funcs:
        lines.append(f"- **Functions defined:** {', '.join(f'`{f}()`' for f in funcs[:8])}")
    else:
        lines.append("- **Execution scope:** Top-level script module.")

    if ifs:
        lines.append(f"- **Decision branches ({len(ifs)}):** Evaluates {', '.join(f'`{c}`' for c in ifs[:5])}.")
    if fors:
        lines.append(f"- **For loops ({len(fors)}):** Iterates over {', '.join(f'`{f}`' for f in fors[:4])}.")
    if whiles:
        lines.append(f"- **While loops ({len(whiles)}):** Continues while {', '.join(f'`{w}`' for w in whiles[:4])}.")
    if calls:
        lines.append(f"- **Calls invoked:** {', '.join(f'`{c}()`' for c in calls[:8])}.")

    stats = ast_result.get("astStats", {})
    lines.append(
        f"\n**Summary:** {stats.get('loc', 0)} line(s), {stats.get('branches', 0)} branch(es), "
        f"{stats.get('loops', 0)} loop(s), and {stats.get('returns', 0)} return path(s)."
    )
    return "\n".join(lines)


def _deterministic_generic_tutor(code: str, language: str) -> str:
    parsed = parse_code(code, language)
    parts = [f"### Code Tutor Breakdown ({language.upper()} AST)"]
    if parsed.classes:
        parts.append(f"- **Classes:** {', '.join(f'`{c}`' for c in parsed.classes[:8])}")
    if parsed.functions:
        parts.append(f"- **Functions / Methods:** {', '.join(f'`{f}()`' for f in parsed.functions[:10])}")
    if parsed.imports:
        parts.append(f"- **Imports:** {len(parsed.imports)} module dependency statement(s)")
    parts.append(f"- **Metrics:** {parsed.loc} line(s), estimated cyclomatic complexity {parsed.complexity}.")
    return "\n".join(parts)


async def _get_flowchart_task(code: str, language: str) -> dict:
    lang = language.lower().strip()
    if lang == "python":
        return await asyncio.to_thread(build_python_ast_flowchart, code)
    flow = await generate_flowchart(code, lang)
    parsed = await asyncio.to_thread(parse_code, code, lang)
    return {
        "mermaidCode": flow["mermaidCode"],
        "summary": flow["summary"],
        "astStats": {
            "functions": len(parsed.functions),
            "branches": max(0, parsed.complexity - 1),
            "loops": 0,
            "returns": 0,
            "loc": parsed.loc,
        },
        "syntaxError": None,
    }


async def analyze_live(
    code: str,
    language: str,
    include_ai: bool = True,
    run_sandbox: bool = False,
    test_input: str = "",
) -> dict:
    """
    Concurrently analyze code using AST logic visualization + Code Tutor explanation,
    backed by a 500-entry / 300s TTLCache with MD5 keys.
    """
    t0 = time.perf_counter()
    lang = language.lower().strip()
    cache_key = _make_cache_key(code, lang, include_ai)

    cached_hit = _analysis_cache.get(cache_key)
    if cached_hit is not None:
        result = dict(cached_hit)
        result["cached"] = True
        if run_sandbox:
            result["execution"] = await asyncio.to_thread(run_code, code, lang, test_input)
        result["duration_ms"] = round((time.perf_counter() - t0) * 1000, 2)
        return result

    if lang == "python":
        ast_task = asyncio.to_thread(build_python_ast_flowchart, code)
        # Pre-compute AST result so fallback tutor has syntax/AST details if needed,
        # while still running AST & AI concurrently when AI is enabled.
        if include_ai:
            ai_coro = chat(
                system_prompt=CODE_TUTOR_SYSTEM_PROMPT,
                user_prompt=f"Language: {language}\n\nCode:\n```\n{code}\n```",
                model="gemini-2.0-flash",
                temperature=0.3,
                max_tokens=900,
                json_mode=False,
            )
            sandbox_coro = (
                asyncio.to_thread(run_code, code, lang, test_input)
                if run_sandbox
                else asyncio.sleep(0, result=None)
            )
            ast_result, ai_resp, exec_result = await asyncio.gather(ast_task, ai_coro, sandbox_coro)
            if isinstance(ai_resp, dict):
                explanation = _deterministic_python_tutor(code, ast_result)
            else:
                explanation = str(ai_resp)
        else:
            ast_result = await ast_task
            explanation = _deterministic_python_tutor(code, ast_result)
            exec_result = await asyncio.to_thread(run_code, code, lang, test_input) if run_sandbox else None
    else:
        flow_task = _get_flowchart_task(code, lang)
        parsed_task = asyncio.to_thread(parse_code, code, lang)
        if include_ai:
            ai_coro = chat(
                system_prompt=CODE_TUTOR_SYSTEM_PROMPT,
                user_prompt=f"Language: {language}\n\nCode:\n```\n{code}\n```",
                model="gemini-2.0-flash",
                temperature=0.3,
                max_tokens=900,
                json_mode=False,
            )
            sandbox_coro = (
                asyncio.to_thread(run_code, code, lang, test_input)
                if run_sandbox
                else asyncio.sleep(0, result=None)
            )
            ast_result, parsed, ai_resp, exec_result = await asyncio.gather(
                flow_task, parsed_task, ai_coro, sandbox_coro
            )
            explanation = (
                _deterministic_generic_tutor(code, lang)
                if isinstance(ai_resp, dict)
                else str(ai_resp)
            )
        else:
            ast_result, parsed = await asyncio.gather(flow_task, parsed_task)
            explanation = _deterministic_generic_tutor(code, lang)
            exec_result = await asyncio.to_thread(run_code, code, lang, test_input) if run_sandbox else None

    payload = {
        "mermaidCode": ast_result["mermaidCode"],
        "summary": ast_result["summary"],
        "explanation": explanation,
        "astStats": ast_result["astStats"],
        "syntaxError": ast_result["syntaxError"],
        "cached": False,
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
    }
    _analysis_cache[cache_key] = payload

    response = dict(payload)
    if exec_result is not None:
        response["execution"] = exec_result
    response["duration_ms"] = round((time.perf_counter() - t0) * 1000, 2)
    return response
