# ──────────────────────────────────────────────────────────
#  debugger.py  –  Error Analysis + AI Explanation
#  Runs code in sandbox, captures errors, and uses OpenAI
#  to explain them in plain English.
# ──────────────────────────────────────────────────────────

import re
from app.services.sandbox import run_code
from app.utils.ai_client import chat

_ERROR_KNOWLEDGE = {
    "ZeroDivisionError": (
        "Arithmetic Division by Zero",
        "A division or modulo operation attempted to divide by `0` (for example, an empty list causing `len(nums) == 0`).",
        "# Guard against zero before dividing:\nif not nums:\n    return 0",
        "Add a unit test passing an empty collection `[]` or `0` divisor.",
    ),
    "IndexError": (
        "Sequence Indexing & Bounds Checking",
        "Your code accessed a list or sequence index outside its valid `0 .. len(seq)-1` bounds.",
        "# Check length before indexing:\nif idx < len(items):\n    value = items[idx]",
        "Add boundary tests for empty sequences and out-of-range indices.",
    ),
    "KeyError": (
        "Dictionary Lookup & Key Safety",
        "A dictionary lookup referenced a key that does not exist in the mapping.",
        "# Use .get() with a safe default:\nvalue = mapping.get(key, default_value)",
        "Test missing-key inputs alongside normal dictionary keys.",
    ),
    "NameError": (
        "Variable Scope & Binding",
        "An identifier was referenced before being assigned or imported in the current scope.",
        "# Initialize or import the variable before referencing it.",
        "Add a test verifying all variables are initialized on every code path.",
    ),
    "TypeError": (
        "Type Compatibility",
        "An operation or function call received an argument of an incompatible type (such as `None` or `str` instead of `int`).",
        "# Validate input types or convert explicitly before operating.",
        "Add tests covering `None` and mixed-type inputs.",
    ),
    "ValueError": (
        "Input Parsing & Value Validation",
        "A function received an argument of the right type but an invalid value (e.g., `int('abc')`).",
        "try:\n    val = int(raw)\nexcept ValueError:\n    val = 0",
        "Test malformed or non-numeric user input.",
    ),
    "SyntaxError": (
        "Python Grammar & Syntax",
        "The parser encountered invalid syntax (missing colon, unmatched parenthesis, or bad indentation).",
        "# Check colons `:`, brackets `()`, and consistent 4-space indentation.",
        "Run `python -m py_compile` or AST check before execution.",
    ),
}


def _static_debug_fallback(actual_error: str, line_content: str, selected_line: int | None) -> dict:
    line_match = re.findall(r"line (\d+)", actual_error)
    detected_line = selected_line or (int(line_match[-1]) if line_match else None)
    exc_line = actual_error.strip().splitlines()[-1] if actual_error.strip() else "Runtime Error"

    concept = "Runtime Diagnostics"
    explanation = f"Execution failed with `{exc_line}`."
    fix_suggestion = "# Inspect the failing expression and add input guards."
    test_rec = "Add a regression test reproducing this failing input."

    for exc_name, (c, exp, fix, rec) in _ERROR_KNOWLEDGE.items():
        if exc_name in actual_error:
            concept = c
            explanation = f"{exp}\n\nObserved error: `{exc_line}`"
            fix_suggestion = fix
            test_rec = rec
            break

    return {
        "root_cause": exc_line,
        "explanation": explanation,
        "affected_code": line_content or (f"Line {detected_line}" if detected_line else "See traceback in stderr"),
        "fixSuggestion": fix_suggestion,
        "concept": concept,
        "confidence": "High" if detected_line or exc_line else "Medium",
        "related_files": "",
        "test_recommendation": test_rec,
    }

SYSTEM_PROMPT = """\
You are an expert Principal Software Engineer and debugging assistant. Your job is to explain code errors \
in a highly structured, accurate, and professional manner.

Always respond with valid JSON matching this exact schema:
{
  "root_cause": "The exact root cause of the error",
  "explanation": "Clear explanation of why it failed",
  "affected_code": "The specific lines or logic involved",
  "fixSuggestion": "Proposed code fix (can be a diff or snippet)",
  "concept": "The underlying CS/engineering concept to learn",
  "confidence": "High, Medium, or Low",
  "related_files": "Other components that might need checking",
  "test_recommendation": "How to write a test to prevent this"
}
"""

async def explain_error(
    code: str,
    language: str,
    selected_line: int | None = None,
    error_message: str | None = None,
    test_input: str | None = None,
    stack_trace: str | None = None,
    environment: str | None = None,
    expected_behavior: str | None = None,
    actual_behavior: str | None = None,
) -> dict:
    """
    Analyse code: optionally run it to capture errors,
    then send to AI for plain-English explanation.
    """
    lines = code.split("\n")

    # ── Get error from execution if not provided ──────────
    actual_error = error_message or ""
    execution_result = None

    lang_lower = language.lower().strip()
    if not actual_error and lang_lower in ("python", "cpp", "c++", "c"):
        execution_result = run_code(code, lang_lower, test_input or "")
        if execution_result["returncode"] != 0:
            actual_error = execution_result["stderr"]
        elif execution_result["timed_out"]:
            actual_error = "Execution timed out — possible infinite loop."

    # No error found at all (only when sandbox executed cleanly)
    if not actual_error and execution_result is not None and execution_result["returncode"] == 0:
        stdout = execution_result["stdout"]
        return {
            "explanation": "The code ran successfully — no errors detected!",
            "fixSuggestion": "",
            "concept": "Clean code",
            "stdout": stdout,
        }

    if not actual_error:
        actual_error = "No explicit error message provided; inspect the code for potential bugs, edge cases, or logic issues."

    # ── Build context for AI ──────────────────────────────
    line_content = ""
    surrounding = ""
    if selected_line and 1 <= selected_line <= len(lines):
        line_content = lines[selected_line - 1].strip()
        start = max(0, selected_line - 3)
        end = min(len(lines), selected_line + 2)
        surrounding = "\n".join(
            f"{'>>>' if i + 1 == selected_line else '   '} {i + 1}: {lines[i]}"
            for i in range(start, end)
        )

    user_prompt = f"""\
Language: {language}
Environment: {environment or 'Unknown'}
Expected Behavior: {expected_behavior or 'Unknown'}
Actual Behavior: {actual_behavior or 'Unknown'}

Code:
```
{code[:3000]}
```

{f'Failing line {selected_line}: {line_content}' if line_content else ''}
Error: {actual_error[:1500]}
{f'Stack Trace: {stack_trace[:1500]}' if stack_trace else ''}
{f'Context around line {selected_line}:\\n{surrounding}' if surrounding else ''}

Provide a structured debugging report in JSON."""

    result = await chat(SYSTEM_PROMPT, user_prompt)

    if isinstance(result, dict) and "_mock" in result:
        result = _static_debug_fallback(actual_error, line_content, selected_line)

    # Add execution output if we have it
    if execution_result and isinstance(result, dict):
        result["stdout"] = execution_result.get("stdout", "")

    return result
