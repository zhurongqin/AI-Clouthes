// 云函数入口文件
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境

// 云函数入口函数
exports.main = async (event, context) => {
  const {code} = event;
  if(!code){return {error:'code参数缺少'}}
  const APPID ='wxb0d965af6cde5382';
  const SECRET ='6df774b264408605e1d5b66ac9cbdb74';
  try {
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${APPID}&secret=${SECRET}&js_code=${code}&grant_type=authorization_code`
    const response = await axios.get(url)
    console.log('response',response.data);
    // const data = JSON.parse(response)
    const data = response.data
    if(data.openid){
      return {openid:data.openid}
    } else {
      throw new Error(data.errmsg || '获取openid失败')
    } 
}catch(error){
  console.log('获取openid失败',error);
  return {
    error:error.message
  }
}}