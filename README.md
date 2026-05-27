# A-Share Quant Platform

A股量化全栈平台：基于 ArcticDB + FastAPI + React 的股票日线数据查询与可视化系统。

## 架构

```
/tmp/1d_price.zip
  → MinIO (test/1d_price/YYYY/YYYYMMDD.parquet)
  → ArcticDB (test/arcticdb/ — 5782 symbols, 14M rows)
  → FastAPI REST API (:8000)
  → React SPA (:5173)
```

两个工作区共享一个仓库：
- **根目录** — Python 后端 (`uv` + `pyproject.toml`)，包名 `quant`
- **app/my-react-app/** — React 前端 (Vite 8 + TypeScript 6 + React 19)

## 环境要求

| 工具 | 用途 | 安装方式 |
|------|------|---------|
| Docker + Docker Compose | 运行 MinIO | `curl -fsSL https://get.docker.com` |
| Python 3.12+ | 后端运行时 | `pyenv install 3.12` 或系统包管理器 |
| uv | Python 包管理 | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| Node.js 22+ | 前端构建 | `nvm install 22` 或系统包管理器 |
| mc (MinIO Client) | 数据上传 | `curl https://dl.min.io/client/mc/release/linux-amd64/mc -o /usr/local/bin/mc && chmod +x /usr/local/bin/mc` |

## 快速开始

```bash
# 0. 克隆仓库
git clone <repo-url> quant && cd quant

# 1. 启动 MinIO（必须先启动）
docker compose up -d

# 2. 安装依赖
uv sync
cd app/my-react-app && npm install && cd ../..

# 3. 上传原始数据到 MinIO
uv run python -m quant.import_data upload /tmp/1d_price.zip

# 4. 导入 ArcticDB
uv run python -m quant.import_data arctic

# 5. 启动后端 (:8000)
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000

# 6. 启动前端 (:5173)
cd app/my-react-app && npm run dev
```

然后在浏览器打开 `http://localhost:5173`。

## 数据导入

### 源数据格式

`/tmp/1d_price.zip` 是一个 712MB 的嵌套压缩包：

```
/tmp/1d_price.zip
  └── 1d_price/
        ├── 2010.zip  →  20100104.parquet ... 20101231.parquet
        ├── 2011.zip  →  20110104.parquet ...
        ├── ...
        └── 2026.zip  →  20260102.parquet ...
```

每个 `.parquet` 文件是单日全量快照，包含约 1970~5369 只股票，13 列：

| 列 | 类型 | 说明 |
|----|------|------|
| code | string | 股票代码，如 `000001.SZ` |
| date | string | 日期，格式 `YYYYMMDD` |
| open, high, low, close | float64 | OHLC |
| pre_close | float64 | 前收盘价 |
| change, pct_chg | float64 | 涨跌额 / 涨跌幅 |
| vol, amount | float64 | 成交量 / 成交额 |
| adj_factor | float64 | 复权因子 |
| vwap | float64 | 均价 |

共 17 年（2010-2026），~244 交易日/年，~4000 个 parquet 文件，~1400 万行。

### 导入流程

```bash
# Step 1: 解压并上传到 MinIO → s3://test/1d_price/YYYY/
uv run python -m quant.import_data upload /tmp/1d_price.zip

# Step 2: 从 MinIO 读取 parquet，写入 ArcticDB → s3://test/arcticdb/
uv run python -m quant.import_data arctic
```

注意：
- MinIO 必须先启动（`docker compose up -d`）
- 压缩包中的 `__MACOSX/` 和 `._*` 垃圾文件会自动过滤
- Step 2 耗时较长（约 15-30 分钟），使用 `write_batch`（每 200 个 symbol 一批）

## 配置

所有配置通过环境变量驱动，方便切换 S3 提供商：

```bash
# MinIO（默认，无需设置）
# S3_ENDPOINT=http://127.0.0.1:9000
# S3_ACCESS_KEY=minioadmin
# S3_SECRET_KEY=minioadmin
# S3_REGION=us-east-1

# 切换到 AWS S3
export S3_ENDPOINT=https://s3.us-west-2.amazonaws.com
export S3_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE
export S3_SECRET_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
export S3_REGION=us-west-2
```

可选环境变量：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `RAW_BUCKET` | `test` | 原始 parquet 文件的 MinIO bucket |
| `RAW_PREFIX` | `1d_price` | 原始文件的路径前缀 |
| `ARCTIC_BUCKET` | `test` | ArcticDB 的 MinIO bucket |
| `ARCTIC_PREFIX` | `arcticdb` | ArcticDB 的路径前缀 |
| `ARCTIC_LIBRARY` | `a_stock_daily` | ArcticDB 库名 |

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET | `/api/stocks?limit=50&offset=0` | 分页股票列表 |
| GET | `/api/stocks/{code}` | 单个股票全量日线 |
| GET | `/api/stocks/{code}?start_date=2024-01-01&end_date=2024-12-31` | 日期范围查询 |
| GET | `/api/search?q=000001` | 股票代码搜索（最多 20 条） |

## 前端

- **Dashboard** (`/`) — 搜索栏 + 分页表格，显示所有股票
- **Stock Detail** (`/stock/{code}`) — 价格走势图（K 线 + 成交量柱）+ 数据卡片 + 原始数据表
- Vite 开发服务器自动代理 `/api` 到后端 `:8000`

## 迁移到其他设备

### 1. 迁移代码

```bash
git clone <repo-url> quant && cd quant
```

### 2. 安装运行时依赖

在新设备上安装 Docker、Python 3.12、uv、Node.js 22、mc（见上方"环境要求"）。

### 3. 安装项目依赖

```bash
uv sync                            # Python 依赖
cd app/my-react-app && npm install && cd ..  # 前端依赖
```

### 4. 迁移数据

**方式 A：重新导入（推荐）**

将 `1d_price.zip` 复制到新设备的 `/tmp/` 下，然后：

```bash
docker compose up -d
uv run python -m quant.import_data upload /tmp/1d_price.zip
uv run python -m quant.import_data arctic
```

**方式 B：迁移 MinIO 数据（mc mirror）**

在旧设备上：
```bash
mc mirror local/test myminio-new/test
```

在新设备上启动 MinIO 后反向 mirror 即可。

### 5. 配置环境变量（如需切换 S3）

```bash
cp .env.example .env  # 如果有的话
# 或直接 export 环境变量
```

### 6. 启动验证

```bash
# 后端
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000 &

# 前端
cd app/my-react-app && npm run dev &

# 测试
uv run pytest tests/ -v
```

打开 `http://localhost:5173` 确认 Dashboard 正常加载。

## 开发

### 后端

```bash
uv sync                    # 同步依赖
uv add <package>           # 添加依赖
uv run pytest tests/ -v    # 运行测试
uv run python -m quant.import_data --help  # 导入工具
```

### 前端

在 `app/my-react-app/` 下执行：

```bash
npm run dev       # 开发服务器
npm run build     # 生产构建
npm run lint      # ESLint 检查
npx tsc -b --noEmit  # TypeScript 类型检查
```

### Git 规范

```bash
# 推荐 commit 前缀
feat:     # 新功能
fix:      # 修复
perf:     # 性能优化
test:     # 测试
chore:    # 杂项
```
