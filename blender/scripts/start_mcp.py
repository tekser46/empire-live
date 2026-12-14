"""Open Blender with the MCP for Blender server listening.

Usage:  blender.exe --python blender/scripts/start_mcp.py
The add-on is enabled for this session only; user preferences are not saved.
"""
import addon_utils
import bpy


def _start():
    addon_utils.enable("blender_mcp", default_set=False)
    try:
        bpy.ops.blendermcp.start_server()
        print("[empire] MCP server start requested")
    except Exception as exc:  # already running, or add-on missing
        print(f"[empire] MCP server not started: {exc}")
    return None


bpy.app.timers.register(_start, first_interval=1.5)
