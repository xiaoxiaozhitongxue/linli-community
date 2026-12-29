-- 001: 支持邮箱 + 密码注册/登录，同时保留已有手机号账号及其关联数据。
-- D1 执行：wrangler d1 execute linli-community-db --remote --file=./database/migrations/001_email_auth.sql
-- 全新数据库直接执行 database/schema.sql 即可，无需运行本迁移。
--
-- 只做增量变更，不重建 users 父表：其他表通过外键引用 users，重建会受 D1 的外键检查限制。
-- 旧表 phone 保持 NOT NULL；邮箱账号由应用层写入 'email:<userId>' 内部占位值，
-- 对外响应通过 publicPhone() 返回 null，不会暴露占位值。
ALTER TABLE users ADD COLUMN email TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uidx_users_email ON users(lower(email)) WHERE email IS NOT NULL;
