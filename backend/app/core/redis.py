"""
Redis连接模块

提供Redis客户端连接和Token黑名单管理
"""

from typing import Optional
import redis.asyncio as redis

from app.core.config import settings


# Redis客户端
redis_client: Optional[redis.Redis] = None


async def init_redis():
    """初始化Redis连接"""
    global redis_client
    redis_client = redis.from_url(
        settings.REDIS_URL,
        encoding="utf-8",
        decode_responses=True,
    )


async def close_redis():
    """关闭Redis连接"""
    global redis_client
    if redis_client:
        await redis_client.close()


async def get_redis() -> redis.Redis:
    """获取Redis客户端"""
    global redis_client
    if redis_client is None:
        await init_redis()
    return redis_client


# Token黑名单Key前缀
TOKEN_BLACKLIST_PREFIX = "token_blacklist"


async def add_token_to_blacklist(user_id: str, jti: str, expire_seconds: int = 7200):
    """
    将Token加入黑名单

    Args:
        user_id: 用户ID
        jti: Token唯一标识
        expire_seconds: 黑名单过期时间（秒），默认与Token有效期相同
    """
    client = await get_redis()
    # 用户级黑名单（用于用户禁用、密码修改等场景）
    user_key = f"{TOKEN_BLACKLIST_PREFIX}:user:{user_id}"
    await client.setex(user_key, expire_seconds, "1")

    # Token级黑名单（用于登出场景）
    token_key = f"{TOKEN_BLACKLIST_PREFIX}:token:{jti}"
    await client.setex(token_key, expire_seconds, "1")


async def add_tenant_tokens_to_blacklist(tenant_id: str, expire_seconds: int = 7200):
    """
    将租户所有Token加入黑名单

    Args:
        tenant_id: 租户ID
        expire_seconds: 黑名单过期时间
    """
    client = await get_redis()
    tenant_key = f"{TOKEN_BLACKLIST_PREFIX}:tenant:{tenant_id}"
    await client.setex(tenant_key, expire_seconds, "1")


async def is_token_blacklisted(user_id: str, tenant_id: Optional[str], jti: str) -> bool:
    """
    检查Token是否在黑名单中

    Args:
        user_id: 用户ID
        tenant_id: 租户ID（可选）
        jti: Token唯一标识

    Returns:
        True表示Token已失效，False表示Token有效
        如果Redis不可用，返回False（容错处理）
    """
    try:
        client = await get_redis()

        # 检查用户黑名单
        user_key = f"{TOKEN_BLACKLIST_PREFIX}:user:{user_id}"
        if await client.exists(user_key):
            return True

        # 检查Token黑名单
        token_key = f"{TOKEN_BLACKLIST_PREFIX}:token:{jti}"
        if await client.exists(token_key):
            return True

        # 检查租户黑名单
        if tenant_id:
            tenant_key = f"{TOKEN_BLACKLIST_PREFIX}:tenant:{tenant_id}"
            if await client.exists(tenant_key):
                return True

        return False
    except Exception as e:
        # Redis不可用时，记录警告但允许请求继续
        import logging
        logging.warning(f"Redis check failed, allowing token: {e}")
        return False


async def clear_user_tokens_from_blacklist(user_id: str):
    """清除用户黑名单（用户启用时）"""
    client = await get_redis()
    user_key = f"{TOKEN_BLACKLIST_PREFIX}:user:{user_id}"
    await client.delete(user_key)


async def clear_tenant_tokens_from_blacklist(tenant_id: str):
    """清除租户黑名单（租户启用时）"""
    client = await get_redis()
    tenant_key = f"{TOKEN_BLACKLIST_PREFIX}:tenant:{tenant_id}"
    await client.delete(tenant_key)