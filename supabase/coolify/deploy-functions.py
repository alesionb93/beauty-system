#!/usr/bin/env python3
"""Publica as Edge Functions deste repositório no Supabase self-hosted do Coolify.

Cada arquivo vira um "file storage" do container supabase-edge-functions:
  supabase/functions/<nome>/index.ts        -> /home/deno/functions/<nome>/index.ts
  supabase/coolify/functions-main/<arquivo> -> roteador principal do edge-runtime

Uso:
  COOLIFY_TOKEN=... python3 supabase/coolify/deploy-functions.py [nome ...]
  (sem nomes publica todas as funções + o roteador)

Depois de mudar o roteador (functions-main), reinicie o app supabase-edge-functions
no Coolify. Mudanças em funções normais valem na próxima requisição.
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

COOLIFY_URL = os.environ.get("COOLIFY_URL", "https://server.honeycomb.run").rstrip("/")
TOKEN = os.environ.get("COOLIFY_TOKEN")
SERVICE_UUID = os.environ.get("COOLIFY_SERVICE_UUID", "liqa0l0eq5ihn1jds2ahetgg")
EDGE_APP_UUID = os.environ.get("COOLIFY_EDGE_APP_UUID", "lsgvh0gpj0bsqvm4d7idiscw")

ROOT = Path(__file__).resolve().parents[2]
FUNCTIONS_DIR = ROOT / "supabase" / "functions"
MAIN_DIR = ROOT / "supabase" / "coolify" / "functions-main"
# Pasta do host montada em /home/deno/functions pelo compose do template.
HOST_FUNCTIONS_DIR = f"/data/coolify/services/{SERVICE_UUID}/volumes/functions"
MAIN_FILES = {
    "index.ts": "/home/deno/functions/main/index.ts",
    "memory-pressure.ts": "/home/deno/functions/main/memory-pressure.ts",
    "deno.jsonc": "/home/deno/functions/deno.jsonc",
}


def api(method, path, body=None):
    req = urllib.request.Request(
        f"{COOLIFY_URL}/api/v1{path}",
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            # O Cloudflare na frente do Coolify bloqueia o User-Agent padrão do Python.
            "User-Agent": "beauty-system-deploy/1.0",
        },
    )
    with urllib.request.urlopen(req) as resp:
        return json.load(resp)


def main():
    if not TOKEN:
        sys.exit("Defina COOLIFY_TOKEN (token de API do Coolify).")

    only = set(sys.argv[1:])
    targets = {}  # mount_path -> arquivo local
    if not only:
        for name, mount in MAIN_FILES.items():
            targets[mount] = MAIN_DIR / name
    for fn_dir in sorted(p for p in FUNCTIONS_DIR.iterdir() if p.is_dir()):
        if only and fn_dir.name not in only:
            continue
        index = fn_dir / "index.ts"
        if index.exists():
            targets[f"/home/deno/functions/{fn_dir.name}/index.ts"] = index
    if only - {p.name for p in FUNCTIONS_DIR.iterdir() if p.is_dir()}:
        sys.exit(f"Função não encontrada: {sorted(only - {p.name for p in FUNCTIONS_DIR.iterdir()})}")

    existing = {}
    for s in api("GET", f"/services/{SERVICE_UUID}/storages")["file_storages"]:
        expected = HOST_FUNCTIONS_DIR + s["mount_path"].removeprefix("/home/deno/functions")
        if s["mount_path"] in targets and s.get("fs_path") != expected:
            # Criado fora da pasta montada (o container não enxerga): recria.
            api("DELETE", f"/services/{SERVICE_UUID}/storages/{s['uuid']}")
            continue
        existing[s["mount_path"]] = s["uuid"]

    for mount, local in targets.items():
        content = local.read_text()
        if mount in existing:
            api("PATCH", f"/services/{SERVICE_UUID}/storages",
                {"uuid": existing[mount], "type": "file", "content": content})
            action = "atualizado"
        else:
            api("POST", f"/services/{SERVICE_UUID}/storages",
                {"type": "file", "resource_uuid": EDGE_APP_UUID,
                 "mount_path": mount, "content": content,
                 "fs_path": HOST_FUNCTIONS_DIR + mount.removeprefix("/home/deno/functions")})
            action = "criado"
        print(f"{action:10} {local.relative_to(ROOT)} -> {mount}")


if __name__ == "__main__":
    main()
