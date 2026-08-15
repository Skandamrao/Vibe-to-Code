# ──────────────────────────────────────────────────────────
#  debugger.py  –  Error Analysis + AI Explanation
#  Runs code in sandbox, captures errors, and uses OpenAI
#  to explain them in plain English.
# ──────────────────────────────────────────────────────────

from app.services.sandbox import run_code
from app.utils.ai_client import chat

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

    if not actual_error:
        execution_result = run_code(code, language, test_input or "")
        if execution_result["returncode"] != 0:
            actual_error = execution_result["stderr"]
        elif execution_result["timed_out"]:
            actual_error = "Execution timed out — possible infinite loop."

    # No error found at all
    if not actual_error and (execution_result is None or execution_result["returncode"] == 0):
        stdout = execution_result["stdout"] if execution_result else ""
        return {
            "explanation": "The code ran successfully — no errors detected!",
            "fixSuggestion": "",
            "concept": "Clean code",
            "stdout": stdout,
        }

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

    # Add execution output if we have it
    if execution_result:
        result["stdout"] = execution_result.get("stdout", "")

    return result
