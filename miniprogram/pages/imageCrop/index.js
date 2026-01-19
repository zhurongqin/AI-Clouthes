// pages/imageCrop/index.js
Page({
  /**
   * 页面的初始数据
   */
  data: {
    imageSrc: '', // 图片路径
    imageInfo: {}, // 图片信息
    currentRatio: '1:1', // 当前选择的比例
    cropBoxWidth: 300, // 裁剪框宽度
    cropBoxHeight: 300, // 裁剪框高度
    cropBoxTop: 100, // 裁剪框顶部位置
    cropBoxLeft: 50, // 裁剪框左侧位置
    touchStartX: 0, // 触摸开始X坐标
    touchStartY: 0, // 触摸开始Y坐标
    isDragging: false // 是否正在拖动裁剪框
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 获取从上一页面传递过来的图片路径
    if (options.imageSrc) {
      // 解码URL参数，防止路径错误
      const decodedImageSrc = decodeURIComponent(options.imageSrc);
      this.setData({
        imageSrc: decodedImageSrc
      });
    } else {
      // 如果没有图片路径，返回上一页
      wx.navigateBack();
    }
  },

  /**
   * 图片加载完成事件
   */
  onImageLoad(e) {
    // 获取图片信息
    const imageInfo = e.detail;
    const windowWidth = wx.getSystemInfoSync().windowWidth;
    const windowHeight = wx.getSystemInfoSync().windowHeight;
    
    // 计算图片实际显示的尺寸和位置（aspectFit模式）
    const imgRatio = imageInfo.width / imageInfo.height;
    const windowRatio = windowWidth / windowHeight;
    
    let displayWidth, displayHeight, offsetX, offsetY;
    
    if (imgRatio > windowRatio) {
      // 图片比窗口宽，按宽度缩放
      displayWidth = windowWidth;
      displayHeight = windowWidth / imgRatio;
      offsetX = 0;
      offsetY = (windowHeight - displayHeight) / 2;
    } else {
      // 图片比窗口高或等比例，按高度缩放
      displayHeight = windowHeight;
      displayWidth = windowHeight * imgRatio;
      offsetX = (windowWidth - displayWidth) / 2;
      offsetY = 0;
    }
    
    this.setData({
      imageInfo: imageInfo,
      displayInfo: {
        width: displayWidth,
        height: displayHeight,
        offsetX: offsetX,
        offsetY: offsetY,
        scale: displayWidth / imageInfo.width // 缩放比例
      }
    });

    // 初始化裁剪框大小和位置
    this.initCropBox();
  },

  /**
   * 初始化裁剪框
   */
  initCropBox() {
    const { imageInfo } = this.data;
    const windowWidth = wx.getSystemInfoSync().windowWidth;
    const windowHeight = wx.getSystemInfoSync().windowHeight;

    // 计算初始裁剪框大小
    const maxSize = Math.min(windowWidth * 0.8, windowHeight * 0.5);
    let width = maxSize;
    let height = maxSize;

    // 应用当前比例
    this.calculateCropBoxSize(width, this.data.currentRatio);

    // 设置裁剪框位置居中
    this.setData({
      cropBoxTop: (windowHeight - this.data.cropBoxHeight - 100) / 2,
      cropBoxLeft: (windowWidth - this.data.cropBoxWidth) / 2
    });
  },

  /**
   * 选择裁剪比例
   */
  selectRatio(e) {
    const ratio = e.currentTarget.dataset.ratio;
    
    // 计算新的裁剪框大小
    this.calculateCropBoxSize(this.data.cropBoxWidth, ratio);
    
    this.setData({
      currentRatio: ratio
    });
  },

  /**
   * 计算裁剪框大小
   */
  calculateCropBoxSize(baseWidth, ratio) {
    let width = baseWidth;
    let height = baseWidth;

    // 根据比例计算高度
    if (ratio === '4:3') {
      height = width * 3 / 4;
    } else if (ratio === '3:4') {
      height = width * 4 / 3;
    } else if (ratio === '16:9') {
      height = width * 9 / 16;
    } else if (ratio === '9:16') {
      height = width * 16 / 9;
    }

    this.setData({
      cropBoxWidth: width,
      cropBoxHeight: height
    });
  },

  /**
   * 裁剪框触摸开始事件
   */
  onCropBoxTouchStart(e) {
    this.setData({
      touchStartX: e.touches[0].clientX,
      touchStartY: e.touches[0].clientY,
      isDragging: true
    });
  },

  /**
   * 裁剪框触摸移动事件
   */
  onCropBoxTouchMove(e) {
    if (!this.data.isDragging) return;

    const { clientX, clientY } = e.touches[0];
    const deltaX = clientX - this.data.touchStartX;
    const deltaY = clientY - this.data.touchStartY;

    // 更新裁剪框位置
    this.setData({
      cropBoxTop: this.data.cropBoxTop + deltaY,
      cropBoxLeft: this.data.cropBoxLeft + deltaX,
      touchStartX: clientX,
      touchStartY: clientY
    });
  },

  /**
   * 裁剪框触摸结束事件
   */
  onCropBoxTouchEnd() {
    this.setData({
      isDragging: false
    });
  },

  /**
   * 重选图片
   */
  onReSelect() {
    wx.navigateBack();
  },

  /**
   * 确认裁剪
   */
  onConfirm() {
    const { imageSrc, cropBoxWidth, cropBoxHeight, cropBoxTop, cropBoxLeft, displayInfo, imageInfo } = this.data;

    wx.showLoading({
      title: '正在裁剪...'
    });

    // 使用Canvas 2D API进行图片裁剪
    wx.createSelectorQuery()
      .select('#cropCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        
        // 设置canvas实际尺寸
        canvas.width = cropBoxWidth;
        canvas.height = cropBoxHeight;

        // 创建图片对象
        const img = canvas.createImage();
        
        img.onload = () => {
          // 计算实际裁剪区域在原始图片上的坐标
          // 1. 减去图片的偏移量
          const actualX = cropBoxLeft - displayInfo.offsetX;
          const actualY = cropBoxTop - displayInfo.offsetY;
          
          // 2. 除以缩放比例，得到原始图片上的坐标
          const srcX = actualX / displayInfo.scale;
          const srcY = actualY / displayInfo.scale;
          const srcWidth = cropBoxWidth / displayInfo.scale;
          const srcHeight = cropBoxHeight / displayInfo.scale;
          
          // 绘制裁剪区域
          ctx.drawImage(img, srcX, srcY, srcWidth, srcHeight, 0, 0, cropBoxWidth, cropBoxHeight);
          
          // 导出裁剪后的图片
          wx.canvasToTempFilePath({
            canvas: canvas,
            width: cropBoxWidth,
            height: cropBoxHeight,
            success: (res) => {
              wx.hideLoading();
              
              // 将裁剪后的图片路径传递给上一个页面
              const pages = getCurrentPages();
              const prevPage = pages[pages.length - 2];
              
              if (prevPage) {
                prevPage.onImageCropped(res.tempFilePath);
              }
              
              // 返回上一页
              wx.navigateBack();
            },
            fail: (err) => {
              wx.hideLoading();
              console.error('裁剪失败:', err);
              wx.showToast({
                title: '裁剪失败',
                icon: 'none'
              });
            }
          });
        };
        
        img.onerror = () => {
          wx.hideLoading();
          console.error('图片加载失败');
          wx.showToast({
            title: '图片加载失败',
            icon: 'none'
          });
        };
        
        img.src = imageSrc;
      });
  }
});