import {STORAGE_NAMESPACE,STORAGE_KEYS,STORAGE_EXPIRE} from '../config/index'

const getFullKey = (key) => `${STORAGE_NAMESPACE}${key}`
//加解密方法(待研究？)


//设置本地存储@needEncrypt是否加密
    export const setStorage = (key,value,expire,needEncrypt = false)=>{
      try{
        const fullKey = getFullKey(key)
        const wrapData ={
          value:needEncrypt ? '暂无加密工具' : value,
          expire:Date.now()+expire,
          createTime:Date.now()
        };
        wx.setStorageSync(fullKey,JSON.stringify(wrapData));
      }catch(error){
        console.log(`设置本地存${key}储失败`,error);
      }
    }
    //获取本地存储
    export const getStorage = (key)=>{
      try {
        const fullKey = getFullKey(key);
        // console.log('内存查询名称',fullKey);
        const wrapDataStr = wx.getStorageSync(fullKey);
        if(!wrapDataStr){return null}
        const wrapData = JSON.parse(wrapDataStr);
        //校验是否过期
        if(wrapData.expire<Date.now()){
          removeStorage(key);//自动清理过期数据
          return null
        }
        //如果有加密组件，就解密
        //没有解密就直接返回数据
        return wrapData.value
      }catch(error){console.log(`获取本地存储${key}失败`,error);return null}
    }

    //删除指定存储数据
    export const removeStorage = (key)=>{
      try{
        const fullKey = getFullKey(key);
        wx.removeStorageSync(fullKey);
      }catch(error){
        console.log(`删除本地存储${key}失败`,error);
      }
    }
    //清空所有存储（仅退出登录/重置时使用）
    export const clearAllStorage = ()=>{
      try {
        //仅清楚当前小程序命名的空间数据，请别直接清楚所有本地存储
        Object.values(STORAGE_KEYS).forEach(key=>{
          removeStorage(key)
        })
      }catch(error){
        console.log('清空所有本地存储失败',error);
      }
    }

    //批量获取存储（如同时获得oppenid+token）
    export const getStorageBatch = (keys)=>{
      const result = {}
      keys.forEach(key =>{result[key] = getStorage(key)})
      return result
    }
    // 导出枚举（方便调用方使用）
    export { STORAGE_KEYS, STORAGE_EXPIRE };
