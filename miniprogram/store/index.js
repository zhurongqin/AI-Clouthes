import { observable, action, computed, runInAction } from 'mobx-miniprogram'
import { getStorage, setStorage, STORAGE_KEYS, STORAGE_EXPIRE } from '../utils/storage'

// 用户认证仓库
class AuthStore {
  @observable openid = ''
  @observable userInfo = null
  @observable isLogin = false

  @action.bound
  async init() {
    // 从本地存储恢复数据
    const openid = getStorage(STORAGE_KEYS.OPENID)
    const userInfo = getStorage(STORAGE_KEYS.USER_INFO)
    
    if (openid && userInfo) {
      this.openid = openid
      this.userInfo = userInfo
      this.isLogin = true
    }
  }

  @action.bound
  async login(openid, userInfo) {
    this.openid = openid
    this.userInfo = userInfo
    this.isLogin = true
    
    // 持久化存储
    setStorage(STORAGE_KEYS.OPENID, openid, STORAGE_EXPIRE.LONG)
    setStorage(STORAGE_KEYS.USER_INFO, userInfo, STORAGE_EXPIRE.LONG)
  }

  @action.bound
  logout() {
    this.openid = ''
    this.userInfo = null
    this.isLogin = false
    
    // 清除本地存储
    wx.removeStorageSync(STORAGE_KEYS.OPENID)
    wx.removeStorageSync(STORAGE_KEYS.USER_INFO)
  }
}

// 衣物类型仓库
class ClothesTypeStore {
  @observable list = []
  @observable loading = false
  @observable error = null

  @computed get typeMap() {
    return this.list.reduce((map, item) => {
      map[item._id] = item.typeName
      return map
    }, {})
  }

  @action.bound
  async fetchClothesType(openid) {
    this.loading = true
    this.error = null
    
    try {
      const res = await wx.cloud.callFunction({
        name: 'crud-clothesType',
        data: {
          action: 'get',
          data: { openid }
        }
      })
      
      runInAction(() => {
        this.list = res.result?.data?.data || []
        this.loading = false
      })
    } catch (error) {
      runInAction(() => {
        this.error = error.message
        this.loading = false
      })
      throw error
    }
  }

  @action.bound
  async addClothesType(openid, typeName) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'crud-clothesType',
        data: {
          action: 'add',
          data: {
            id: Date.now().toString(),
            typeName,
            openid
          }
        }
      })
      
      runInAction(() => {
        // 乐观更新
        this.list.push({
          _id: Date.now().toString(),
          typeName,
          openid,
          createTime: new Date()
        })
      })
      
      return res
    } catch (error) {
      // 错误回滚
      runInAction(() => {
        this.error = error.message
      })
      throw error
    }
  }

  @action.bound
  async updateClothesType(id, typeName) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'crud-clothesType',
        data: {
          action: 'update',
          data: { id, typeName }
        }
      })
      
      runInAction(() => {
        // 乐观更新
        const index = this.list.findIndex(item => item._id === id)
        if (index !== -1) {
          this.list[index].typeName = typeName
        }
      })
      
      return res
    } catch (error) {
      // 错误回滚
      runInAction(() => {
        this.error = error.message
      })
      throw error
    }
  }

  @action.bound
  async deleteClothesType(id) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'crud-clothesType',
        data: {
          action: 'delete',
          data: { id }
        }
      })
      
      runInAction(() => {
        // 乐观更新
        this.list = this.list.filter(item => item._id !== id)
      })
      
      return res
    } catch (error) {
      // 错误回滚
      runInAction(() => {
        this.error = error.message
      })
      throw error
    }
  }
}

// 应用配置仓库
class ConfigStore {
  @observable seasons = ['春', '夏', '秋', '冬']
  @observable colors = ['红色', '蓝色', '绿色', '黑色', '白色', '黄色', '紫色', '粉色']
  
  @action.bound
  setSeasons(seasons) {
    this.seasons = seasons
  }
  
  @action.bound
  setColors(colors) {
    this.colors = colors
  }
}

// 会话状态仓库
class SessionStore {
  @observable currentClothes = null
  @observable editMode = false
  @observable selectedFilter = null
  
  @action.bound
  setCurrentClothes(clothes) {
    this.currentClothes = clothes
  }
  
  @action.bound
  setEditMode(editMode) {
    this.editMode = editMode
  }
  
  @action.bound
  setSelectedFilter(filter) {
    this.selectedFilter = filter
  }
  
  @action.bound
  clearSession() {
    this.currentClothes = null
    this.editMode = false
    this.selectedFilter = null
  }
}

// 导出组合仓库
const stores = {
  authStore: new AuthStore(),
  clothesTypeStore: new ClothesTypeStore(),
  configStore: new ConfigStore(),
  sessionStore: new SessionStore()
}

export default stores