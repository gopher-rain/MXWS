-- 查找并清理 t_user_role 表中的脏数据
-- 问题：一个用户在同一个租户下应该只有一个角色，但存在多条记录

-- ============================================
-- 第一步：查找脏数据（同一用户在同一租户下有多条 UserRole 记录）
-- ============================================

-- 查看有哪些用户在哪些租户下有多条角色记录
SELECT
    ur.user_id,
    ur.tenant_id,
    u.username,
    u.real_name,
    t.name as tenant_name,
    COUNT(*) as role_count,
    STRING_AGG(r.code, ', ') as roles
FROM t_user_role ur
JOIN t_user u ON ur.user_id = u.id
JOIN t_tenant t ON ur.tenant_id = t.id
JOIN t_role r ON ur.role_id = r.id
WHERE ur.tenant_id IS NOT NULL
GROUP BY ur.user_id, ur.tenant_id, u.username, u.real_name, t.name
HAVING COUNT(*) > 1
ORDER BY ur.user_id, ur.tenant_id;

-- ============================================
-- 第二步：清理脏数据（保留最新的一条记录）
-- ============================================

-- 方法一：手动删除（先查看要删除的记录）
-- 查看要删除的记录（保留 created_at 最大的一条）
SELECT
    ur.id,
    ur.user_id,
    ur.tenant_id,
    ur.role_id,
    r.code as role_code,
    ur.created_at
FROM t_user_role ur
JOIN t_role r ON ur.role_id = r.id
WHERE ur.tenant_id IS NOT NULL
  AND ur.id NOT IN (
    -- 保留每组 (user_id, tenant_id) 中 created_at 最大的一条
    SELECT DISTINCT ON (ur2.user_id, ur2.tenant_id) ur2.id
    FROM t_user_role ur2
    WHERE ur2.tenant_id IS NOT NULL
    ORDER BY ur2.user_id, ur2.tenant_id, ur2.created_at DESC
  )
ORDER BY ur.user_id, ur.tenant_id, ur.created_at;

-- 方法二：执行删除（谨慎操作！）
-- 删除多余的记录，保留每组中 created_at 最新的一条
DELETE FROM t_user_role
WHERE tenant_id IS NOT NULL
  AND id NOT IN (
    SELECT DISTINCT ON (user_id, tenant_id) id
    FROM t_user_role
    WHERE tenant_id IS NOT NULL
    ORDER BY user_id, tenant_id, created_at DESC
  );

-- ============================================
-- 第三步：验证清理结果
-- ============================================

-- 再次检查是否还有脏数据
SELECT
    ur.user_id,
    ur.tenant_id,
    COUNT(*) as role_count
FROM t_user_role ur
WHERE ur.tenant_id IS NOT NULL
GROUP BY ur.user_id, ur.tenant_id
HAVING COUNT(*) > 1;

-- 如果返回空结果，说明清理成功