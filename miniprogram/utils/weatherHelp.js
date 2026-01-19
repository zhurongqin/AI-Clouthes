import {WWATHER_REGEX_MAP,WEATHER_ICON_PATH} from '../config/weather'
export const getWeatherIcon=(weather_text)=>{
  //模糊查询
    for(let i= 0;i<WWATHER_REGEX_MAP.length;i++){
      const{regex,iconkey}=WWATHER_REGEX_MAP[i]
      //正则表达式的模糊查询
      if(regex.test(weather_text)){
        return WEATHER_ICON_PATH[iconkey] || WEATHER_ICON_PATH.other
      }
    }
  return WEATHER_ICON_PATH.other
}