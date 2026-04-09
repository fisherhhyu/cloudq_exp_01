# 腾讯云智能顾问(TSA)实验案例 — SH-WEB Tech Blog

基于真实运行的三层 Web 博客服务，通过故障注入与架构护航实战，验证腾讯云智能顾问(TSA) CloudQ 的架构评估、日志分析、云监控和护航保障能力。

## 项目简介

本项目是一个完整的技术博客平台，同时作为腾讯云智能顾问(TSA)的实验载体。通过在真实云上架构中注入故障、发起护航保障，验证 CloudQ 的智能运维能力。

项目包含：
- Node.js Express 博客应用（文章 + 演示文稿）
- 4 轮故障注入实验报告
- 架构护航实战案例
- 5 套 HTML 演示文稿（Neon Cyber 主题）
- 跳板机一键部署脚本

## 架构概览

```
用户 → CLB 负载均衡
         ↓ WRR 轮询
   ┌─────────────┐
   │ AS 伸缩组    │  竞价实例 x2（自动扩缩容）
   │ ┌─────────┐ │
   │ │ Nginx   │ │  反向代理 :80 → :3000
   │ │ Node.js │ │  Express 应用（无状态）
   │ └─────────┘ │
   └──────┬──────┘
          │
    ┌─────┼─────────────┐
    ↓     ↓             ↓
  Redis  TDSQL-C     COS
  缓存   Serverless  对象存储
  256MB  MySQL
```

| 组件 | 方案 | 说明 |
|------|------|------|
| CLB | 内网负载均衡 + EIP | 后端关联 AS 伸缩组 + 跳板机兜底 |
| CVM | 竞价实例 (AS) | 成本降低 60%-80%，自动替换不健康实例 |
| Nginx | 反向代理 | 静态资源缓存 7 天，转发动态请求到 Node.js |
| Node.js | Express 4.x | 无状态设计，环境变量配置 |
| 数据库 | TDSQL-C Serverless | 低负载自动暂停，按使用量计费 |
| 缓存 | Redis 256MB | 文章列表/详情缓存，TTL 5-10 分钟 |
| 静态资源 | COS 对象存储 | 公有读 + 防盗链，消除多实例同步问题 |
| 日志 | CLS 日志服务 | 覆盖 CLB/Nginx/应用/数据库全链路 |

## 项目结构

```
.
├── app.js              # Express 应用入口
├── config/
│   └── index.js        # 配置（环境变量覆盖，默认值已脱敏）
├── models/
│   └── article.js      # 文章模型（MySQL CRUD）
├── routes/
│   └── index.js        # 路由（首页/文章/爬虫/健康检查）
├── services/
│   ├── cache.js        # Redis 缓存封装
│   ├── crawler.js      # 文章爬虫
│   └── logger.js       # 日志服务
├── views/
│   ├── index.ejs       # 首页模板（文章/演示文稿 TAB 切换）
│   └── article.ejs     # 文章详情模板
├── public/
│   ├── css/style.css   # 样式
│   ├── images/         # 本地图片缓存
│   └── slides/         # HTML 演示文稿
│       ├── experiment-1.html  # 实验一：Redis 缓存层
│       ├── experiment-2.html  # 实验二：CDB 数据库层
│       ├── experiment-3.html  # 实验三：应用层
│       ├── experiment-4.html  # 实验四：Nginx 代理层
│       └── escort-guard.html  # 重保护航实战
├── startup.sh          # AS UserData 启动脚本
├── deploy.sh           # 一键部署脚本（示例，需自定义 IP）
├── .env.example        # 环境变量模板（已脱敏）
├── package.json
└── package-lock.json
```

## 快速开始

### 第一步：通过智能顾问云部署快速购买资源

推荐使用腾讯云智能顾问的**云部署**功能一键购买本架构所需的全部云资源（CVM、CLB、TDSQL-C、Redis、COS 等），避免手动逐个配置：

