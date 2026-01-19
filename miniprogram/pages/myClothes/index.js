// pages/myClothes/index.js
import {getStorage} from '../../utils/storage'


Page({
  data: {
    active:0,
    clothesType:[
      {_id:'0001',typeName:'全部'}
    ],
    clothList:[],
    isloading:false
  },

  onChange(e){
    // 兼容旧的van-tabs组件事件
    this.getClothesdata(e.detail.title)
    wx.showToast({
      title: `切换到${e.detail.title}`,
      icon:'none'
    })
  },
  
  // 自定义标签栏切换函数
  switchTab(e){
    const { index, title } = e.currentTarget.dataset;
    console.log('切换到标签:', index, title);
    
    this.setData({ active: index });
    this.getClothesdata(title);
    
    wx.showToast({
      title: `切换到${title}`,
      icon:'none'
    });
  },
  toAddCloth(){
    wx.navigateTo({
      url:'/pages/addClothes/index'
    })
  },
  async getClothesType(){
    try{
      console.log('开始获取服装分类数据');
      const res = await wx.cloud.callFunction({
        name:'crud-clothesType',
        data:{
          action:'get',
          data:{
            openid:getStorage('openid'),
            pageSize:10,
            page:1
          }
        }
      })
      
      console.log('分类数据返回结果:', res);
      
      if(res.result && res.result.code === 200){
        if(res.result.data.data && res.result.data.data.length>0){
          // 创建新数组，只包含"全部"选项
          const newClothesType = [{_id:'0001',typeName:'全部'}];
          
          // 添加从数据库获取的分类，避免重复
          res.result.data.data.forEach(item => {
            // 检查是否已存在相同typeName的分类
            const isDuplicate = newClothesType.some(existing => existing.typeName === item.typeName);
            if(!isDuplicate){
              newClothesType.push(item);
            }
          });
          
          this.setData({clothesType: newClothesType})
          console.log('分类数据设置完成:', this.data.clothesType);
          
          // 调用获取服装数据的函数
          if(this.data.clothesType[0] && this.data.clothesType[0].typeName){
            await this.getClothesdata(this.data.clothesType[0].typeName)
          } else {
            console.error('分类数据格式错误');
            this.setData({ isloading: true });
          }
          
          wx.hideLoading()
        }else{
          console.log('暂无分类数据');
          // 没有分类数据时，也设置isloading为true，显示添加按钮
          const addbtn = {
            clothesName:'点击添加',
            fileList:'../../images/icons/addCloth.png',
            _id:'0002'
          };
          this.setData({
            clothList: [addbtn],
            isloading: true
          });
          
          wx.showModal({
            title:'提示',
            content:'暂无衣物分类数据,请点击前往设置',
            success:(res)=>{
              if(res.confirm){wx.navigateTo({url:'/pages/clothesType/index'})}
            }
          })
        }
      } else {
        console.error('获取分类数据失败:', res.result ? res.result.msg : '未知错误');
        // 出错时也设置isloading为true，避免一直显示加载状态
        this.setData({ isloading: true });
        throw new Error(res.result.msg || '获取衣服类型失败')
      }
    }catch(err){
      console.error('获取分类数据异常:', err);
      wx.hideLoading();
      wx.showToast({title:err.message,icon:'none'})
      
      // 出错时也设置isloading为true，显示添加按钮
      const addbtn = {
        clothesName:'点击添加',
        fileList:'../../images/icons/addCloth.png',
        _id:'0002'
      };
      this.setData({
        clothList: [addbtn],
        isloading: true
      });
    }
  },
  async getClothesdata(title){
    try{
      console.log('开始获取服装数据，分类:', title);
      const res = await wx.cloud.callFunction({
        name:'crud-clothesData',
        data:{
          action:'get',
          data:title === '全部'
          ? {openid:getStorage('openid')} 
          : {selectedCategory:title,openid:getStorage('openid')}
        }
      })
      
      console.log('云函数返回结果:', res);
      
      if(res.result && res.result.code === 200){
        if(res.result.data && res.result.data.data && res.result.data.data.length>0){
          const addbtn = {
            clothesName:'点击添加',
            fileList:'../../images/icons/addCloth.png',
            _id:'0002'
          }
          
          let clothesData = res.result.data.data;
          console.log('原始服装数据:', clothesData);
          
          // 使用Promise.all并行获取所有图片URL，提高效率
          const clothesDataWithImages = await Promise.all(clothesData.map(async (cloth) => {
            if(cloth.fileList && cloth.fileList.length > 0){
              try{
                // 获取图片的临时访问URL
                const tempRes = await wx.cloud.getTempFileURL({
                  fileList: cloth.fileList
                });
                
                if(tempRes.fileList && tempRes.fileList.length > 0){
                  return {
                    ...cloth,
                    imageUrls: tempRes.fileList.map(item => item.tempFileURL)
                  };
                }
              }catch(err){
                console.error('获取图片临时URL失败:', err);
              }
            }
            // 如果没有图片或获取失败，返回原始数据
            return cloth;
          }));
          
          console.log('处理后的服装数据:', clothesDataWithImages);
          const newClothList =[addbtn,...clothesDataWithImages];
          console.log('最终列表数据:', newClothList);
          
          this.setData({
            clothList: newClothList,
            isloading: true
          });
          console.log('数据设置完成');
        } else {
          // 没有数据时，只显示添加按钮
          const addbtn = {
            clothesName:'点击添加',
            fileList:'../../images/icons/addCloth.png',
            _id:'0002'
          };
          this.setData({
            clothList: [addbtn],
            isloading: true
          });
          console.log('没有服装数据，只显示添加按钮');
        }
      } else {
        console.error('获取数据失败:', res.result ? res.result.msg : '未知错误');
        // 出错时也设置isloading为true，避免一直显示加载状态
        this.setData({ isloading: true });
      }
    }catch(err){
      console.error('获取服装数据异常:', err);
      // 出错时也设置isloading为true，避免一直显示加载状态
      this.setData({ isloading: true });
    }
  },
  ToClothDetail(e){
    // console.log(e.currentTarget.dataset.clothesId);
    if(e.currentTarget.dataset.clothesId === '0002'){
      console.log('点击添加');
      wx.navigateTo({
        url:'/pages/addClothes/index'
      })
    }else{
      console.log('点击衣物');
      wx.navigateTo({
        url:`/pages/addClothes/index?id=${e.currentTarget.dataset.clothesId}`,
      })
    }
  },

 
  onLoad(options) {
    wx.showLoading({title:'加载中...', mask:true})
    this.getClothesType()
    // this.getClothesdata()
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log('myClothes页面显示，刷新数据');
    // 页面显示时重新获取服装类型和数据
    this.setData({
      clothesType: [{_id:'0001',typeName:'全部'}],
      clothList: [],
      isloading: false
    });
    
    // 重新加载数据
    this.getClothesType();
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})