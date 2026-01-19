// app.js
import { slientLogin } from './utils/auth'
import { userInfo } from './utils/userInfo'
import stores from './store/index'

App({
  // 全局仓库
  stores,
  
  userInfoPromise: null,
  
  async onLaunch() {
    try {
      if (!wx.cloud) {
        console.log('请使用2.2.3及以上基础库以使用云能力')
      } else {
        wx.cloud.init({ env: 'cloud1-3gandm3x67b63e0c' })
      }
      
      // 初始化全局仓库
      await stores.authStore.init()
      
      // 如果已登录，预加载核心数据
      if (stores.authStore.isLogin) {
        await stores.clothesTypeStore.fetchClothesType(stores.authStore.openid)
      }
      
      // 初始化用户信息获取Promise
      this.userInfoPromise = this.fetchUserInfo()
    } catch (err) {
      console.log('小程序初始化失败', err)
    }
  },
  
  async fetchUserInfo() {
    try {
      let openid = stores.authStore.openid
      
      if (!openid) {
        wx.showLoading({ title: '登录中...' })
        openid = await slientLogin()
      }
      
      let user_info = stores.authStore.userInfo
      
      if (!user_info) {
        const resUserInfo = await userInfo(openid)
        
        if (resUserInfo.data) {
          await stores.authStore.login(openid, resUserInfo.data)
          user_info = resUserInfo.data
        } else {
          const defaultUser = {
            nickname: '临时用户',
            avatarUrl: '/miniprogram/images/icons/avataroutlogin.png'
          }
          await stores.authStore.login(openid, defaultUser)
          user_info = defaultUser
        }
      }
      
      // 登录成功后加载核心数据
      await stores.clothesTypeStore.fetchClothesType(openid)
      
      wx.hideLoading()
      return user_info
    } catch (error) {
      wx.hideLoading()
      console.error('获取用户信息失败:', error)
      throw error
    }
  }
})