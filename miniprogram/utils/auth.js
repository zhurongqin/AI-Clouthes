// 静默登录(无感获取oppenid,无需用户授权)
export const slientLogin = async ()=>{
  try {
    //1、获取微信登录凭证code
    const {code} = await wx.login({timeout:5000})
    console.log('code',code);
    if(!code) throw new Error('获取code失败');
    //2、调用云函数获取openid
    const {result} = await wx.cloud.callFunction({name:'login_silent',data:{code},timeout:10000});
    const {openid} = result
    console.log('openid',openid);
    if(!openid) throw new Error('获取openid失败')
    return openid
  } catch (error) {
  console.log('静默登录失败',error);
  wx.showToast({
    title: '登录初始化失败',
    icon:'none'
  })
  throw error
}
}