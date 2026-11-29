"""Chạy tuần tự các ô code trong notebook mà không phụ thuộc VS Code Jupyter."""

from __future__ import annotations

import argparse
import base64
import contextlib
import io
import json
import os
import sys
import traceback
from pathlib import Path


def stream_output(name: str, value: str) -> dict:
    return {"name": name, "output_type": "stream", "text": value.splitlines(True)}


def run_notebook(path: Path) -> None:
    os.environ.setdefault("MPLBACKEND", "Agg")
    notebook = json.loads(path.read_text(encoding="utf-8"))
    namespace = {"__name__": "__main__"}
    execution_count = 0

    for cell in notebook.get("cells", []):
        if cell.get("cell_type") != "code":
            continue
        execution_count += 1
        cell["execution_count"] = execution_count
        cell["outputs"] = []
        source = "".join(cell.get("source", []))
        stdout = io.StringIO()
        stderr = io.StringIO()
        try:
            with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
                exec(compile(source, f"{path.name}:cell-{execution_count}", "exec"), namespace)
        except Exception as error:
            if stdout.getvalue():
                cell["outputs"].append(stream_output("stdout", stdout.getvalue()))
            if stderr.getvalue():
                cell["outputs"].append(stream_output("stderr", stderr.getvalue()))
            cell["outputs"].append(
                {
                    "ename": type(error).__name__,
                    "evalue": str(error),
                    "output_type": "error",
                    "traceback": traceback.format_exc().splitlines(),
                }
            )
            path.write_text(json.dumps(notebook, ensure_ascii=False, indent=1), encoding="utf-8")
            raise

        if stdout.getvalue():
            cell["outputs"].append(stream_output("stdout", stdout.getvalue()))
        if stderr.getvalue():
            cell["outputs"].append(stream_output("stderr", stderr.getvalue()))

        # Nhúng biểu đồ matplotlib vào notebook để mở lại vẫn thấy kết quả.
        try:
            import matplotlib.pyplot as plt

            for number in plt.get_fignums():
                figure = plt.figure(number)
                image = io.BytesIO()
                figure.savefig(image, format="png", bbox_inches="tight", dpi=130)
                cell["outputs"].append(
                    {
                        "data": {
                            "image/png": base64.b64encode(image.getvalue()).decode("ascii"),
                            "text/plain": ["<Biểu đồ kết quả huấn luyện>"],
                        },
                        "metadata": {},
                        "output_type": "display_data",
                    }
                )
            plt.close("all")
        except ImportError:
            pass

    path.write_text(json.dumps(notebook, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser()
    parser.add_argument("notebook", type=Path)
    args = parser.parse_args()
    run_notebook(args.notebook.resolve())
    print(f"Đã chạy và lưu kết quả: {args.notebook}")
