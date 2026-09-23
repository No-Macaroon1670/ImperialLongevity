#!/bin/sh
# 兼容旧入口；真正的跨平台实现由 Node 执行，不需要共享临时文件。
# 可在任意工作目录运行；NODE 可覆盖为带空格的绝对可执行文件路径。
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1
exec "${NODE:-node}" "$ROOT/tools/lint-js.mjs"
