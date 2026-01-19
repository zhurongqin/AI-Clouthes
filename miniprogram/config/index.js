//存储命名空间（防止与其他小程序冲突）
export const STORAGE_NAMESPACE = 'love-clothes';
//存储key枚举（统一管理，避免写错）
export const STORAGE_KEYS={
  OPENID:'openid',
  TOKEN:'token',
  LOGIN_TIME:'login_time',
  USER_INFO:'user_info'
  //业务相关
}
// 默认过期时间（单位：ms）
export const STORAGE_EXPIRE = {
  TEMP: 10 * 60 * 1000, // 临时数据（10分钟）
  NORMAL: 24 * 60 * 60 * 1000, // 普通数据（1天）
  LONG: 7 * 24 * 60 * 60 * 1000 // 长期数据（7天）
};