
import { getStorage } from '../../utils/storage';
import { createStoreBindings } from 'mobx-miniprogram-bindings';
import stores from '../../store/index';
// pages/addClothes/index.js
Page({

  /**
   * 页面的初始数据
   */
    data: {
      openid:'',
      date: '',
      dataShow: false,
      fileList: [],
      typeShow:false,
      clothesName:'',
      clothesColor:'',
      categoryShow:false,
      cascaderValue:[],
      categoryOptions:[],
      selectedSeason:'',
      seasonOptions:[
        {text:'春季',value:'001'},{text:'夏季',value:'002'},{text:'秋季',value:'003'},{text:'冬季',value:'004'}
      ],
      seasonShow:false,
      seasonValue:[],
      errmsg:{
        clothesNameError:'',
        categoryError:'',
        clothesColorError:'',
        seasonError:'',
      },
      isSave:false,
      currentTaskId: '',
      taskPollingTimer: null,
      // mobx绑定的字段，添加默认值以防止undefined
      list: [],
      loading: false,
      error: null
    },
    // 开始轮询任务状态
    startTaskPolling() {
      const pollInterval = setInterval(() => {
        wx.cloud.callFunction({
          name: 'crud-clothesImage',
          data: {
            action: 'getTaskStatus',
            data: {
              taskId: this.data.currentTaskId
            }
          }
        }).then(res => {
          if(res.result.code === 200) {
            const task = res.result.data
            
            if(task.status === 'success') {
              this.stopTaskPolling()
              console.log('抠图完成', task.resultFileID)
              wx.showToast({ title: '抠图完成', icon: 'success' })
              
              // 更新文件列表中的fileID为抠图后的图片
              const { fileList } = this.data
              const updatedFileList = fileList.map(item => {
                if(item.fileID === task.originalFileID) {
                  return { ...item, fileID: task.resultFileID }
                }
                return item
              })
              
              this.setData({ fileList: updatedFileList })
            } else if(task.status === 'failed') {
              this.stopTaskPolling()
              wx.showToast({ title: `抠图失败: ${task.errorMessage}`, icon: 'none' })
            }
          }
        })
      }, 5000) // 每5秒查询一次
      
      this.setData({ taskPollingTimer: pollInterval })
    },
    
    // 停止轮询任务状态
    stopTaskPolling() {
      if(this.data.taskPollingTimer) {
        clearInterval(this.data.taskPollingTimer)
        this.setData({ taskPollingTimer: null })
      }
    },
    
    //时间选择事件
    onDisplay() {
      this.setData({ dataShow: true });
    },
    onClose() {
      this.setData({ dataShow: false });
    },
    formatDate(date) {
      date = new Date(date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    },
    onConfirm(event) {
      this.setData({
        dataShow: false,
        date: this.formatDate(event.detail),
      });
    },
    //图片上传事件
    afterRead(event) {
      const { file } = event.detail;
      
      // 验证文件类型（同时检查MIME类型和文件扩展名）
      const validMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/jpg'];
      const validExtensions = ['jpg', 'jpeg', 'png', 'gif'];
      
      // 获取文件扩展名（转小写）
      const fileExtension = file.url ? file.url.split('.').pop().toLowerCase() : '';
      
      console.log('文件信息:', {
        type: file.type,
        url: file.url,
        extension: fileExtension
      });
      
      // 宽松验证：只要MIME类型或扩展名有一个符合条件即可
      const isMimeTypeValid = validMimeTypes.includes(file.type.toLowerCase());
      const isExtensionValid = validExtensions.includes(fileExtension);
      
      if (!isMimeTypeValid && !isExtensionValid) {
        wx.showToast({ 
          title: '请选择JPG、JPEG、PNG或GIF格式的图片', 
          icon: 'none',
          duration: 2000
        });
        return;
      }
      
      // 验证文件大小（限制为10MB）
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        wx.showToast({ 
          title: '图片大小不能超过10MB', 
          icon: 'none',
          duration: 2000
        });
        return;
      }
      
      console.log('选中图片信息:', file);
      
      // 使用正确的临时文件路径属性（path而不是url）
      const imagePath = file.path || file.url;
      
      // 跳转到图片裁剪页面
      wx.navigateTo({
        url: `/pages/imageCrop/index?imageSrc=${encodeURIComponent(imagePath)}`,
        success: () => {
          console.log('成功跳转到裁剪页面');
        },
        fail: (err) => {
          console.error('跳转裁剪页面失败:', err);
          wx.showToast({ 
            title: '跳转失败，请重试', 
            icon: 'none'
          });
        }
      });
    },
    
    // 图片裁剪完成后的回调函数
    onImageCropped(tempFilePath) {
      console.log('裁剪后的图片路径:', tempFilePath);
      
      wx.showLoading({ 
        title: '上传中....',
      });
      
      // 读取裁剪后的图片为base64
      wx.getFileSystemManager().readFile({
        filePath: tempFilePath,
        encoding: 'base64',
        success: (readRes) => {
          // 调用云函数上传文件
          wx.cloud.callFunction({
            name: 'crud-clothesImage',
            data: {
              action: 'uploadFile',
              data: {
                fileContent: readRes.data, // base64文件内容
                cloudPath: `images/${this.data.openid}/${Date.now()}.png`
              }
            },
            success: (res) => {
              wx.hideLoading();
              const { code, msg, data } = res.result;
              console.log('云函数返回结果:', res.result);
              
              if (code === 200 && data?.fileID) {
                wx.showToast({ 
                  title: msg, 
                  icon: 'success'
                });
                
                const { fileList } = this.data;
                fileList.push({
                  url: tempFilePath,
                  name: `图片${fileList.length + 1}`, // 动态命名
                  isImage: true,
                  deletable: true,
                  fileID: data.fileID,
                  hasRemoveBg: false, // 添加是否已抠图的标记
                  originalUrl: tempFilePath, // 保存原图本地路径
                  originalFileID: data.fileID // 保存原图fileID
                });
                this.setData({ fileList });
              } else {
                wx.showToast({ 
                  title: res.result.msg || '上传失败', 
                  icon: 'none',
                  duration: 2000
                });
              }
            },
            fail: (err) => {
              wx.hideLoading();
              console.error('云函数调用失败:', err);
              wx.showToast({ 
                title: '上传失败，请检查网络连接', 
                icon: 'none',
                duration: 2000
              });
            }
          });
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('读取文件失败:', err);
          wx.showToast({ 
            title: '图片读取失败，请重试', 
            icon: 'none',
            duration: 2000
          });
        }
      });
    },
    // 一键抠图功能
    removeBg(event) {
      const { index } = event.currentTarget.dataset;
      const { fileList } = this.data;
      const imageItem = fileList[index];
      
      if (imageItem.hasRemoveBg) {
        wx.showToast({ 
          title: '该图片已抠图', 
          icon: 'none'
        });
        return;
      }
      
      wx.showLoading({ 
        title: '正在抠图...',
        mask: true
      });
      
      // 下载原图
      wx.cloud.downloadFile({
        fileID: imageItem.originalFileID || imageItem.fileID,
        success: (downloadRes) => {
          const tempFilePath = downloadRes.tempFilePath;
          
          // 读取文件为base64
          wx.getFileSystemManager().readFile({
            filePath: tempFilePath,
            encoding: 'base64',
            success: (readRes) => {
              // 前端直接调用抠图API
              wx.request({
                url: 'http://115.159.43.168:5000/api/remove-bg/base64',
                method: 'POST',
                data: `"${readRes.data}"`,
                header: {
                  'Content-Type': 'application/json'
                },
                timeout: 20000,
                success: (apiRes) => {
                  console.log('抠图API返回结果:', apiRes.data);
                  
                  if (apiRes.data.code === 0) {
                    // 处理返回的base64图片
                    const base64Image = apiRes.data.image_base64;
                    const pureBase64 = base64Image.replace(/^data:image\/(png|jpg|jpeg);base64,/, '');
                    
                    // 生成新的文件名
                    const timestamp = Date.now();
                    const fileExt = 'png'; // 抠图API返回png格式
                    const newCloudPath = `images/${this.data.openid}/${timestamp}_removebg.${fileExt}`;
                    
                    // 通过uploadFile云函数上传抠图结果
                        wx.cloud.callFunction({
                          name: 'crud-clothesImage',
                          data: {
                            action: 'uploadFile',
                            data: {
                              fileContent: pureBase64,
                              cloudPath: newCloudPath
                            }
                          },
                          success: (uploadRes) => {
                            const { code, msg, data } = uploadRes.result;
                            
                            if (code === 200 && data?.fileID) {
                              // 获取抠图后图片的临时访问链接
                              wx.cloud.getTempFileURL({
                                fileList: [data.fileID],
                                success: (tempRes) => {
                                  wx.hideLoading();
                                  if (tempRes.fileList && tempRes.fileList[0] && tempRes.fileList[0].tempFileURL) {
                                    // 更新文件列表
                                    const updatedFileList = [...fileList];
                                    updatedFileList[index] = {
                                      ...imageItem,
                                      fileID: data.fileID,
                                      url: tempRes.fileList[0].tempFileURL, // 更新url为抠图后的临时链接
                                      hasRemoveBg: true,
                                      removeBgFileID: data.fileID,
                                      removeBgCloudPath: newCloudPath
                                    };
                                     
                                    this.setData({ fileList: updatedFileList });
                                    
                                    // 抠图成功后删除云端原始图，释放存储空间
                                    if (imageItem.originalFileID && imageItem.originalFileID !== data.fileID) {
                                      // 使用云函数删除原始图片，确保权限和可靠性
                                      wx.cloud.callFunction({
                                        name: 'crud-clothesImage',
                                        data: {
                                          action: 'deleteFile',
                                          data: {
                                            fileID: [imageItem.originalFileID]
                                          }
                                        },
                                        success: (res) => {
                                          console.log('删除原始图片请求结果:', res.result);
                                          if (res.result.code === 200) {
                                            console.log('原始图片已成功删除，fileID:', imageItem.originalFileID);
                                          } else {
                                            console.error('删除原始图片失败:', res.result.msg);
                                          }
                                        },
                                        fail: (err) => {
                                          console.error('调用删除原始图片云函数失败:', err);
                                        }
                                      });
                                    } else {
                                      console.log('无需删除原始图片，ID相同或不存在:', {originalFileID: imageItem.originalFileID, newFileID: data.fileID});
                                    }
                                    
                                    wx.showToast({ 
                                      title: '抠图成功', 
                                      icon: 'success'
                                    });
                                  } else {
                                    wx.hideLoading();
                                    wx.showToast({ 
                                      title: '获取预览图失败', 
                                      icon: 'none'
                                    });
                                  }
                                },
                                fail: (tempErr) => {
                                  wx.hideLoading();
                                  console.error('获取临时链接失败:', tempErr);
                                  wx.showToast({ 
                                    title: '获取预览图失败', 
                                    icon: 'none'
                                  });
                                }
                              });
                            } else {
                              wx.hideLoading();
                              wx.showToast({ 
                                title: '上传失败', 
                                icon: 'none'
                              });
                            }
                          },
                          fail: (uploadErr) => {
                            wx.hideLoading();
                            console.error('上传抠图结果失败:', uploadErr);
                            wx.showToast({ 
                              title: '上传失败，请重试', 
                              icon: 'none'
                            });
                          }
                        });
                  } else {
                    wx.hideLoading();
                    wx.showToast({ 
                      title: `抠图失败: ${apiRes.data.msg}，请点击重试`, 
                      icon: 'none',
                      duration: 3000
                    });
                    // 保留hasRemoveBg为false，确保一键抠图按钮仍然可见
                  }
                },
                fail: (apiErr) => {
                  wx.hideLoading();
                  console.error('抠图API调用失败:', apiErr);
                  wx.showToast({ 
                    title: '抠图失败，网络或服务器问题，请点击重试', 
                    icon: 'none',
                    duration: 3000
                  });
                  // 保留hasRemoveBg为false，确保一键抠图按钮仍然可见
                }
              });
            },
            fail: (readErr) => {
              wx.hideLoading();
              console.error('读取文件失败:', readErr);
              wx.showToast({ 
                title: '图片处理失败，请点击重试', 
                icon: 'none',
                duration: 3000
              });
              // 保留hasRemoveBg为false，确保一键抠图按钮仍然可见
            }
          });
        },
        fail: (downloadErr) => {
          wx.hideLoading();
          console.error('下载图片失败:', downloadErr);
          wx.showToast({ 
            title: '图片下载失败，请点击重试', 
            icon: 'none',
            duration: 3000
          });
          // 保留hasRemoveBg为false，确保一键抠图按钮仍然可见
        }
      });
    },
    
    onDelete(event){
      // console.log(event.detail.index);
      const {index} = event.detail
      const {fileList} = this.data
      console.log(fileList[index].fileID);
      
      // 删除云存储中的图片
      const deleteFileIDs = [];
      if (fileList[index].fileID) {
        deleteFileIDs.push(fileList[index].fileID);
      }
      if (fileList[index].originalFileID && fileList[index].originalFileID !== fileList[index].fileID) {
        deleteFileIDs.push(fileList[index].originalFileID);
      }
      
      if (deleteFileIDs.length > 0) {
        wx.cloud.callFunction({
          name:'crud-clothesImage',
          data:{
            action:'deleteFile',
            data:{
              fileID: deleteFileIDs
            },
          },
          success:(res)=>{
            console.log('删除文件结果:', res.result);
          }
        })
      }
      
      // 从列表中移除
      fileList.splice(event.detail.index,1)
      this.setData({fileList:fileList})
    },

    //服装名称选择事件
    onInputChange(event){
      const {detail} = event;
      const {key}=event.target.dataset;
      console.log(key,detail);
      this.setData({[key]:detail})
    },
    openCategoryPicker(){
      console.log(this.data.categoryOptions.length);
      if(this.data.categoryOptions.length > 0) {
        this.setData({categoryShow:true})
      }
      else {
        wx.showToast({
          title: '暂无分类，请前往分类管理页面',
          icon:'none'
        })
      }
      
    },
    categoryClose(){
      this.setData({categoryShow:false})
    },
    categoryFinish(event){
      console.log(event.detail);
      const {selectedOptions,value} = event.detail
      this.setData({
        selectedCategory:selectedOptions[0].text,
        categoryShow:false
      })
    },
    //服装类型管理
    navigateClothesType(){
      wx.navigateTo({
        url: '/pages/clothesType/index',
      })
    },
    //季节选择事件
    openSeasonPicker(){
      this.setData({seasonShow:true})
    },
    seasonClose(){
      this.setData({seasonShow:false})
    },
    seasonFinish(event){
      const {selectedOptions,value} = event.detail
      this.setData({
        selectedSeason:selectedOptions[0].text,
        seasonShow:false
      })
    },
    // 提交数据事件
    onSubmit(){
      const {clothesName,clothesColor,date,selectedSeason,selectedCategory} =this.data;
      //清空错误信息
      this.setData({
        errmsg: {
          clothesNameError: '',
          categoryError: '',
          clothesColorError: '',
          seasonError: '',
        }
      });
      const isNull = 
        !clothesName ? {errName:'clothesNameError',errMsg:'请输入服装名'} :
        !clothesColor ? {errName:'clothesColorError',errMsg:'请输入服装颜色'} :
        !selectedSeason ? {errName:'seasonError',errMsg:'请选择季节'} :
        !selectedCategory ? {errName:'categoryError',errMsg:'请选择服装类型'} :
        null
        if(isNull){
          this.setData({
            [`errmsg.${isNull.errName}`]:isNull.errMsg
          })
          return
        }
        //显示加载中
        wx.showLoading({
          title: '提交中...',
          mask:true
        })
        const submitData={
          clothesName,
          clothesColor,
          date,
          selectedSeason,
          selectedCategory,
          fileList:this.data.fileList.map(item=>item.fileID)
        }
        console.log(submitData);
        wx.cloud.callFunction({
          name:'crud-clothesData',
          data:{
            action:'add',
            data:submitData
          }
        }).then(res=>{
          console.log(res.result);
          wx.hideLoading()
          if(res.result.code === 200){
            wx.showModal({
              title: '提交成功',
              content: '这是一个模态弹窗',
              cancelText:'继续添加',
              confirmText:'前往衣橱',
              success: (res)=> {
                if (res.confirm) {
                  console.log('用户点击确定')
                  wx.switchTab({
                    url: '/pages/myClothes/index'
                  })
                } else if (res.cancel) {
                  console.log('用户点击取消')
                  this.setData({
                    clothesName:'',
                    clothesColor:'',
                    fileList: [],
                    selectedSeason:'',
                    selectedCategory:''
                  })
                }
              }
            })
            
          } else{
            wx.showToast({
              title:'添加失败',
              icon:'error'
            })
          }
        }).catch(err=>{
          wx.hideLoading();
          console.log('提交失败',err);
          wx.showToast({
            title: '提交失败，请重试',
            icon:'none'

          })
        })
    },
    async getClothesType(forceRefresh = false){
      const openid = this.data.openid || getStorage('openid') || stores.authStore.openid;
      
      if (!openid) {
        wx.showToast({ title: '获取用户信息失败', icon: 'none' });
        return;
      }
      
      // 强制刷新时清空store缓存
      if (forceRefresh) {
        stores.clothesTypeStore.list = [];
      }
      
      await stores.clothesTypeStore.fetchClothesType(openid);
      const list = stores.clothesTypeStore.list;
      
      // 无论列表是否为空，都更新 categoryOptions
      this.setData({
        categoryOptions: list && list.length > 0 
          ? list.map(item => ({ text: item.typeName, value: item._id }))
          : []
      });
  },
    async initdata(id){
      try{
        const res = await wx.cloud.callFunction({
          name:"crud-clothesData",
          data:{
            action:'get',
            data:{
              _id:id
            }
          }
        })
        const { clothesName,clothesColor,selectedCategory,selectedSeason,date} =res.result.data.data[0]
        this.setData({
          clothesName,
          clothesColor,
          selectedCategory,
          selectedSeason,
          date,
          isSave:true
        })
        console.log(res);
      }catch(err){
        console.log(err);
      }

    },
  /**
   * 生命周期函数--监听页面加载
   */
  async onLoad(options) {
    // 绑定全局数据
    this.storeBindings = createStoreBindings(this, {
      store: stores,
      fields: [
        'authStore.openid',
        'clothesTypeStore.list',
        'clothesTypeStore.loading',
        'clothesTypeStore.error'
      ],
      actions: [
        'clothesTypeStore.fetchClothesType',
        'clothesTypeStore.addClothesType',
        'clothesTypeStore.updateClothesType',
        'clothesTypeStore.deleteClothesType'
      ]
    });
    
    // wx.cloud.callFunction({
    //   name: 'processImageTasks',
    //   success: res => {
    //     console.log('云函数调用成功:', res.result)
    //   },
    //   fail: err => {
    //     console.error('云函数调用失败:', err)
    //   }
    // })
    try {
      // 初始化openid
      const openid = getStorage('openid') || this.data.openid;
      this.setData({openid:openid});
      
      // 延迟调用getClothesType，确保绑定完成
      setTimeout(async () => {
        // 获取衣物类型列表
        await this.getClothesType();
        
        // 如果是编辑模式，加载数据
        if(options.id){
          console.log('有传id',options.id);
          await this.initdata(options.id);
        }
      }, 0);
    } catch (err) {
      console.error('页面加载失败', err);
      wx.showToast({ title: '页面加载失败', icon: 'none' });
    }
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
    // 每次页面显示时都强制获取最新的分类数据
    this.getClothesType(true);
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
    // 清理绑定
    this.storeBindings.destroyStoreBindings()
    // 页面卸载时停止轮询
    this.stopTaskPolling()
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