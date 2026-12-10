# ──────────────────────────────────────────────────────────
#  flowchart.py  –  Code → Mermaid.js Diagram (AST + AI)
# ──────────────────────────────────────────────────────────

from app.services.ast_parser import parse_code
from app.services.python_ast_flowchart import build_python_ast_flowchart
from app.utils.ai_client import chat

SYSTEM_PROMPT = """
You are an expert developer and architect.
Your task is to analyze the provided source code and generate a logic flowchart using Mermaid.js `graph TD` syntax.
You must return a JSON object with two fields:
1. `mermaidCode`: A valid Mermaid string starting with `graph TD`. Keep node labels short and concise. Do NOT include markdown blocks like ```mermaid inside the string, just the raw Mermaid code.
2. `summary`: A concise 1-2 sentence summary of what the code does.

Only return valid JSON. Do not return any other text.
"""


async def generate_flowchart(code: str, language: str) -> dict:
    """Return { mermaidCode, summary } for the given source code."""
    stripped = code.strip()
    if not stripped:
        return {"mermaidCode": "graph TD\n  Empty[Empty source file]", "summary": "Empty source file."}

    # Deterministic control-flow AST engine for Python (matches Slides 6-8 & 12)
    if language.lower().strip() == "python":
        ast_result = build_python_ast_flowchart(code)
        return {
            "mermaidCode": ast_result["mermaidCode"],
            "summary": ast_result["summary"],
        }

    user_prompt = f"Language: {language}\n\nCode:\n{stripped}"

    try:
        response = await chat(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=user_prompt,
            model="gemini-2.0-flash",
            temperature=0.1,
            json_mode=True,
        )

        if isinstance(response, dict):
            if "raw" in response:
                return _ast_fallback(code, language, "Failed to parse AI JSON; showing AST structure.")
            if "_mock" in response:
                return _ast_fallback(code, language, "AI service unavailable (check GEMINI_API_KEY); showing AST structure.")

            return {
                "mermaidCode": response.get("mermaidCode", "graph TD\n A[Error generating graph]"),
                "summary": response.get("summary", "Analysis completed."),
            }
        return _ast_fallback(code, language, "Unexpected AI response format; showing AST structure.")

    except Exception as e:
        return _ast_fallback(code, language, f"AI generation failed ({str(e)}); showing AST structure.")


def _ast_fallback(code: str, language: str, note: str) -> dict:
    """Build a valid Mermaid diagram from AST entities when AI is unavailable."""
    parsed = parse_code(code, language)
    lines = ["graph TD", f'    Root["{language.upper()} Module ({parsed.loc} lines)"]']
    idx = 0
    for cls in parsed.classes[:12]:
        idx += 1
        safe = cls.replace('"', "'")
        lines.append(f'    N{idx}["Class: {safe}"]')
        lines.append(f"    Root --> N{idx}")
    for fn in parsed.functions[:15]:
        idx += 1
        safe = fn.replace('"', "'")
        lines.append(f'    N{idx}["fn {safe}()"]')
        lines.append(f"    Root --> N{idx}")
    if idx == 0:
        lines.append(f'    Info["Complexity: {parsed.complexity} | LOC: {parsed.loc}"]')
        lines.append("    Root --> Info")
    return {
        "mermaidCode": "\n".join(lines),
        "summary": f"{note} Detected {len(parsed.classes)} classes, {len(parsed.functions)} functions, {len(parsed.imports)} imports across {parsed.loc} lines.",
    }
