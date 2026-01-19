// 云函数入口文件
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const db = cloud.database()

// 第三方抠图API配置
const REMOVE_BG_API = 'http://115.159.43.168:5000/api/remove-bg/base64'

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const {openid,appid,unionid} = wxContext
  const {action,data} = event
  try{
    if(!action){return {code:400,msg:'缺少请求参数(action)',data:null}}
    switch (action) {
      case 'uploadFile':{
        if(!data?.fileContent || !data?.cloudPath){return {code:400,msg:'缺少请求参数(fileContent或cloudPath)',data:null}}
        
        // 直接上传原图
        const fileBuffer = Buffer.from(data.fileContent, 'base64')
        const uploadRes = await cloud.uploadFile({
          fileContent: fileBuffer,
          cloudPath: data.cloudPath  
        })
        
        return {code:200, msg:'上传成功', data:uploadRes}
      }
      case 'downloadFile':{
        if(!data?.fileID){return {code:400,msg:'缺少请求参数(fileID)',data:null}}
        const res = await cloud.downloadFile({
          fileID:data.fileID
        })
        return {code:200,msg:'下载成功',data:res}  
      }
      case 'getFileInfo':{
        if(!data?.fileID){return {code:400,msg:'缺少请求参数(fileID)',data:null}}
        const res = await cloud.getFileInfo({
          fileList:data.fileID
        })
        return {code:200,msg:'获取成功',data:res}
      }
      case 'deleteFile':{
        console.log('删除文件')
        if(!data?.fileID){return {code:400,msg:'缺少请求参数(fileID)',data:null}}
        const res = await cloud.deleteFile({
          fileList:data.fileID
        })
        return {code:200,msg:'删除成功',data:res}
      }
      case 'getTempFileURL':{
        if(!data?.fileID){return {code:400,msg:'缺少请求参数(fileID)',data:null}}
        const fileList = Array.isArray(data.fileID) ? data.fileID : [data.fileID]
        const res = await cloud.getTempFileURL({
          fileList:fileList
        })
        return {code:200,msg:"获取临时链接成功",data:res}
      }
      default:{
        return {code:400,msg:'无效的请求参数(action)',data:null}
      }
    }
  }catch (e) {
    return {code:500,msg:e.message,data:null}
  }
  
}