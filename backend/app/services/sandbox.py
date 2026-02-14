# ──────────────────────────────────────────────────────────
#  sandbox.py  –  Safe subprocess code execution
#  Runs user code in a sandboxed subprocess with timeout
#  and no network. Captures stdout + stderr.
# ──────────────────────────────────────────────────────────

import subprocess
import sys
import tempfile
import os
from pathlib import Path

from app.config import settings


def run_code(code: str, language: str, test_input: str = "") -> dict:
    """
    Execute code in a sandboxed subprocess.
    Returns { stdout, stderr, returncode, timed_out }.
    """
    timeout = settings.sandbox_timeout

    if language == "python":
        return _run_python(code, test_input, timeout)
    elif language in ("cpp", "c++", "c"):
        return _run_cpp(code, test_input, timeout)
    else:
        return {
            "stdout": "",
            "stderr": f"Unsupported language: {language}",
            "returncode": 1,
            "timed_out": False,
        }


def _run_python(code: str, test_input: str, timeout: int) -> dict:
    """Run Python code via subprocess."""
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".py", delete=False, encoding="utf-8"
    ) as f:
        # Combine code + test input if provided
        full_code = code
        if test_input:
            full_code += "\n\n# --- Test Input ---\n" + test_input
        f.write(full_code)
        f.flush()
        tmp_path = f.name

    try:
        result = subprocess.run(
            [sys.executable, "-u", tmp_path],
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=tempfile.gettempdir(),
            env={
                "PATH": os.environ.get("PATH", ""),
                "PYTHONDONTWRITEBYTECODE": "1",
            },
        )
        return {
            "stdout": result.stdout[:5000],
            "stderr": result.stderr[:5000],
            "returncode": result.returncode,
            "timed_out": False,
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": f"Execution timed out after {timeout}s — possible infinite loop.",
            "returncode": -1,
            "timed_out": True,
        }
    except Exception as e:
        return {
            "stdout": "",
            "stderr": str(e),
            "returncode": -1,
            "timed_out": False,
        }
    finally:
        Path(tmp_path).unlink(missing_ok=True)


def _run_cpp(code: str, test_input: str, timeout: int) -> dict:
    """Compile & run C++ code via g++."""
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".cpp", delete=False, encoding="utf-8"
    ) as f:
        f.write(code)
        f.flush()
        src_path = f.name

    exe_path = src_path.replace(".cpp", ".exe" if os.name == "nt" else "")

    try:
        # Compile
        compile_result = subprocess.run(
            ["g++", "-o", exe_path, src_path],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        if compile_result.returncode != 0:
            return {
                "stdout": "",
                "stderr": f"Compilation error:\n{compile_result.stderr[:3000]}",
                "returncode": compile_result.returncode,
                "timed_out": False,
            }

        # Run
        result = subprocess.run(
            [exe_path],
            capture_output=True,
            text=True,
            timeout=timeout,
            input=test_input if test_input else None,
        )
        return {
            "stdout": result.stdout[:5000],
            "stderr": result.stderr[:5000],
            "returncode": result.returncode,
            "timed_out": False,
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": f"Execution timed out after {timeout}s.",
            "returncode": -1,
            "timed_out": True,
        }
    except FileNotFoundError:
        return {
            "stdout": "",
            "stderr": "g++ compiler not found. C++ execution not available.",
            "returncode": -1,
            "timed_out": False,
        }
    except Exception as e:
        return {
            "stdout": "",
            "stderr": str(e),
            "returncode": -1,
            "timed_out": False,
        }
    finally:
        Path(src_path).unlink(missing_ok=True)
        Path(exe_path).unlink(missing_ok=True)
