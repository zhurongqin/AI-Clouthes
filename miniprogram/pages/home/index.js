// pages/home/index.js
import {getStorage,setStorage,removeStorage,clearAllStorage} from '../../utils/storage'
import {STORAGE_EXPIRE}from '../../config/index'
import {getWeatherIcon}from '../../utils/weatherHelp'
import {getDateTag,isCrossDay}from '../../utils/date'
Page({

  /**
   * 页面的初始数据
   */
  data: {
    userInfo:{
      userName:'临时用户',
      avatarUrl:'/miniprogram/images/icons/avataroutlogin.png',
      openid:''
    },
    weatherData:{
      cityName:'位置获取失败',
      weather:'--',
      temperature:'--',
      humidity:'--',
      windpower:'--',
      weather_path:'/images/weather/other.png'
    },
    // AI推荐数据
    recommendations: [
      {
        id: 1,
        name: '温暖冬日搭配',
        description: '适合今日气温，保暖又时尚',
        image: 'https://img.yzcdn.cn/vant/cat.jpeg',
        tag: '推荐',
        tags: ['保暖', '休闲', '舒适']
      },
      {
        id: 2,
        name: '清新通勤风',
        description: '简约大方，适合日常通勤',
        image: 'https://img.yzcdn.cn/vant/cat.jpeg',
        tag: '热门',
        tags: ['简约', '通勤', '百搭']
      }
    ]
  },

  // 优化的跳转工具函数，支持延迟和过渡动画
  jumpTo(url, type = 'navigateTo', options = {}) {
    const { delay = 0 } = options;
    
    // 延迟执行跳转，使过渡更平滑
    setTimeout(() => {
      switch (type) {
        case 'navigateTo':
          wx.navigateTo({ 
            url,
            animationType: 'pop-in',
            animationDuration: 300
          });
          break;
        case 'switchTab':
          wx.switchTab({ url });
          break;
        case 'redirectTo':
          wx.redirectTo({ 
            url,
            animationType: 'pop-in',
            animationDuration: 300
          });
          break;
        case 'reLaunch':
          wx.reLaunch({ 
            url,
            animationType: 'pop-in',
            animationDuration: 300
          });
          break;
      }
    }, delay);
  },

async getFuzzyLocation(){
  try{
    const resLocation= await new Promise((resolve,reject)=>{
      wx.getFuzzyLocation({
        type: 'wgs84',
        success: (res) => {
          // console.log('获取定位成功',res);
          resolve(res)
        },
        fail: (err) => {
          console.log('获取定位失败',err);
          reject(err)
        }
      })
    })
    // const res = await wx.getFuzzyLocation({type: 'wgs84'})注意：该原生接口不支持promise
    // console.log('位置信息赋值成功:', resLocation);
    const {latitude,longitude}=resLocation
    const locationData = {
      latitude:latitude.toFixed(6),
      longitude:longitude.toFixed(6)}
    return await this.getWeather(locationData)
  }catch(err){
    wx.showToast({title:'定位获取失败',icon:'none'})
    console.error('获取位置失败:', err);
    throw err
  }
},
toEditor(){
  this.jumpTo('/pages/editor/index', 'navigateTo', { delay: 100 });
},
// 后台获取天气事件
async getWeather(locationData){
  try{
    const res = await wx.cloud.callFunction({
      name:'getWeather',
      data:locationData,
    });
    if(res.result.code!==200){wx.showToast({title:'获取天气信息失败',icon:'none'})}
    const cityName = res.result.data.cityWeather.lives[0].province+res.result.data.cityWeather.lives[0].city
    const {weather,temperature,humidity,windpower} = res.result.data.cityWeather.lives[0]
    const weather_path = getWeatherIcon(weather)
    const catchDate = getDateTag()
    // console.log(cityName,weather,temperature,humidity,windpower,weather_path);
    const newWeatherData = {cityName,weather,temperature,humidity,windpower,weather_path,catchDate}
    return  newWeatherData
  }catch(err){
    console.log('获取天气信息失败',err);
    throw err
  }
},
//获取本地天气缓存
async getLocalWeather(){
  const weatherData = getStorage('weather_data');

  if(weatherData){
    // 如果有数据直接使用
    console.log('本地天气调用');
     this.setData({weatherData:weatherData})
     wx.hideLoading()
     return
  }
  try{
    const newWeatherData = await this.getFuzzyLocation()
    setStorage('weather_data',newWeatherData,STORAGE_EXPIRE.NORMAL)
    this.setData({weatherData:newWeatherData})
    wx.hideLoading()
    // console.log('天气信息:', newWeatherData);
  }catch(err){
    console.error('获取天气失败:', err);
  }
  
},
//清除缓存中跨天的天气数据
clearWeatherStorage(){
  const weatherData =getStorage('weather_data')
  console.log(weatherData);
  if(weatherData){
    if(isCrossDay(weatherData.catchDate)){
      removeStorage('weather_data')
    }else{
      console.log('未跨天，不做处理');
    }
  }
  console.log('本地没有天气数据');
},
//判断定位是否授权
async initLocation (){
  try{
    const res = await wx.getSetting()
    if(!res.authSetting['scope.userFuzzyLocation']){
      await wx.authorize({ scope: 'scope.userFuzzyLocation'})
    }
    wx.showLoading({title:'定位天气获取中...'})
    this.getLocalWeather()
  }catch(err){
    console.log('初始化定位失败',err);
  }
},
toMyClothes(){
  this.jumpTo('/pages/myClothes/index', 'switchTab', { delay: 150 });
},

// 刷新推荐
refreshRecommendations() {
  wx.showToast({
    title: '正在为您生成新推荐...',
    icon: 'loading',
    duration: 2000
  });
  // 这里可以调用AI接口刷新推荐
  setTimeout(() => {
    wx.showToast({
      title: '已更新推荐',
      icon: 'success',
      duration: 1500
    });
  }, 2000);
},

// 跳转到添加衣物页面
toAddClothes() {
  this.jumpTo('/pages/addClothes/index', 'navigateTo', { delay: 100 });
},


  /**
   * 生命周期函数--监听页面加载
   */
 async onLoad(options) {
    this.clearWeatherStorage()
    this.initLocation()
    // 获取用户信息  采用promise方案
    const app = getApp()
    const openid = getStorage('openid');
    console.log('获取本地openid,设置userinfo:openid'); 
    this.setData({
      userInfo:{openid:openid}
    })   
    try {
      // console.log('获取用户信息');
      const  userInfo = await app.userInfoPromise
      // console.log('获取用户信息成功',userInfo);
     this.setData({
       userInfo:{
         ...this.data.userInfo,
         userName: userInfo.nickname || '临时用户',  // 2. 设置新值
         avatarUrl: userInfo.avatarUrl || '/miniprogram/images/icons/avataroutlogin.png'  // 3. 设置新值
       }
     })
    }catch(err){
      console.log('获取用户信息失败',err);
      //兜底
      this.setData({
        userInfo:{
          ...this.data.userInfo,
          userName:  '临时用户', 
          avatarUrl: '/miniprogram/images/icons/avataroutlogin.png'  
        }
      })
    }
 
   
   
   
  },


  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})