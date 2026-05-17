-- 检查并补充 TENANT_ADMIN 角色缺少的权限
-- TENANT_ADMIN 角色 ID: b0000001-0000-0000-0000-000000000002

-- 查看当前 TENANT_ADMIN 拥有的权限
SELECT p.code, p.name
FROM t_permission p
JOIN t_role_permission rp ON p.id = rp.permission_id
WHERE rp.role_id = 'b0000001-0000-0000-0000-000000000002'
ORDER BY p.code;

-- 查看 user:enable 和 user:disable 权限是否存在
SELECT id, code, name FROM t_permission
WHERE code IN ('user:enable', 'user:disable');

-- 添加缺少的 user:enable 和 user:disable 权限（如果不存在）
INSERT INTO t_role_permission (id, role_id, permission_id)
SELECT uuid_generate_v4(), 'b0000001-0000-0000-0000-000000000002', id
FROM t_permission
WHERE code IN ('user:enable', 'user:disable')
AND id NOT IN (
    SELECT permission_id FROM t_role_permission
    WHERE role_id = 'b0000001-0000-0000-0000-000000000002'
);

-- 验证添加后的权限
SELECT p.code, p.name
FROM t_permission p
JOIN t_role_permission rp ON p.id = rp.permission_id
WHERE rp.role_id = 'b0000001-0000-0000-0000-000000000002'
AND p.code LIKE 'user:%'
ORDER BY p.code;