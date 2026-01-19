export const userInfo = async (openid) => {
  try{
    if(!openid) throw new Error('缺少参数openid');
    const resUserInfo =await wx.cloud.callFunction({
      name:'login',
      data:{
        action:'getUserInfo',
        data:{
          openid:openid
        }
      }
    })
    if(resUserInfo.result.code ===200 && resUserInfo.result.data.data.length>0){
      return {code:200,msg:'用户获取成功',data:resUserInfo.result.data.data[0]}
      
    } else {
      throw new Error('用户不存在');
      return {code:404,msg:'用户不存在',data:null}
    }
    
  }catch(error){
    console.log('获取用户失败',error);
    return {code:500,msg:'用户获取失败',data:null}
  }
}