// 云函数入口文件、
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) //使用当前云环境

const db = cloud.database()
// 云函数入口函数
exports.main = async (event, context) => {
  const {action,data} = event
  try{
    if(!action){return{code:400,msg:'缺少请求参数(action)'}}
    switch(action){
      case 'getUserInfo':{
        if(!data?.openid) return {code:400,msg:'缺少请求参数(openid)'}
        try{
          let resUserInfo = await db.collection('userInfo').where({openid:data.openid}).get();
          if(resUserInfo.data.length===0){
            return {code:404,msg:'用户不存在',data:null}
          }
          return {code:200,msg:'查询成功',data:resUserInfo}
        }catch(err){
          if(err.errCode===-1){
            return{code:404,msg:'查询失败',data:err}
          }
          return {code:500,msg:'查询失败',data:err}
        }
        
    };
      case 'updateUserInfo':{
        if(!data?.openid || !data?.nickname || !data?.avatarUrl) return {code:400,msg:'缺少请求参数(openid,nickname,avatarUrl)'}
        let resUserInfo = await db.collection('userInfo').doc(data.openid).update({
          data:{
            nickname:data.nickname,
            avatarUrl:data.avatarUrl
          }
        })
        return {code:200,msg:'更新成功',data:resUserInfo}
      };
      case 'addUserInfo':{
       return await addUserInfo(data)
      };
      default:
        return {code:400,msg:'未知操作'}
  }
}catch(error){
  console.log('error',error);
  return {code:500,msg:'服务器错误',data:null}
}}

async function addUserInfo(data){
  if(!data?.openid || !data?.nickname || !data?.avatarUrl) return {code:400,msg:'缺少请求参数(openid,nickname,avatarUrl)'}
  try{
    console.log('检查用户是否存在',data.openid);
    //检查用户是否存在
    const existUser = await db.collection('userInfo').where({openid:data.openid}).get().catch((err)=>{
      console.log('用户查询时出错',err);
      return null;
    });
   
    console.log('查询结果',!existUser);

    if(existUser.data.length>0){
      console.log('用户已存在，更新用户信息');
      let resUserInfo = await db.collection('userInfo').where({openid:data.openid}).update({
        data:{
          nickname:data.nickname,
          avatarUrl:data.avatarUrl
        }
      })
      console.log('更新结果',resUserInfo);
      return {code:200,msg:'更新成功',data:resUserInfo}
    } else{
      console.log('用户不存在，添加新用户');
      let resUserInfo = await db.collection('userInfo').add({
        data:{
          nickname:data.nickname,
          avatarUrl:data.avatarUrl,
          openid:data.openid
        }
      })
      return {code:200,msg:'添加成功',data:resUserInfo}
    }
  }catch(err){
    console.log('err',err);
    return {code:500,msg:'添加用户失败',data:err}
  }
 
}