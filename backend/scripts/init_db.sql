-- =============================================
-- 梦溪智源平台 - 数据库初始化脚本
-- 版本: V1.0
-- 日期: 2026-05-08
-- 数据库: PostgreSQL 16
-- =============================================

-- 创建UUID扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 表结构创建
-- =============================================

-- 租户表
CREATE TABLE IF NOT EXISTS t_tenant (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,
    description VARCHAR(500),
    status SMALLINT NOT NULL DEFAULT 1,
    max_users INTEGER DEFAULT 100,
    expire_time TIMESTAMP,
    created_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

COMMENT ON TABLE t_tenant IS '租户表';
COMMENT ON COLUMN t_tenant.id IS '主键UUID';
COMMENT ON COLUMN t_tenant.name IS '租户名称';
COMMENT ON COLUMN t_tenant.code IS '租户编码';
COMMENT ON COLUMN t_tenant.description IS '租户描述';
COMMENT ON COLUMN t_tenant.status IS '状态：1-启用，0-禁用';
COMMENT ON COLUMN t_tenant.max_users IS '最大用户数配额';
COMMENT ON COLUMN t_tenant.expire_time IS '过期时间';
COMMENT ON COLUMN t_tenant.is_deleted IS '是否删除';

-- 用户表（tenant_id允许NULL，超级管理员为NULL）
CREATE TABLE IF NOT EXISTS t_user (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID,  -- 超级管理员为NULL，租户用户为租户ID
    username VARCHAR(50) NOT NULL,
    user_no VARCHAR(50),  -- 用户编号
    password VARCHAR(255) NOT NULL,
    real_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    avatar VARCHAR(255),
    status SMALLINT NOT NULL DEFAULT 1,
    force_change_password BOOLEAN NOT NULL DEFAULT TRUE,  -- 首次登录强制修改密码
    login_fail_count INTEGER NOT NULL DEFAULT 0,
    lock_until TIMESTAMP,
    last_login_at TIMESTAMP,
    last_login_ip VARCHAR(50),
    created_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_user_tenant FOREIGN KEY (tenant_id) REFERENCES t_tenant(id)
);

COMMENT ON TABLE t_user IS '用户表';
COMMENT ON COLUMN t_user.id IS '主键UUID';
COMMENT ON COLUMN t_user.tenant_id IS '租户ID（超级管理员为NULL）';
COMMENT ON COLUMN t_user.username IS '用户名';
COMMENT ON COLUMN t_user.user_no IS '用户编号';
COMMENT ON COLUMN t_user.password IS '密码哈希值';
COMMENT ON COLUMN t_user.real_name IS '姓名';
COMMENT ON COLUMN t_user.email IS '邮箱';
COMMENT ON COLUMN t_user.phone IS '手机号';
COMMENT ON COLUMN t_user.avatar IS '头像URL';
COMMENT ON COLUMN t_user.status IS '状态：1-启用，0-禁用';
COMMENT ON COLUMN t_user.force_change_password IS '首次登录强制修改密码';
COMMENT ON COLUMN t_user.login_fail_count IS '登录失败次数';
COMMENT ON COLUMN t_user.lock_until IS '锁定截止时间';
COMMENT ON COLUMN t_user.last_login_at IS '最后登录时间';
COMMENT ON COLUMN t_user.last_login_ip IS '最后登录IP';
COMMENT ON COLUMN t_user.is_deleted IS '是否删除';

-- 角色表（系统角色tenant_id为NULL）
CREATE TABLE IF NOT EXISTS t_role (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID,
    name VARCHAR(50) NOT NULL,
    code VARCHAR(50) NOT NULL,
    description VARCHAR(500),
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    status SMALLINT NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_role_tenant FOREIGN KEY (tenant_id) REFERENCES t_tenant(id)
);

COMMENT ON TABLE t_role IS '角色表';
COMMENT ON COLUMN t_role.id IS '主键UUID';
COMMENT ON COLUMN t_role.tenant_id IS '租户ID（系统角色为NULL）';
COMMENT ON COLUMN t_role.name IS '角色名称';
COMMENT ON COLUMN t_role.code IS '角色编码';
COMMENT ON COLUMN t_role.description IS '角色描述';
COMMENT ON COLUMN t_role.is_system IS '是否系统预置角色';
COMMENT ON COLUMN t_role.status IS '状态：1-启用，0-禁用';
COMMENT ON COLUMN t_role.is_deleted IS '是否删除';

-- 权限表
CREATE TABLE IF NOT EXISTS t_permission (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(100) NOT NULL UNIQUE,
    module VARCHAR(50) NOT NULL,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE t_permission IS '权限表';
COMMENT ON COLUMN t_permission.id IS '主键UUID';
COMMENT ON COLUMN t_permission.name IS '权限名称';
COMMENT ON COLUMN t_permission.code IS '权限编码';
COMMENT ON COLUMN t_permission.module IS '所属模块';
COMMENT ON COLUMN t_permission.resource IS '资源名称';
COMMENT ON COLUMN t_permission.action IS '操作类型';
COMMENT ON COLUMN t_permission.description IS '权限描述';

-- 用户角色关联表
CREATE TABLE IF NOT EXISTS t_user_role (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    role_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_role_user FOREIGN KEY (user_id) REFERENCES t_user(id),
    CONSTRAINT fk_user_role_role FOREIGN KEY (role_id) REFERENCES t_role(id),
    CONSTRAINT uk_user_role UNIQUE (user_id, role_id)
);

COMMENT ON TABLE t_user_role IS '用户角色关联表';
COMMENT ON COLUMN t_user_role.id IS '主键UUID';
COMMENT ON COLUMN t_user_role.user_id IS '用户ID';
COMMENT ON COLUMN t_user_role.role_id IS '角色ID';

-- 角色权限关联表
CREATE TABLE IF NOT EXISTS t_role_permission (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id UUID NOT NULL,
    permission_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_role_perm_role FOREIGN KEY (role_id) REFERENCES t_role(id),
    CONSTRAINT fk_role_perm_perm FOREIGN KEY (permission_id) REFERENCES t_permission(id),
    CONSTRAINT uk_role_perm UNIQUE (role_id, permission_id)
);

COMMENT ON TABLE t_role_permission IS '角色权限关联表';
COMMENT ON COLUMN t_role_permission.id IS '主键UUID';
COMMENT ON COLUMN t_role_permission.role_id IS '角色ID';
COMMENT ON COLUMN t_role_permission.permission_id IS '权限ID';

-- 工作空间表
CREATE TABLE IF NOT EXISTS t_workspace (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL,
    description VARCHAR(500),
    status SMALLINT NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_workspace_tenant FOREIGN KEY (tenant_id) REFERENCES t_tenant(id)
);

COMMENT ON TABLE t_workspace IS '工作空间表';
COMMENT ON COLUMN t_workspace.id IS '主键UUID';
COMMENT ON COLUMN t_workspace.tenant_id IS '所属租户ID';
COMMENT ON COLUMN t_workspace.name IS '工作空间名称';
COMMENT ON COLUMN t_workspace.code IS '工作空间编码';
COMMENT ON COLUMN t_workspace.description IS '工作空间描述';
COMMENT ON COLUMN t_workspace.status IS '状态：1-启用，0-禁用';
COMMENT ON COLUMN t_workspace.is_deleted IS '是否删除';

-- 用户工作空间关联表
CREATE TABLE IF NOT EXISTS t_user_workspace (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    workspace_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_workspace_user FOREIGN KEY (user_id) REFERENCES t_user(id),
    CONSTRAINT fk_user_workspace_workspace FOREIGN KEY (workspace_id) REFERENCES t_workspace(id),
    CONSTRAINT uk_user_workspace UNIQUE (user_id, workspace_id)
);

COMMENT ON TABLE t_user_workspace IS '用户工作空间关联表';
COMMENT ON COLUMN t_user_workspace.id IS '主键UUID';
COMMENT ON COLUMN t_user_workspace.user_id IS '用户ID';
COMMENT ON COLUMN t_user_workspace.workspace_id IS '工作空间ID';

-- =============================================
-- 索引创建
-- =============================================

-- 租户表索引
CREATE UNIQUE INDEX idx_tenant_code ON t_tenant(code);
CREATE INDEX idx_tenant_status ON t_tenant(status);
CREATE INDEX idx_tenant_name ON t_tenant(name);

-- 用户表索引（部分索引处理超级管理员）
CREATE INDEX idx_user_tenant ON t_user(tenant_id);
CREATE UNIQUE INDEX idx_user_username ON t_user(tenant_id, username) WHERE tenant_id IS NOT NULL;
CREATE UNIQUE INDEX idx_user_super_admin ON t_user(username) WHERE tenant_id IS NULL;
CREATE UNIQUE INDEX idx_user_user_no ON t_user(tenant_id, user_no) WHERE tenant_id IS NOT NULL AND user_no IS NOT NULL;
CREATE UNIQUE INDEX idx_user_email ON t_user(tenant_id, email) WHERE tenant_id IS NOT NULL AND email IS NOT NULL;
CREATE UNIQUE INDEX idx_user_phone ON t_user(tenant_id, phone) WHERE tenant_id IS NOT NULL AND phone IS NOT NULL;
CREATE INDEX idx_user_status ON t_user(status);

-- 角色表索引（部分索引）
CREATE INDEX idx_role_tenant ON t_role(tenant_id);
CREATE UNIQUE INDEX idx_role_code ON t_role(tenant_id, code) WHERE tenant_id IS NOT NULL;
CREATE UNIQUE INDEX idx_role_system_code ON t_role(code) WHERE tenant_id IS NULL;
CREATE INDEX idx_role_is_system ON t_role(is_system);

-- 用户角色关联表索引
CREATE INDEX idx_user_role_user ON t_user_role(user_id);
CREATE INDEX idx_user_role_role ON t_user_role(role_id);

-- 角色权限关联表索引
CREATE INDEX idx_role_perm_role ON t_role_permission(role_id);
CREATE INDEX idx_role_perm_perm ON t_role_permission(permission_id);

-- 工作空间表索引
CREATE INDEX idx_workspace_tenant ON t_workspace(tenant_id);
CREATE UNIQUE INDEX idx_workspace_code ON t_workspace(tenant_id, code) WHERE is_deleted = FALSE;
CREATE INDEX idx_workspace_status ON t_workspace(status);

-- 用户工作空间关联表索引
CREATE INDEX idx_user_workspace_user ON t_user_workspace(user_id);
CREATE INDEX idx_user_workspace_workspace ON t_user_workspace(workspace_id);

-- =============================================
-- 更新时间触发器
-- =============================================

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_tenant_update
    BEFORE UPDATE ON t_tenant
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trigger_user_update
    BEFORE UPDATE ON t_user
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE TRIGGER trigger_role_update
    BEFORE UPDATE ON t_role
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- =============================================
-- 初始化数据（使用UUID格式）
-- =============================================

-- 初始化权限数据（22个预置权限）
INSERT INTO t_permission (id, name, code, module, resource, action, description) VALUES
-- 租户管理权限（系统级）
('a0000001-0000-0000-0000-000000000001', '创建租户', 'tenant:create', 'tenant', 'tenant', 'create', '创建新租户（超级管理员）'),
('a0000001-0000-0000-0000-000000000002', '编辑租户', 'tenant:edit', 'tenant', 'tenant', 'edit', '编辑租户信息'),
('a0000001-0000-0000-0000-000000000003', '删除租户', 'tenant:delete', 'tenant', 'tenant', 'delete', '删除租户'),
('a0000001-0000-0000-0000-000000000004', '启用租户', 'tenant:enable', 'tenant', 'tenant', 'enable', '启用租户'),
('a0000001-0000-0000-0000-000000000005', '禁用租户', 'tenant:disable', 'tenant', 'tenant', 'disable', '禁用租户'),
-- 租户管理权限（租户级）
('a0000001-0000-0000-0000-000000000006', '查看租户信息', 'tenant:info:view', 'tenant', 'info', 'view', '查看当前租户信息'),
('a0000001-0000-0000-0000-000000000007', '编辑租户信息', 'tenant:info:edit', 'tenant', 'info', 'edit', '编辑当前租户信息'),
-- 用户管理权限
('a0000001-0000-0000-0000-000000000008', '查看用户列表', 'user:list:view', 'user', 'list', 'view', '查看租户内用户列表'),
('a0000001-0000-0000-0000-000000000009', '查看用户详情', 'user:detail:view', 'user', 'detail', 'view', '查看用户详细信息'),
('a0000001-0000-0000-0000-000000000010', '创建用户', 'user:create', 'user', 'user', 'create', '创建新用户'),
('a0000001-0000-0000-0000-000000000011', '编辑用户', 'user:edit', 'user', 'user', 'edit', '编辑用户信息'),
('a0000001-0000-0000-0000-000000000012', '删除用户', 'user:delete', 'user', 'user', 'delete', '删除用户'),
('a0000001-0000-0000-0000-000000000013', '启用用户', 'user:enable', 'user', 'user', 'enable', '启用用户'),
('a0000001-0000-0000-0000-000000000014', '禁用用户', 'user:disable', 'user', 'user', 'disable', '禁用用户'),
('a0000001-0000-0000-0000-000000000015', '重置密码', 'user:reset-password', 'user', 'password', 'reset', '重置用户密码'),
-- 角色管理权限
('a0000001-0000-0000-0000-000000000016', '查看角色列表', 'role:list:view', 'role', 'list', 'view', '查看角色列表'),
('a0000001-0000-0000-0000-000000000017', '查看角色详情', 'role:detail:view', 'role', 'detail', 'view', '查看角色详细信息'),
('a0000001-0000-0000-0000-000000000018', '创建角色', 'role:create', 'role', 'role', 'create', '创建新角色'),
('a0000001-0000-0000-0000-000000000019', '编辑角色', 'role:edit', 'role', 'role', 'edit', '编辑角色信息'),
('a0000001-0000-0000-0000-000000000020', '删除角色', 'role:delete', 'role', 'role', 'delete', '删除角色'),
('a0000001-0000-0000-0000-000000000021', '分配权限', 'role:assign-permission', 'role', 'permission', 'assign', '为角色分配权限'),
('a0000001-0000-0000-0000-000000000022', '分配角色', 'role:assign-user', 'role', 'user', 'assign', '为用户分配角色'),
-- 工作空间管理权限
('a0000001-0000-0000-0000-000000000023', '查看工作空间列表', 'workspace:list:view', 'workspace', 'list', 'view', '查看租户内工作空间列表'),
('a0000001-0000-0000-0000-000000000024', '查看工作空间详情', 'workspace:detail:view', 'workspace', 'detail', 'view', '查看工作空间详细信息'),
('a0000001-0000-0000-0000-000000000025', '创建工作空间', 'workspace:create', 'workspace', 'workspace', 'create', '创建新工作空间'),
('a0000001-0000-0000-0000-000000000026', '编辑工作空间', 'workspace:edit', 'workspace', 'workspace', 'edit', '编辑工作空间信息'),
('a0000001-0000-0000-0000-000000000027', '删除工作空间', 'workspace:delete', 'workspace', 'workspace', 'delete', '删除工作空间'),
('a0000001-0000-0000-0000-000000000028', '分配用户到工作空间', 'workspace:assign-user', 'workspace', 'user', 'assign', '为工作空间分配用户');

-- 初始化系统角色（3个预置角色）
INSERT INTO t_role (id, tenant_id, name, code, description, is_system, status) VALUES
('b0000001-0000-0000-0000-000000000001', NULL, '超级管理员', 'SUPER_ADMIN', '系统级管理员，跨租户管理所有数据', TRUE, 1),
('b0000001-0000-0000-0000-000000000002', NULL, '租户管理员', 'TENANT_ADMIN', '租户级管理员，管理本租户用户和角色', TRUE, 1),
('b0000001-0000-0000-0000-000000000003', NULL, '普通用户', 'TENANT_USER', '租户普通用户，基础查看权限', TRUE, 1);

-- 超级管理员拥有所有权限
INSERT INTO t_role_permission (id, role_id, permission_id)
SELECT uuid_generate_v4(), 'b0000001-0000-0000-0000-000000000001', id FROM t_permission;

-- 租户管理员权限（租户管理+用户管理+角色管理+工作空间管理）
-- 注意：租户管理员不能启用/禁用用户，此权限仅超级管理员拥有
INSERT INTO t_role_permission (id, role_id, permission_id)
SELECT uuid_generate_v4(), 'b0000001-0000-0000-0000-000000000002', id FROM t_permission
WHERE code IN (
    'tenant:info:view', 'tenant:info:edit',
    'user:list:view', 'user:detail:view', 'user:create', 'user:edit',
    'user:delete', 'user:reset-password',
    'role:list:view', 'role:detail:view', 'role:create', 'role:edit',
    'role:delete', 'role:assign-permission', 'role:assign-user',
    'workspace:list:view', 'workspace:detail:view', 'workspace:create',
    'workspace:edit', 'workspace:delete', 'workspace:assign-user'
);

-- 普通用户权限（仅查看）
INSERT INTO t_role_permission (id, role_id, permission_id)
SELECT uuid_generate_v4(), 'b0000001-0000-0000-0000-000000000003', id FROM t_permission
WHERE code IN ('tenant:info:view', 'user:list:view', 'role:list:view');

-- =============================================
-- 初始化超级管理员用户
-- 默认密码: Admin@123
-- bcrypt hash (cost=12): $2b$12$K9x...
-- 注意：实际部署时请修改此密码！
-- =============================================

INSERT INTO t_user (id, tenant_id, username, user_no, password, real_name, email, status, force_change_password) VALUES
('c0000001-0000-0000-0000-000000000001', NULL, 'admin', NULL,
'$2b$12$Tp5BbQz.TKNUA2gt7evWjeyRHbpc0Ub4GZmsAvT05dIqi9.pnpQz2',
'超级管理员', 'admin@mxws.local', 1, FALSE);

-- 为超级管理员分配角色
INSERT INTO t_user_role (id, user_id, role_id) VALUES
('d0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001');

-- =============================================
-- 完成
-- =============================================

-- 创建视图：用户权限视图
CREATE OR REPLACE VIEW v_user_permission AS
SELECT
    u.id AS user_id,
    u.tenant_id,
    u.username,
    u.real_name,
    r.id AS role_id,
    r.code AS role_code,
    r.name AS role_name,
    p.id AS permission_id,
    p.code AS permission_code,
    p.module,
    p.resource,
    p.action
FROM t_user u
JOIN t_user_role ur ON u.id = ur.user_id
JOIN t_role r ON ur.role_id = r.id
JOIN t_role_permission rp ON r.id = rp.role_id
JOIN t_permission p ON rp.permission_id = p.id
WHERE u.is_deleted = FALSE
  AND r.is_deleted = FALSE
  AND u.status = 1;

COMMENT ON VIEW v_user_permission IS '用户权限视图';

-- 创建视图：租户用户统计
CREATE OR REPLACE VIEW v_tenant_user_stats AS
SELECT
    t.id AS tenant_id,
    t.name AS tenant_name,
    t.code AS tenant_code,
    t.max_users,
    COUNT(u.id) AS current_users,
    COUNT(CASE WHEN u.status = 1 THEN 1 END) AS active_users
FROM t_tenant t
LEFT JOIN t_user u ON t.id = u.tenant_id AND u.is_deleted = FALSE
WHERE t.is_deleted = FALSE
GROUP BY t.id, t.name, t.code, t.max_users;

COMMENT ON VIEW v_tenant_user_stats IS '租户用户统计视图';