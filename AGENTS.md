# AGENTS.md

## 快速启动

```bash
docker compose up -d                          # MinIO（必须先启动）
uv sync                                       # Python 依赖
cd app/my-react-app && npm install            # 前端依赖
uv run python -m quant.import_data upload     # 导入数据到 MinIO
uv run python -m quant.import_data arctic     # 导入到 ArcticDB
uv run uvicorn main:app --reload --port 8000  # 启动后端
cd app/my-react-app && npm run dev            # 启动前端 (:5173)
```

## 架构

两个工作区共享一个仓库：
- **根目录：** Python (`uv` + `pyproject.toml`)。包名 `quant`，代码在 `quant/` 目录。
- **app/my-react-app/：** React SPA。自有 `package.json`、`node_modules`、`tsconfig`。

数据流：`/tmp/1d_price.zip` → MinIO `s3://test/1d_price/YYYY/` → ArcticDB `s3://test/arcticdb/` → FastAPI `/api/*` → React。

## 必要依赖

| 项 | 位置 | 说明 |
|---|------|------|
| MinIO | `docker compose up -d` | API `:9000`，控制台 `:9001`。账号：`minioadmin`/`minioadmin` |
| 原始数据 | `/tmp/1d_price.zip` | 712MB，17 个年份 zip（2010–2026），每个内含日线 `.parquet` 文件。需要过滤 `__MACOSX` 和 `._*` 垃圾文件 |

## 常用命令

**Python（在根目录执行）：**

| 用途 | 命令 |
|------|------|
| 同步依赖 | `uv sync` |
| 添加依赖 | `uv add <包名>` |
| 运行脚本 | `uv run python -m quant.<模块>` |
| 运行测试 | `uv run pytest tests/ -v` |
| 代码检查 | *未配置（无 ruff/mypy/black）* |

**React（在 `app/my-react-app/` 执行）：**

| 用途 | 命令 |
|------|------|
| 开发服务器 | `npm run dev` |
| 类型检查 | `npx tsc -b --noEmit` |
| 代码检查 | `npm run lint` |
| 生产构建 | `npm run build` |

## 容易踩坑的地方

- **MinIO 必须先启动**才能访问 S3。应用不会自动启动它。
- **Vite 开发服务器（:5173）需要代理**到后端（:8000）。需要在 `vite.config.ts` 中配置 `server.proxy: { "/api": "http://localhost:8000" }`。
- **Parquet 中的日期是字符串** (`"20110104"`)。需用 `pd.to_datetime(col, format="%Y%m%d")` 转换。
- **ArcticDB 直接存储在 S3 上。** 库地址为 `s3://test/arcticdb/` —— 导入完成后数据在 S3 上，不在本地。
- **S3 配置通过环境变量驱动**，支持切换提供商。覆盖 `S3_ENDPOINT`、`S3_ACCESS_KEY`、`S3_SECRET_KEY`、`S3_REGION` 即可从 MinIO 切换到 AWS S3。
- **TypeScript 严格模式开启：** `noUnusedLocals`、`noUnusedParameters`、`verbatimModuleSyntax`、`erasableSyntaxOnly` 全部启用。未使用的 import 会导致构建失败。
- **React Compiler 已启用**（通过 `babel-plugin-react-compiler` + `@rolldown/plugin-babel`）。无需手动写 `useMemo`/`useCallback`。
- **仓库从未提交过。** 没有任何 git 历史可参考。

## 关键文件

| 文件 | 作用 |
|------|------|
| `requirements.md` | 需求规格说明。数据 schema、压缩包结构、项目目标。 |
| `.opencode/plans/2026-05-26-a-stock-viewer.md` | 完整实现计划（12 个任务） |
| `quant/config.py` | S3Config + ArcticDBConfig。全部通过环境变量驱动。 |
| `quant/arctic_store.py` | ArcticDB 库 CRUD。`list_symbols()`、`read_symbol(code)`。 |
| `quant/router.py` | FastAPI 端点：`/api/stocks`、`/api/stocks/{code}`、`/api/search` |
| `main.py` | FastAPI 应用入口。uvicorn 运行目标。 |
| `docker-compose.yml` | 仅有 MinIO 服务。无 FastAPI/React 容器。 |

## Parquet 数据 Schema

13 列：`code`（str，如 `"000001.SZ"`）、`date`（str，格式 `YYYYMMDD`）、`open`、`high`、`low`、`close`、`pre_close`、`change`、`pct_chg`、`vol`、`amount`、`adj_factor`、`vwap`（全为 float64）。

约 1970 只股票/天，244 个交易日/年，2010–2026 年。
