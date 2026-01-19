// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

const db = cloud.database()




// 云函数入口函数
exports.main = async (event, context) => {
  // 获取用户信息
  const wxContext = cloud.getWXContext()
  const  {action,data} = event
  console.log('云函数被调用，event:', event);
  try{ 
    if(!action) {return{code:400,msg:'缺少请求参数(action'}}
  
  //1、根据action分支判断处理CRUD
  switch(action){
    case 'add':{
      console.log('新增调用1');
      if(data?.typeName === undefined){return{code:400,msg:'缺少请求参数(typeName)',data:null}
        }
        console.log('新增调用2');
      // 使用data.id作为文档的_id，如果没有则由系统自动生成
      const res = await db.collection('clothesType').add({
        data:{
          _id: data.id, // 使用_id作为文档唯一标识符
          typeName:data.typeName,
          createTime:db.serverDate(),
          openid:wxContext.OPENID
        }
        })
        return {code:200,msg:'添加成功',data:res}
    }
    case 'get':{
      console.log('查询被调用了');
  //2、单条查询（传id）
      if(data?.id){
        const res = await db.collection('clothesType').doc(data.id).get()
        console.log(data?.id);
        console.log('单条查询');
        return {code:200,msg:'查询成功',data:res}
    } else {
      //查询所有(不使用分页，确保返回所有数据)
      const {openid} = data
      if(!openid) return {code:400,msg:'缺少openid参数',data:null}
      
      console.log('查询openid:', openid);
      
      // 查询所有数据（不使用分页，最大返回100条）
      const res = await db.collection('clothesType').where({openid}).limit(100).get()
      
      console.log('查询到的数据条数:', res.data.length);
      
      // 返回数据
      return {code:200,msg:'查询成功',data:res}
    }
    }
  //3、更新数据（update）
    case 'update':{
      console.log('更新被调用了');
      if(!data?.id || !data?.typeName){return{code:400,msg:'缺少请求参数(id,typeName)',data:null}}
      console.log('更新调用');
      const res = await db.collection('clothesType').doc(data.id).update({
        data:{typeName:data.typeName}
      })
      return {code:200,msg:'更新成功',data:res}
    }
    //4、删除数据（delete）
    case 'delete':{
      if(!data?.id){
        return {code:400,msg:'缺少请求参数(id)',data:null}
      }
      const res = await db.collection('clothesType').doc(data.id).remove()
      return {code:200,msg:'删除成功',data:res}
    }
    //未知操作
    default:{
      return{ code:400,msg:`未知操作${action}`,data:null}
    }
      
  }
}catch(error){
  return {code:500,msg:"服务器错误",data:error.message}
} }