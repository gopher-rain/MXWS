# 梦溪智源平台

企业级多租户语义本体建模与管理平台，支持租户管理、用户管理、角色权限控制、工作空间管理等功能。

## 功能特性

### 核心功能

| 功能模块 | 功能描述 |
|---------|---------|
| **租户管理** | 多租户创建、配置、状态管理、用户配置、菜单权限配置 |
| **用户管理** | 用户CRUD、认证登录、密码管理、强制修改密码、用户分配 |
| **角色权限** | RBAC权限模型、角色管理、权限分配 |
| **工作空间管理** | 工作空间创建、编辑、删除、用户分配 |
| **个人设置** | 个人信息编辑、密码修改、语言/主题切换 |

### 特色功能

- 🔐 **强制修改密码**：新用户和密码重置后首次登录必须修改密码
- 🏢 **租户菜单权限**：租户管理员可配置租户可访问的菜单
- 👥 **用户分配**：租户管理员可将已有用户添加到本租户
- 📋 **工作空间**：租户级资源分组，便于组织用户和项目
- 🌐 **多语言**：支持中文、英文切换
- 🎨 **主题切换**：支持浅色/深色主题

## 技术栈

### 后端

| 技术 | 版本 | 说明 |
|-----|------|------|
| Python | 3.10+ | 开发语言 |
| FastAPI | 0.110+ | 高性能异步Web框架 |
| SQLAlchemy | 2.0 | ORM框架 |
| PostgreSQL | 16 | 关系型数据库 |
| Redis | 7.x | 缓存、会话存储 |
| Alembic | - | 数据库迁移工具 |

### 前端

| 技术 | 版本 | 说明 |
|-----|------|------|
| React | 19.x | 前端框架 |
| TypeScript | 5.x | 类型安全 |
| HeroUI | v3 (Beta) | UI组件库 |
| Tailwind CSS | 4.x | CSS方案 |
| React Router | 7.x | 路由管理 |
| Vite | 6.x | 构建工具 |
| i18next | - | 国际化 |

## 项目结构

```
MXWS/
├── backend/                 # 后端代码
│   ├── app/
│   │   ├── api/            # API路由
│   │   ├── core/           # 核心配置
│   │   ├── models/         # 数据模型
│   │   ├── schemas/        # Pydantic模式
│   │   ├── services/       # 业务逻辑
│   │   └── main.py         # 入口文件
│   ├── alembic/            # 数据库迁移
│   │   └── versions/       # 迁移版本
│   ├── scripts/            # 脚本文件
│   └── requirements.txt
│
├── frontend/               # 前端代码
│   ├── src/
│   │   ├── api/           # API调用封装
│   │   ├── components/    # 公共组件
│   │   │   ├── common/    # 通用组件
│   │   │   ├── Layout/    # 布局组件
│   │   │   └ Toast/      # 提示组件
│   │   ├── context/       # Context上下文
│   │   ├── i18n/          # 国际化配置
│   │   ├── pages/         # 页面模块
│   │   │   ├── Tenant/    # 租户管理
│   │   │   ├── User/      # 用户管理
│   │   │   ├── Role/      # 角色权限
│   │   │   ├── Workspace/ # 工作空间
│   │   │   ├── Profile/   # 个人设置
│   │   │   ├── Login/     # 登录页
│   │   │   └ Home/       # 首页
│   │   ├── types/         # 类型定义
│   │   └ App.tsx         # 应用入口
│   │   └ globals.css     # 全局样式
│   └── package.json
│
├── docs/                   # 项目文档
│   ├── 01-项目概述.md
│   ├── 02-需求规格说明书.md
│   ├── 03-概要设计.md
│   ├── 04-详细设计.md
│   ├── 05-数据库设计.md
│   ├── 06-接口设计.md
│   ├── 07-前端设计.md
│   ├── 08-开发规范.md
│   ├── 09-测试方案.md
│   └── 10-部署方案.md
│
├── docker-compose.yml
└── README.md
```

## 快速开始

### 前置要求

- Python 3.10+
- Node.js 18+
- PostgreSQL 16
- Redis 7.x（可选）

### 后端启动

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
export DATABASE_URL="postgresql+asyncpg://mxws:password@localhost:5432/mxws_db"
export JWT_SECRET_KEY="your_secret_key_at_least_32_characters"

# 数据库迁移
alembic upgrade head

# 启动服务
python main.py
```

### 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

### 访问系统

- 前端地址：http://localhost:5173
- API文档：http://localhost:8000/docs
- 默认账号：admin / Admin@123

> 注意：首次登录需要修改密码

## API接口

### 认证模块

| 接口 | 方法 | 说明 |
|-----|------|------|
| `/api/v1/auth/login` | POST | 用户登录 |
| `/api/v1/auth/logout` | POST | 用户登出 |
| `/api/v1/auth/refresh` | POST | 刷新Token |
| `/api/v1/auth/permissions` | GET | 获取当前用户权限 |
| `/api/v1/auth/force-change-password` | PUT | 强制修改密码 |
| `/api/v1/auth/change-password` | PUT | 修改密码 |

### 租户模块

| 接口 | 方法 | 说明 |
|-----|------|------|
| `/api/v1/tenants` | GET/POST | 租户列表/创建 |
| `/api/v1/tenants/{id}` | GET/PUT/DELETE | 租户详情/更新/删除 |
| `/api/v1/tenants/{id}/users` | GET/PUT | 租户用户配置 |
| `/api/v1/tenants/{id}/roles` | GET | 租户角色列表 |

### 用户模块

| 接口 | 方法 | 说明 |
|-----|------|------|
| `/api/v1/users` | GET/POST | 用户列表/创建 |
| `/api/v1/users/{id}` | GET/PUT/DELETE | 用户详情/更新/删除 |
| `/api/v1/users/{id}/reset-password` | PUT | 重置密码 |
| `/api/v1/users/assign-to-tenant` | POST | 添加用户到租户 |
| `/api/v1/users/remove-from-tenant` | POST | 从租户移除用户 |

### 工作空间模块

| 接口 | 方法 | 说明 |
|-----|------|------|
| `/api/v1/workspaces` | GET/POST | 工作空间列表/创建 |
| `/api/v1/workspaces/{id}` | GET/PUT/DELETE | 详情/更新/删除 |
| `/api/v1/workspaces/{id}/users` | GET/PUT | 用户配置 |
| `/api/v1/workspaces/my` | GET | 我的工作空间 |

## 默认账号

| 角色 | 用户名 | 密码 | 说明 |
|-----|--------|------|------|
| 超级管理员 | admin | Admin@123 | 系统级管理员，跨租户管理 |

> 首次登录需要修改密码

## 文档

详细文档请查看 `docs/` 目录：

- [01-项目概述.md](docs/01-项目概述.md) - 项目背景、核心功能、技术架构
- [02-需求规格说明书.md](docs/02-需求规格说明书.md) - 功能需求、非功能需求
- [05-数据库设计.md](docs/05-数据库设计.md) - E-R图、表结构
- [06-接口设计.md](docs/06-接口设计.md) - API接口规范
- [07-前端设计.md](docs/07-前端设计.md) - 页面布局、模块架构

## 许可证

MIT License