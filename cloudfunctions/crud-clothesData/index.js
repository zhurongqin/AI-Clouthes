// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const db = cloud.database()
// 云函数入口函数
exports.main = async (event, context) => {
    //获取用户信息
    const wxContext = cloud.getWXContext();
    const {action,data} = event;
    
    try{
      if(!action){return{code:400,msg:'缺少请求参数(action)'}}
      switch(action){
        case 'add':
          console.log('添加服装数据:', data);
          // 处理添加逻辑
          if(!data?.clothesColor || !data?.clothesName || !data?.selectedCategory || !data?.selectedSeason){return{code:400,msg:'缺少请求参数',data:null}};
          const addRes = await db.collection('clothesData').add({
             data:{
              clothesName:data.clothesName,
              clothesColor:data.clothesColor,
              selectedCategory:data.selectedCategory,
              selectedSeason:data.selectedSeason,
              date: data.date ? data.date : '',
              openid:wxContext.OPENID,
              fileList: data.fileList ? data.fileList : [], // 添加图片列表
             }  
          })
          return{code:200,msg:'添加成功',data:addRes}
        case 'update':
          // 处理更新逻辑
          if(!data?.id || !data?.clothesColor || !data?.clothesName || !data?.selectedCategory || !data?.selectedSeason){return{code:400,msg:'缺少请求参数',data:null}}
          const updateRes = await db.collection('clothesData').doc(data.id).update({
            data:{
              clothesName:data.clothesName,
              clothesColor:data.clothesColor,
              selectedCategory:data.selectedCategory,
              selectedSeason:data.selectedSeason,
              date: data.date ? data.date : '',
              fileList: data.fileList ? data.fileList : [], // 更新图片列表
            }
          })
          return{code:200,msg:'更新成功',data:updateRes}
        case 'delete':
          // 处理删除逻辑
          if(!data?.id){return{code:400,msg:'缺少请求参数(id)',data:null}}
          const deleteRes = await db.collection('clothesData').doc(data.id).remove()
          return{code:200,msg:'删除成功',data:deleteRes}
        //条件查询
        case 'get':{
          //处理查询逻辑
          console.log('查询条件',data);

          const resData = await db.collection('clothesData').where(data).get()
          console.log('获取到的数据',resData);
          return{code:200,msg:'查询成功',data:resData}
        }
        //模糊查询
        case 'fuzzySearch':{
          const keyWordsRes = await db.collection('clothesData').where({
            clothesName:db.RegExp({
              regexp:data.keyWords,
              options:'i'
            }),
            openid:data.openid
          }).get()
          return{code:200,msg:'查询成功',data:keyWordsRes}
        }
        default:
          return {code:400, msg:'不支持的操作'}
      }
    } catch (error) {
      return {code:500, msg:error.message}
    }
}