-- =============================================
-- MXWS Database Cleanup Script
-- Clean orphan data and references to deleted records
-- =============================================

BEGIN;

-- =============================================
-- 1. Clean roles referencing deleted tenants
-- =============================================
-- Show roles to be deleted
SELECT 'Roles referencing deleted tenants (to be cleaned):' as info;
SELECT r.id, r.name, r.code, r.tenant_id FROM t_role r
WHERE r.tenant_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM t_tenant t WHERE t.id = r.tenant_id AND t.is_deleted = FALSE)
AND r.is_deleted = FALSE;

-- Delete role_permissions for orphan roles
DELETE FROM t_role_permission
WHERE role_id IN (
    SELECT r.id FROM t_role r
    WHERE r.tenant_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM t_tenant t WHERE t.id = r.tenant_id AND t.is_deleted = FALSE)
);

-- Delete user_roles for orphan roles
DELETE FROM t_user_role
WHERE role_id IN (
    SELECT r.id FROM t_role r
    WHERE r.tenant_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM t_tenant t WHERE t.id = r.tenant_id AND t.is_deleted = FALSE)
);

-- Soft delete orphan roles (mark as deleted instead of hard delete)
UPDATE t_role SET is_deleted = TRUE
WHERE tenant_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM t_tenant t WHERE t.id = t_role.tenant_id AND t.is_deleted = FALSE)
AND is_deleted = FALSE;

-- =============================================
-- 2. Clean user_roles referencing deleted users
-- =============================================
DELETE FROM t_user_role WHERE user_id IN (
    SELECT id FROM t_user WHERE is_deleted = TRUE
);

-- =============================================
-- 3. Clean user_roles referencing deleted roles
-- =============================================
DELETE FROM t_user_role WHERE role_id IN (
    SELECT id FROM t_role WHERE is_deleted = TRUE
);

-- =============================================
-- 4. Clean role_permissions referencing deleted roles
-- =============================================
DELETE FROM t_role_permission WHERE role_id IN (
    SELECT id FROM t_role WHERE is_deleted = TRUE
);

-- =============================================
-- 5. Clean user_tenant referencing deleted users
-- =============================================
DELETE FROM t_user_tenant WHERE user_id IN (
    SELECT id FROM t_user WHERE is_deleted = TRUE
);

-- =============================================
-- 6. Clean user_tenant referencing deleted tenants
-- =============================================
DELETE FROM t_user_tenant WHERE tenant_id IN (
    SELECT id FROM t_tenant WHERE is_deleted = TRUE
);

-- =============================================
-- 7. Clean orphan user_roles (tenant_id referencing deleted tenant)
-- =============================================
DELETE FROM t_user_role WHERE tenant_id IN (
    SELECT id FROM t_tenant WHERE is_deleted = TRUE
);

-- =============================================
-- Verification
-- =============================================
SELECT '=== Cleanup Results ===' as header;

SELECT 'Active tenants' as item, COUNT(*) as count FROM t_tenant WHERE is_deleted = FALSE;
SELECT 'Deleted tenants' as item, COUNT(*) as count FROM t_tenant WHERE is_deleted = TRUE;

SELECT 'Active users' as item, COUNT(*) as count FROM t_user WHERE is_deleted = FALSE;
SELECT 'Deleted users' as item, COUNT(*) as count FROM t_user WHERE is_deleted = TRUE;

SELECT 'Active roles' as item, COUNT(*) as count FROM t_role WHERE is_deleted = FALSE;
SELECT 'Deleted roles' as item, COUNT(*) as count FROM t_role WHERE is_deleted = TRUE;

SELECT 'User roles' as item, COUNT(*) as count FROM t_user_role;
SELECT 'Role permissions' as item, COUNT(*) as count FROM t_role_permission;
SELECT 'User tenants' as item, COUNT(*) as count FROM t_user_tenant;

-- Check for remaining issues
SELECT 'Remaining orphan roles' as item, COUNT(*) as count FROM t_role r
WHERE r.tenant_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM t_tenant t WHERE t.id = r.tenant_id AND t.is_deleted = FALSE)
AND r.is_deleted = FALSE;

COMMIT;

SELECT '=== Cleanup completed ===' as status;