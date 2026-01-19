//获取当前日期
export const getDateTag = ()=>{
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // 月份补0（1→01）
  const day = String(date.getDate()).padStart(2, '0'); // 日期补0（5→05）
  return `${year}${month}${day}`;
}
//对比日期是否过期
export const isCrossDay = (catchDate)=>{
  const currentDate = getDateTag();
  return catchDate!==currentDate
}//true为跨天，false为未跨天
