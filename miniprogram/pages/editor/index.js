// pages/editor/index.js
import {getStorage} from '../../utils/storage';
const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'
Page({
 
  /**
   * 页面的初始数据
   */
  data: {
    avatarUrl: defaultAvatarUrl,
    nickname: '',//输入时候昵称
    finalNikename:'',
    openid:''
  },
  handleNikeName(e){
    console.log(e.detail.value);
    this.setData({
      nickname: e.detail.value
    })
  },
  onChooseAvatar(e) {
    console.log(e.detail);
    const { avatarUrl } = e.detail 
    this.setData({
      avatarUrl,
    })
  },
  handleSubmit(e){
    let finalNikename = e.detail.value.nickname?.trim()
    // console.log(e.detail.value);
    if(!finalNikename){
      finalNikename = this.data.nickname?.trim()
      this.setData({
      finalNikename:finalNikename
    })
      if(!finalNikename){
        wx.showToast({
          title:'请输入用户名称',
          icon:'none'
        })
        return
      }
    } else{
      this.setData({
        finalNikename:finalNikename
      })
    }
    this.saveUserInfo()
    
  },
  saveUserInfo(){
      wx.cloud.callFunction({
        name:'login',
        data:{
          action:'addUserInfo',
          data:{
            openid:this.data.openid,
            nickname:this.data.finalNikename,
            avatarUrl:this.data.avatarUrl
          }
        }
      }).then(res=>{
        console.log('保存用户信息成功',res);
        wx.showModal({
          title:'提示',
          content:'保存用户信息成功',
          cancelText:'取消',
          confirmText:'返回首页',
          success:(res)=>{
            console.log('model回调',res);
            if(res.confirm){
              console.log('准备跳转');
              wx.navigateTo({
                url:'/pages/home/index',
                success:()=>{console.log('跳转成功');},
                fail:(err)=>{console.log('跳转失败',err);}
              })
            }
        }
      })
      }).catch(error=>{
        console.log('保存用户信息失败',error);
      })
  },
  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const openid = getStorage('openid');
    this.setData({openid:openid})
    wx.cloud.callFunction({
      name:'login',
      data:{
        action:'getUserInfo',
        data:{
          openid:this.data.openid
        }
      }
    }).then(res=>{
      console.log('用户查询成功',res.result.data.data);
      const {nickname,avatarUrl} = res.result.data.data[0]
      this.setData({
        nickname:nickname,
        avatarUrl:avatarUrl
      })
    })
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