# ──────────────────────────────────────────────────────────
#  flowchart.py  –  Code → Mermaid.js Diagram via AI
#  Uses Gemini AI to support any programming language.
# ──────────────────────────────────────────────────────────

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
    code = code.strip()
    if not code:
        return {"mermaidCode": "graph TD\n  Empty[Empty source file]", "summary": "Empty source file."}

    user_prompt = f"Language: {language}\n\nCode:\n{code}"

    try:
        response = await chat(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=user_prompt,
            model="gemini-2.0-flash",
            temperature=0.1,
            json_mode=True
        )

        if isinstance(response, dict):
            if "raw" in response:
                return _fallback(f"Failed to parse JSON: {response['raw'][:50]}...")
            if "_mock" in response:
                # If mock response from AI client (missing key)
                return _fallback("Missing Gemini API Key. Cannot generate flowchart.")
            
            # Normal response
            return {
                "mermaidCode": response.get("mermaidCode", "graph TD\n A[Error generating graph]"),
                "summary": response.get("summary", "Analysis completed.")
            }
        return _fallback("Unexpected AI response format.")

    except Exception as e:
        return _fallback(f"AI generation failed: {str(e)}")

def _fallback(msg: str) -> dict:
    safe = msg.replace('"', "'")
    return {
        "mermaidCode": f'graph TD\n    ERR["{safe}"]',
        "summary": "Error generating flowchart."
    }
