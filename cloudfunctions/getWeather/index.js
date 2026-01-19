// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const axios = require('axios');
// const moment = require('moment');

// 云函数入口函数
exports.main = async (event, context) => {
  try{
    const key = '0bbb8366a19719418d60c41ce2f1d051';
    const {latitude,longitude}=event
    if(!latitude||!longitude){return {code:400,msg:'未获取到经/纬度',data:null}}
    const getRegeo =await axios.get(`https://restapi.amap.com/v3/geocode/regeo?key=${key}&&location=${longitude},${latitude}`)
    console.log(getRegeo.data);
    if(getRegeo.data.status!==0){
      const cityName = `${getRegeo.data.regeocode.addressComponent.city}${getRegeo.data.regeocode.addressComponent.district}`
      const cityCode=getRegeo.data.regeocode.addressComponent.adcode
      const cityWeather = await axios.get(`https://restapi.amap.com/v3/weather/weatherInfo?key=${key}&&city=${cityCode}`)
      console.log(cityWeather.data);
      if(cityWeather.data.status!=='1'){return{code:400,msg:'获取天气信息失败',data:null}}
      return {code:200,msg:'获取天气信息成功',data:{
        cityName:cityName,
        cityWeather:cityWeather.data}}
    }else{return{code:400,msg:'获取逆编码地址失败',data:null} }
  }catch(err){
    console.log(err);
    return{code:400,msg:'错误啦',data:null}
  }
  
}