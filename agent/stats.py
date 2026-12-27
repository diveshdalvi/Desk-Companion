#!/usr/bin/env python3
"""DeskHub phase 1: read-only PC stats for a tablet on your home network."""
import json, os, platform, shutil, subprocess, time


import psutil





def temperatures():
    try:
        groups = psutil.sensors_temperatures()
    except (AttributeError, OSError):
        return []
    out = []
    for chip, entries in groups.items():
        for i, e in enumerate(entries):
            out.append({"name": e.label or "%s %d" % (chip, i + 1), "c": round(e.current)})
    return sorted(out, key=lambda t: -t["c"])[:6]


def nvidia_gpu():
    if not shutil.which("nvidia-smi"):
        return None
    try:
        line = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total",
             "--format=csv,noheader,nounits"], timeout=2, text=True).splitlines()[0]
        use, temp, used, total = [float(x) for x in line.split(",")]
        return {"percent": use, "temp": temp, "used_mb": used, "total_mb": total}
    except (subprocess.SubprocessError, OSError, ValueError, IndexError):
        return None


last_net = [time.time(), psutil.net_io_counters()]


def network():
    now, cur = time.time(), psutil.net_io_counters()
    then, old = last_net
    dt = max(now - then, 0.001)
    last_net[0], last_net[1] = now, cur
    return {"down": (cur.bytes_recv - old.bytes_recv) / dt,
            "up": (cur.bytes_sent - old.bytes_sent) / dt}


def processes():
    rows=[]
    for proc in psutil.process_iter(['name','memory_info']):
        info=proc.info
        if info['memory_info']:
            rows.append([info['name'],info['memory_info'].rss])
    return sorted(rows,key=lambda r:-r[1])[:5]


def stats():
    mem, disk, battery = psutil.virtual_memory(), psutil.disk_usage("/"), None
    if hasattr(psutil, "sensors_battery"):
        b = psutil.sensors_battery()
        if b:
            battery = {"percent": round(b.percent), "plugged": b.power_plugged}
    return {
        "host": platform.node(), "os": platform.system(), "processes": processes(),
        "uptime": int(time.time() - psutil.boot_time()),
        "cpu": psutil.cpu_percent(interval=0.15),
        "cores": psutil.cpu_percent(interval=0.15,percpu=True),
        "ram": {"percent": mem.percent, "used": mem.total - mem.available, "total": mem.total},
        "disk": {"percent": disk.percent, "used": disk.used, "total": disk.total},
        "net": network(),
        "temps": temperatures(),
        "gpu": nvidia_gpu(),
        "battery": battery,
    }

