-- =============================================
-- 梦溪智源平台 - 数据恢复脚本
-- 仅恢复基础数据（权限、角色、超级管理员）
-- =============================================

-- 先清理可能存在的数据（谨慎操作）
DELETE FROM t_user_role WHERE user_id = 'c0000001-0000-0000-0000-000000000001';
DELETE FROM t_role_permission WHERE role_id IN ('b0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000003');
DELETE FROM t_user WHERE id = 'c0000001-0000-0000-0000-000000000001';
DELETE FROM t_role WHERE id IN ('b0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000003');
DELETE FROM t_permission WHERE id LIKE 'a0000001-0000-0000-0000-0000000000%';

-- =============================================
-- 恢复权限数据（28个预置权限）
-- =============================================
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

-- =============================================
-- 恢复系统角色（3个预置角色）
-- =============================================
INSERT INTO t_role (id, tenant_id, name, code, description, is_system, status) VALUES
('b0000001-0000-0000-0000-000000000001', NULL, '超级管理员', 'SUPER_ADMIN', '系统级管理员，跨租户管理所有数据', TRUE, 1),
('b0000001-0000-0000-0000-000000000002', NULL, '租户管理员', 'TENANT_ADMIN', '租户级管理员，管理本租户用户和角色', TRUE, 1),
('b0000001-0000-0000-0000-000000000003', NULL, '普通用户', 'TENANT_USER', '租户普通用户，基础查看权限', TRUE, 1);

-- =============================================
-- 恢复角色权限关联
-- =============================================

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

-- 普通用户权限
INSERT INTO t_role_permission (id, role_id, permission_id)
SELECT uuid_generate_v4(), 'b0000001-0000-0000-0000-000000000003', id FROM t_permission
WHERE code IN ('tenant:info:view', 'user:list:view', 'role:list:view');

-- =============================================
-- 恢复超级管理员用户
-- 默认密码: Admin@123
-- =============================================
INSERT INTO t_user (id, tenant_id, username, user_no, password, real_name, email, status, force_change_password) VALUES
('c0000001-0000-0000-0000-000000000001', NULL, 'admin', NULL,
'$2b$12$Tp5BbQz.TKNUA2gt7evWjeyRHbpc0Ub4GZmsAvT05dIqi9.pnpQz2',
'超级管理员', 'admin@mxws.local', 1, FALSE);

-- 为超级管理员分配角色
INSERT INTO t_user_role (id, user_id, role_id) VALUES
('d0000001-0000-0000-0000-000000000001', 'c0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001');

-- =============================================
-- 完成 - 验证数据
-- =============================================
SELECT '权限数据:' as type, COUNT(*) as count FROM t_permission;
SELECT '角色数据:' as type, COUNT(*) as count FROM t_role;
SELECT '用户数据:' as type, COUNT(*) as count FROM t_user WHERE username = 'admin';
SELECT '角色权限:' as type, COUNT(*) as count FROM t_role_permission;
SELECT '用户角色:' as type, COUNT(*) as count FROM t_user_role;