> [智能顾问云部署 — 快速创建云上架构](https://advisor.cloud.tencent.com/blog-detail/1990339781602672640)

云部署会自动完成 VPC 网络规划、安全组配置、资源关联等基础设施搭建，购买完成后即可获得一套可用的云上环境。

### 第二步：使用 CodeBuddy CLI 部署代码

资源就绪后，SSH 登录到云服务器，使用 [CodeBuddy CLI](https://cnb.cool/codebuddy/codebuddy-code) 在服务器上直接部署代码：

```bash
# 1. 在云服务器上安装 CodeBuddy CLI（如未安装）
# 参考：https://cnb.cool/codebuddy/codebuddy-code

# 2. 克隆项目
git clone https://github.com/fisherhhyu/cloudq_exp_01.git
cd cloudq_exp_01

# 3. 安装依赖
npm install --production

# 4. 配置环境变量（填入云部署创建的资源地址）
cp .env.example .env
# 编辑 .env，填入 TDSQL-C 地址、Redis 地址、COS 配置等
# 这些信息可在云部署完成后的资源详情中获取

# 5. 初始化数据库
# 创建 tech_blog 数据库和 articles 表（参考 models/article.js）

# 6. 启动服务
node app.js
# 或使用 systemd 管理（参考 startup.sh）
```

使用 CodeBuddy CLI，你还可以直接在服务器上完成代码修改、故障注入实验、CloudQ 查询等操作，无需在本地和服务器之间来回切换。

### 环境变量

| 变量 | 说明 | 必填 |
|------|------|------|
| `DB_HOST` | MySQL 地址 | 是 |
| `DB_PORT` | MySQL 端口 | 否（默认 3306） |
| `DB_USER` | 数据库用户 | 是 |
| `DB_PASS` | 数据库密码 | 是 |
| `DB_NAME` | 数据库名 | 否（默认 tech_blog） |
| `REDIS_HOST` | Redis 地址 | 是 |
| `REDIS_PORT` | Redis 端口 | 否（默认 6379） |
| `COS_SECRET_ID` | 腾讯云 SecretId | 图片存 COS 时需要 |
| `COS_SECRET_KEY` | 腾讯云 SecretKey | 图片存 COS 时需要 |
| `COS_BUCKET` | COS 存储桶名称 | 图片存 COS 时需要 |
| `COS_REGION` | COS 地域 | 图片存 COS 时需要 |
| `APP_PORT` | 应用监听端口 | 否（默认 3000） |

## API 端点

| 路径 | 方法 | 说明 |
|------|------|------|
| `/` | GET | 文章列表页（分页，缓存 300s） |
| `/article/:id` | GET | 文章详情页（缓存 600s） |
| `/health` | GET | 健康检查（CLB 探测用） |
| `/api/crawl` | GET | 手动触发爬虫 |

## CloudQ 实验案例

### 故障注入实验

在真实运行的架构中，依次注入 4 种不同层次的故障，验证智能顾问 CloudQ 的故障检测与定位能力：

| 实验 | 故障层 | 注入方式 | 检测维度 |
|------|--------|---------|---------|
| 实验一 | Redis 缓存层 | 连接地址错误 | 架构评估 + CLS 日志 |
| 实验二 | MySQL 数据库层 | 无限制全表查询 | 架构评估 + CLS 日志 |
| 实验三 | Node.js 应用层 | 事件循环阻塞 | 架构评估 + CLS 日志 |
| 实验四 | Nginx 代理层 | upstream 端口错误 | 架构评估 + CLS 日志 + 云监控 |

### 架构护航实战

基于 CloudQ 的护航能力，完成从发起护航、巡检报告、在线协作到护航总结的全流程实战：

- **护航前**：一句话发起，架构图自动关联全部资源
- **护航中**：实时获取巡检报告，架构图在线协作
- **护航后**：一键生成总结，待治理项自动同步

## 演示文稿

每个实验案例和护航实战配有 HTML 演示文稿（Neon Cyber 主题），位于 `public/slides/` 目录：

| 演示文稿 | 内容 | 幻灯片数 |
|---------|------|---------|
| experiment-1.html | Redis 缓存层连接故障 | 13 |
| experiment-2.html | CDB 数据库层慢查询 | 13 |
| experiment-3.html | 应用层事件循环阻塞 | 13 |
| experiment-4.html | Nginx 反向代理配置故障 | 13 |
| escort-guard.html | 重保护航实战 | 13 |

**演示文稿特性：**
- 零依赖单 HTML 文件，浏览器直接打开
- CloudQ 查询/分析内容以企业微信对话框形式展示
- 架构图支持点击放大查看（Lightbox）
- 键盘导航、触摸滑动、进度条、导航点
- 响应式布局，支持 `prefers-reduced-motion`

## 部署方式

### 单机部署

```bash
cp .env.example .env
# 编辑 .env 填入配置
npm install --production
node app.js
```

### 跳板机 + 竞价实例部署

```bash
# 编辑 deploy.sh 中的 KNOWN_INSTANCE_IPS 为实际实例 IP
# 然后一键部署到所有实例
./deploy.sh

# 或指定目标 IP
./deploy.sh 192.168.1.10 192.168.1.11
```

`deploy.sh` 会自动：
1. rsync 同步代码到本地和远程实例
2. 重启 tech-blog 服务
3. 执行健康检查验证

## 架构演进

```
v1 (初始)               → v2 (优化后)
──────────────────────────────────────
CDB 包年包月             → TDSQL-C Serverless
CVM 包年包月 x2          → 竞价实例 + AS 弹性伸缩
本地磁盘存图片           → COS 对象存储
有状态应用               → 无状态 + 环境变量
手动同步代码             → GitHub + 一键部署
月成本 ~580 元           → ~90-190 元 (节省 67%-84%)
```

## 相关链接

- [腾讯云智能顾问(TSA)](https://cloud.tencent.com/product/advisor) — 架构评估、护航保障、风险巡检
- [智能顾问云部署](https://advisor.cloud.tencent.com/blog-detail/1990339781602672640) — 一键购买本架构所需云资源
- [CodeBuddy CLI](https://cnb.cool/codebuddy/codebuddy-code) — 在云服务器上直接开发和部署

## 许可

本项目仅供学习和参考使用。
