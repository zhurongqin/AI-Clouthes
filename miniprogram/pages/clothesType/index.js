// pages/clothesType/index.js
import { createStoreBindings } from 'mobx-miniprogram-bindings'
import stores from '../../store/index'
Page({

  /**
   * 页面的初始数据
   */
  data: {
    value:'',
    editedData:[],  // 保存编辑中的数据
    readDate:"false",
    typeNum:0,
    show:false,
    isLoading: false, // 加载状态
    hasUnsavedChanges: false, // 是否有未保存的更改
    tempType: null, // 临时保存新增的分类
    deletedIds: [], // 保存待删除的分类ID
    // mobx绑定的字段，添加默认值以防止undefined
    openid: '',
    clothesType: [],  // 分类列表，使用与WXML一致的变量名
    originalClothesType: [], // 原始数据快照，用于检查更改
    loading: false,
    error: null
  },
  
  // 输入框内容变化事件（本地保存，不立即提交）
  onInputChange(event) {
    const {id} = event.currentTarget.dataset;
    
    // 根据实际事件对象结构获取输入值
    let newTypeName = event.detail;
    
    // 确保newTypeName是字符串类型
    if (newTypeName && typeof newTypeName === 'object' && newTypeName.value !== undefined) {
      newTypeName = newTypeName.value;
    }
    newTypeName = newTypeName || '';
    
    // 检查是否有重复的typeName（不区分大小写）
    if (this.checkDuplicateTypeName(newTypeName, id)) {
      wx.showToast({
        title: '已有相同类型',
        icon: 'none',
        duration: 2000
      });
      
      // 清空当前输入框的值，让用户重新输入
      const clothesType = JSON.parse(JSON.stringify(this.data.clothesType || []));
      const index = clothesType.findIndex(item => item._id === id);
      if (index !== -1) {
        // 将输入框内容设置为空字符串
        clothesType[index].typeName = '';
        
        const updateData = {
          clothesType: clothesType
        };
        
        // 如果是临时分类，同步更新tempType
        if (id.startsWith('temp_') && this.data.tempType && this.data.tempType._id === id) {
          const updatedTempType = {
            ...this.data.tempType,
            typeName: ''
          };
          updateData.tempType = updatedTempType;
        }
        
        this.setData(updateData, () => {
          // 更新hasUnsavedChanges状态
          const hasUnsavedChanges = this.checkUnsavedChanges();
          this.setData({
            hasUnsavedChanges: hasUnsavedChanges
          }, () => {
            if (this.data.hasUnsavedChanges) {
              this.enableLeaveAlert();
            } else {
              this.disableLeaveAlert();
            }
          });
        });
      }
      return; // 阻止更新操作
    }
    
    // 确保我们操作的是页面本地数据的副本，不影响原始数据
    const clothesType = JSON.parse(JSON.stringify(this.data.clothesType || []));
    
    // 更新本地数据
    const index = clothesType.findIndex(item => item._id === id);
    if (index !== -1) {
      // 更新当前页面的数据
      clothesType[index].typeName = newTypeName;
      
      // 如果是临时分类，同步更新tempType
      const updateData = {
        clothesType: clothesType
      };
      
      if (id.startsWith('temp_') && this.data.tempType && this.data.tempType._id === id) {
        const updatedTempType = {
          ...this.data.tempType,
          typeName: newTypeName
        };
        updateData.tempType = updatedTempType;
      }
      
      // 先更新页面数据
      this.setData(updateData, () => {
        // 在回调中检查是否有未保存更改，确保使用更新后的数据
        const hasUnsavedChanges = this.checkUnsavedChanges();
        
        // 再次更新hasUnsavedChanges状态
        this.setData({
          hasUnsavedChanges: hasUnsavedChanges
        }, () => {
          if (this.data.hasUnsavedChanges) {
            this.enableLeaveAlert();
          } else {
            this.disableLeaveAlert();
          }
        });
      });
    }
  },
  
  // 检查是否有真正的未保存更改
  checkUnsavedChanges() {
    console.log('[DEBUG] 开始检查是否有未保存更改');
    
    // 检查是否有删除操作
    const hasDeletions = this.data.deletedIds && this.data.deletedIds.length > 0;
    console.log('[DEBUG] 删除操作数量:', hasDeletions ? this.data.deletedIds.length : 0);
    
    if (hasDeletions) {
      console.log('[DEBUG] 待删除ID列表:', this.data.deletedIds);
      return true;
    }
    
    // 检查 clothesType 数组中是否有实际的更改
    // 使用独立的原始数据快照，而不是实时的store数据
    const originalList = this.data.originalClothesType || [];
    const currentList = this.data.clothesType || [];
    
    console.log('[DEBUG] 原始快照列表:', JSON.parse(JSON.stringify(originalList)));
    console.log('[DEBUG] 当前列表:', JSON.parse(JSON.stringify(currentList)));
    
    console.log('[DEBUG] 原始快照列表长度:', originalList.length);
    console.log('[DEBUG] 当前列表长度:', currentList.length);
    
    // 检查是否有临时新增的分类（不是空的或者不是只有空名称的）
    const tempAdded = currentList.filter(item => 
      item._id.startsWith('temp_') && 
      item.typeName && 
      item.typeName.trim() !== ''
    );
    
    console.log('[DEBUG] 有效的临时新增数量:', tempAdded.length);
    if (tempAdded.length > 0) {
      console.log('[DEBUG] 临时新增的项目:', tempAdded);
      return true;
    }
    
    // 检查是否有修改的分类
    console.log('[DEBUG] 开始比较原始快照与当前列表的差异:');
    for (const currentItem of currentList) {
      if (currentItem._id.startsWith('temp_')) continue;
      
      const originalItem = originalList.find(item => item._id === currentItem._id);
      if (originalItem) {
        console.log('[DEBUG] 比较项目:', {
          id: currentItem._id,
          originalTypeName: originalItem.typeName,
          currentTypeName: currentItem.typeName,
          isDifferent: originalItem.typeName !== currentItem.typeName
        });
        
        // 如果在原始列表中找到了对应项，比较名称是否不同
        if (originalItem.typeName !== currentItem.typeName) {
          console.log('[DEBUG] 发现修改的项目:', {
            id: currentItem._id,
            oldName: originalItem.typeName,
            newName: currentItem.typeName
          });
          return true;
        }
      } else {
        console.log('[DEBUG] 在当前列表中找到新项目，不在原始快照中:', currentItem);
      }
    }
    
    // 检查是否有在当前列表中被删除的项目（在原始快照中有，但在当前列表中没有）
    const originalIds = new Set(originalList.map(item => item._id));
    const currentIds = new Set(currentList.map(item => item._id));
    
    for (const originalItem of originalList) {
      if (!currentIds.has(originalItem._id)) {
        console.log('[DEBUG] 发现从原始快照中删除的项目:', originalItem);
        return true;
      }
    }
    
    // 额外检查：比较两个列表的完整内容
    if (originalList.length !== currentList.length) {
      console.log('[DEBUG] 列表长度不同，存在变更');
      return true;
    }
    
    console.log('[DEBUG] 检查原始快照中的每一项与当前列表的对应项');
    for (const originalItem of originalList) {
      const currentItem = currentList.find(item => item._id === originalItem._id);
      if (currentItem) {
        // 比较所有字段，不仅仅是typeName
        const originalStr = JSON.stringify(originalItem);
        const currentStr = JSON.stringify(currentItem);
        
        console.log('[DEBUG] 项目比较详情:', {
          id: originalItem._id,
          original: originalItem,
          current: currentItem,
          isEqual: originalStr === currentStr
        });
        
        if (originalStr !== currentStr) {
          console.log('[DEBUG] 检测到数据变更:', {
            id: originalItem._id,
            original: originalItem,
            current: currentItem
          });
          return true;
        } else {
          console.log('[DEBUG] 项目数据一致，无变化:', originalItem._id, 
                     'Original:', originalItem.typeName, 
                     'Current:', currentItem.typeName);
        }
      }
    }
    
    console.log('[DEBUG] 没有发现未保存的更改');
    return false;
  },
editorType(editData){
   return wx.cloud.callFunction({
      name:'crud-clothesType',
      data:{
        action:'update',
        data:{
          id:editData.id,
          typeName:editData.newTypeName
        }
      }
    }).then(res=>{console.log('更新结果为',res.result);})
  },
  // 获取分类数据
  getClothesType(){
    console.log('[DEBUG] 开始获取分类数据');
    this.setData({ isLoading: true });
    
    wx.cloud.callFunction({
      name:"crud-clothesType",
      data:{
        action:'get',
        data:{
          page:1,  // 修改为小写，与云函数期望的参数名一致
          pageSize:10,
          openid:this.data.openid
        }
      }
      }).then(res=>{
        console.log('[DEBUG] 获取分类数据成功:', res.result);
        const typeData = res.result.data.data || [];
        const typeNum = typeData.length;
        
        this.setData({
          clothesType: typeData,
          typeNum: typeNum,
          show: typeNum === 0, // 只有当确实没有数据时才显示空状态
          isLoading: false,    // 加载完成
          hasUnsavedChanges: false, // 重置未保存状态
          deletedIds: [] // 重置删除列表
        });
        
        // 如果有临时新增的分类，添加到本地数据中
        if (this.data.tempType) {
          const updatedType = [...typeData, this.data.tempType];
          this.setData({
            clothesType: updatedType,
            typeNum: updatedType.length,
            show: false
          });
        }
      })
      .catch(err => {
        console.error('[DEBUG] 获取分类数据失败:', err);
        this.setData({
          isLoading: false,
          show: this.data.clothesType.length === 0
        });
      });
  },
  // 添加分类（本地临时添加，不立即提交）
  addType(){
    console.log('[DEBUG] 开始添加分类');
    
    // 检查是否已经有空的临时分类
    const emptyTempType = this.data.clothesType.find(item => 
      item._id.startsWith('temp_') && 
      (!item.typeName || item.typeName.trim() === '')
    );
    
    if (emptyTempType) {
      wx.showToast({
        title: '请先完成当前新建的标签',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    // 生成临时ID
    const tempId = 'temp_' + Date.now();
    
    // 创建临时分类数据
    const newTempType = {
      _id: tempId,
      typeName: '',  // 默认为空，此时不应该标记为有更改
      openid: stores.authStore.openid
    };
    
    // 添加到本地数据
    const updatedType = [...(this.data.clothesType || []), newTempType];
    
    // 添加临时分类本身不应立即标记为未保存更改，除非用户输入了内容
    // 但为了触发离开页面提醒，我们可以设置 hasUnsavedChanges 为 true
    // 因为用户添加了新项意味着可能会有更改
    const hasRealChanges = this.checkUnsavedChanges();
    
    this.setData({
      clothesType: updatedType, // 保持兼容旧代码
      typeNum: updatedType.length,
      show: false, // 有数据了，不显示空状态
      hasUnsavedChanges: hasRealChanges,
      tempType: newTempType // 保存临时分类信息
    }, () => {
      // 数据更新后，根据实际情况启用或禁用离开页面提醒
      console.log('[DEBUG] 添加分类后hasUnsavedChanges状态:', this.data.hasUnsavedChanges);
      if (this.data.hasUnsavedChanges) {
        console.log('[DEBUG] 启用离开提醒');
        this.enableLeaveAlert();
      } else {
        console.log('[DEBUG] 禁用离开提醒');
        this.disableLeaveAlert();
      }
    });
    
    console.log('[DEBUG] 本地添加临时分类:', newTempType);
    
    // 自动聚焦到新添加的输入框
    setTimeout(() => {
      const inputId = `type-input-${tempId}`;
      wx.createSelectorQuery().select(`#${inputId}`)
        .fields({ node: true })
        .exec((res) => {
          if (res[0] && res[0].node) {
            res[0].node.focus();
          }
        });
    }, 300);
  },

  // 检查分类名称是否已存在（排除当前编辑项）
  checkDuplicateTypeName(newTypeName, currentId) {
    const trimmedNewTypeName = newTypeName.trim();
    if (!trimmedNewTypeName) return false; // 空名称不算重复
    
    // 检查当前页面数据中是否有除当前项外的重复typeName（不区分大小写）
    const duplicateItem = this.data.clothesType.find(item => 
      item._id !== currentId &&  // 排除当前正在编辑的项目
      item.typeName && 
      item.typeName.trim().toLowerCase() === trimmedNewTypeName.toLowerCase()
    );
    
    return !!duplicateItem;
  },
  // 删除分类（本地删除，不立即提交）
  deletType(event){
    const {id} = event.currentTarget.dataset;
    console.log('[DEBUG] 开始删除分类:', id);
    
    // 检查是否是临时分类
    const isTempType = id.startsWith('temp_');
    console.log('[DEBUG] 是否为临时分类:', isTempType);
    
    // 如果是临时分类，直接删除
    if (isTempType) {
      this.deleteItem(id, isTempType);
      return;
    }
    
    // 检查是否有关联的服装数据
    this.checkAssociatedData(id, (hasAssociated) => {
      console.log('[DEBUG] 关联数据检查结果:', hasAssociated);
      if (hasAssociated) {
        // 有关联数据，显示提示
        wx.showToast({
          title: '该标签已关联服装数据，不能删除',
          icon: 'none',
          duration: 2000
        });
        return;
      }
      
      // 检查是否是最后一个分类
      const isLastItem = this.data.clothesType.length === 1;
      console.log('[DEBUG] 是否为最后一个项目:', isLastItem);
      
      // 如果是最后一个分类，显示确认弹窗
      if (isLastItem) {
        wx.showModal({
          title: '确认删除',
          content: '您确定要删除最后一个标签吗？',
          success: (res) => {
            console.log('[DEBUG] 用户删除确认结果:', res);
            if (res.confirm) {
              // 用户确认删除，执行删除并立即保存
              console.log('[DEBUG] 用户确认删除最后一个分类');
              this.deleteAndSaveLastItem(id);
            } else if (res.cancel) {
              // 用户取消删除
              console.log('用户取消删除最后一个分类');
            }
          }
        });
      } else {
        // 不是最后一个分类，执行普通删除
        console.log('[DEBUG] 执行普通删除');
        this.deleteItem(id, isTempType);
      }
    });
  },
  
  // 删除并立即保存最后一个分类
  deleteAndSaveLastItem(id) {
    console.log('[DEBUG] 删除并立即保存最后一个分类:', id);
    // 使用通用的删除逻辑
    this.deleteItem(id, false);
    
    // 立即保存更改
    wx.showLoading({ title: '删除中...' });
    this.saveChanges()
      .then(() => {
        wx.hideLoading();
        wx.showToast({ 
          title: '删除成功', 
          icon: 'success' 
        });
      })
      .catch((error) => {
        wx.hideLoading();
        console.error('删除分类失败:', error);
        wx.showToast({ 
          title: '删除失败', 
          icon: 'error' 
        });
      });
  },
  
  // 普通删除逻辑
  deleteItem(id, isTempType) {
    console.log('[DEBUG] 执行删除操作，ID:', id, '是否为临时分类:', isTempType);
    // 从本地数据中删除
    const updatedType = this.data.clothesType.filter(item => item._id !== id);
    
    // 准备更新数据
    const updateData = {
      clothesType: updatedType, // 保持兼容旧代码
      typeNum: updatedType.length,
      show: updatedType.length === 0, // 如果没有数据了，显示空状态
      // 删除操作总是标记为未保存更改，因为需要同步到服务器
      hasUnsavedChanges: true
    };
    
    // 如果是正式分类（非临时），记录待删除的ID
    if (!isTempType) {
      const deletedIds = [...this.data.deletedIds];
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        updateData.deletedIds = deletedIds;
      }
    }
    
    // 如果删除的是临时分类，清除tempType
    if (isTempType && this.data.tempType && this.data.tempType._id === id) {
      updateData.tempType = null;
    }
    
    this.setData(updateData, () => {
      // 数据更新后启用离开页面提醒
      console.log('[DEBUG] 删除后更新数据完成，启用离开提醒');
      this.enableLeaveAlert();
    });
    
    console.log('[DEBUG] 本地删除分类成功，当前删除列表:', updateData.deletedIds || this.data.deletedIds);
  },
  
  // 检查分类是否关联了服装数据
  checkAssociatedData(categoryId, callback) {
    console.log('[DEBUG] 检查分类是否关联数据:', categoryId);
    
    // 获取分类名称（因为服装数据中保存的是分类名称）
    const category = this.data.clothesType.find(item => item._id === categoryId);
    if (!category) {
      console.log('[DEBUG] 未找到分类信息');
      callback(false);
      return;
    }
    
    // 使用stores中的openid，而不是页面数据中的openid
    const openid = stores.authStore.openid;
    if (!openid) {
      console.error('[DEBUG] 无法获取到有效的openid');
      callback(false);
      return;
    }
    
    console.log('[DEBUG] 检查的分类:', category);
    console.log('[DEBUG] 使用的openid:', openid);
    
    wx.cloud.callFunction({
      name: 'crud-clothesData',
      data: {
        action: 'get',
        data: {
          selectedCategory: category.typeName,
          openid: openid  // 使用从stores获取的openid
        }
      },
      success: (res) => {
        console.log('[DEBUG] 关联数据查询结果:', res);
        const hasAssociated = res.result.data && res.result.data.data && res.result.data.data.length > 0;
        console.log('[DEBUG] 是否有关联数据:', hasAssociated);
        if (hasAssociated) {
          console.log('[DEBUG] 关联的服装数据:', res.result.data.data);
        }
        callback(hasAssociated);
      },
      fail: (err) => {
        console.error('[DEBUG] 检查关联数据失败:', err);
        // 出错时默认允许删除
        callback(false);
      }
    });
  },
  
  // 保存所有更改
  saveChanges(reloadData = true){
    console.log('[DEBUG] 开始保存更改，reloadData:', reloadData);
    // 使用更精确的检查方法
    if (!this.checkUnsavedChanges()) {
      console.log('[DEBUG] 没有需要保存的更改');
      // 即使没有需要保存的更改，也要确保状态重置
      this.setData({ hasUnsavedChanges: false });
      // 同时禁用离开提醒
      this.disableLeaveAlert();
      return Promise.resolve();
    }
    
    wx.showLoading({ title: '保存中...' });
    
    const promises = [];
    const updatedClothesType = this.data.clothesType;
    const openid = stores.authStore.openid;
    
    console.log('[DEBUG] 将要保存的更新数据:', updatedClothesType);
    console.log('[DEBUG] 待删除的ID列表:', this.data.deletedIds);
    
    updatedClothesType.forEach(item => {
      // 只有当临时分类有有效名称时才添加
      if (item._id.startsWith('temp_') && item.typeName && item.typeName.trim()) {
        console.log('[DEBUG] 添加临时分类到保存队列:', item);
        const addPromise = stores.clothesTypeStore.addClothesType(
          openid,
          item.typeName.trim()
        ).catch(err => {
          console.error('[DEBUG] 添加分类失败:', err);
          throw err;
        });
        promises.push(addPromise);
      }
    });
    
    // 获取原始列表用于比较
    const originalList = stores.clothesTypeStore.list || [];
    
    updatedClothesType.forEach(item => {
      if (item._id.startsWith('temp_')) return;
      // 检查该项是否在原始列表中存在且名称已更改
      const originalItem = originalList.find(original => original._id === item._id);
      if (originalItem && originalItem.typeName !== item.typeName) {
        console.log('[DEBUG] 更新分类到保存队列:', {
          id: item._id,
          oldName: originalItem.typeName,
          newName: item.typeName
        });
        // 只有当名称确实改变了才进行更新
        const updatePromise = stores.clothesTypeStore.updateClothesType(
          item._id,
          item.typeName.trim()
        ).catch(err => {
          console.error('[DEBUG] 更新分类失败:', err);
          throw err;
        });
        promises.push(updatePromise);
      }
    });
    
    if (this.data.deletedIds && this.data.deletedIds.length > 0) {
      this.data.deletedIds.forEach(id => {
        console.log('[DEBUG] 删除分类到保存队列:', id);
        const deletePromise = stores.clothesTypeStore.deleteClothesType(id)
          .catch(err => {
            console.error('[DEBUG] 删除分类失败:', err);
            throw err;
          });
        promises.push(deletePromise);
      });
    }
    
    if (promises.length === 0) {
      console.log('[DEBUG] 没有待处理的更改');
      wx.hideLoading();
      this.setData({ hasUnsavedChanges: false });
      // 同时禁用离开提醒
      this.disableLeaveAlert();
      return Promise.resolve();
    }
    
    console.log('[DEBUG] 总共', promises.length, '个待处理的Promise');
    
    return Promise.all(promises)
      .then(results => {
        console.log('[DEBUG] 所有保存操作完成，结果:', results);
        wx.hideLoading();
        
        // 再更新store数据
        const openid = stores.authStore.openid;
        if (openid) {
          console.log('[DEBUG] 开始获取最新数据');
          // 等待数据获取完成
          return stores.clothesTypeStore.fetchClothesType(openid);
        }
        return Promise.resolve(); // 如果没有openid则直接resolve
      })
      .then(() => {
        // 在数据获取完成后，更新页面数据与store保持一致
        const updatedList = stores.clothesTypeStore.list || [];
        
        // 重置页面状态
        this.setData({ 
          tempType: null,
          deletedIds: [],
          hasUnsavedChanges: false,  // 确保保存后将hasUnsavedChanges设为false
          clothesType: updatedList,  // 与store保持一致
          typeNum: updatedList.length
        });
        
        // 禁用离开提醒
        this.disableLeaveAlert();
        
        console.log('[DEBUG] 保存成功，页面数据已更新');
        wx.showToast({ title: '保存成功', icon: 'success' });
        return Promise.resolve();
      })
      .catch(err => {
        console.error('[DEBUG] 保存失败:', err);
        wx.hideLoading();
        wx.showToast({ title: '保存失败', icon: 'none' });
        throw err;
      });
  },
  /**
   * 生命周期函数--监听页面加载
   */
  
  onLoad(options) {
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
    })
    
    // 直接从store获取openid
    const openid = stores.authStore.openid;
    
    // 重置未保存状态
    this.setData({ 
      isLoading: true,
      hasUnsavedChanges: false 
    });
    
    if (openid) {
      if (stores.clothesTypeStore.list && stores.clothesTypeStore.list.length > 0) {
        // 使用深拷贝确保页面数据与store数据物理隔离
        const clothesTypeCopy = JSON.parse(JSON.stringify(stores.clothesTypeStore.list));
        this.setData({
          clothesType: clothesTypeCopy,
          // 创建原始数据快照，与store完全隔离
          originalClothesType: JSON.parse(JSON.stringify(stores.clothesTypeStore.list)),
          isLoading: false,
          show: false
        }, () => {
          // 初始化完成后，确保离开提醒处于关闭状态（因为刚加载时没有未保存更改）
          this.disableLeaveAlert();
        });
      } else {
        stores.clothesTypeStore.fetchClothesType(openid).then(() => {
          // 使用深拷贝确保页面数据与store数据物理隔离
          const clothesTypeCopy = JSON.parse(JSON.stringify(stores.clothesTypeStore.list));
          this.setData({
            clothesType: clothesTypeCopy,
            // 创建原始数据快照，与store完全隔离
            originalClothesType: JSON.parse(JSON.stringify(stores.clothesTypeStore.list)),
            isLoading: false,
            show: clothesTypeCopy.length === 0
          }, () => {
            // 初始化完成后，确保离开提醒处于关闭状态
            this.disableLeaveAlert();
          });
        }).catch(err => {
          this.setData({ isLoading: false, show: true });
        });
      }
    } else {
      this.setData({ isLoading: false, show: true });
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    const openid = stores.authStore.openid;
    const storeList = stores.clothesTypeStore.list;
    const storeLoading = stores.clothesTypeStore.loading;
    
    // 为了避免覆盖用户正在编辑的数据，只在必要时更新页面数据
    // 保留原有的页面数据，包括用户编辑的内容
    const currentClothesType = this.data.clothesType || [];
    const currentOriginalClothesType = this.data.originalClothesType || [];
    
    // 确保临时状态不被覆盖
    this.setData({
      isLoading: storeLoading || false,
      show: !(currentClothesType && Array.isArray(currentClothesType) && currentClothesType.length > 0),
      // 保留用户编辑的数据，而不是从store重新获取
      clothesType: currentClothesType,
      // 保持原始数据快照不变
      originalClothesType: currentOriginalClothesType,
      // 每次显示页面时都检查是否有未保存更改
      hasUnsavedChanges: this.checkUnsavedChanges()
    }, () => {
      // 页面数据设置完成后，根据是否有未保存更改决定是否启用离开提醒
      if (this.checkUnsavedChanges()) {
        this.enableLeaveAlert();
      } else {
        this.disableLeaveAlert();
      }
    });
    
    // 只在store中没有数据且未处于加载状态时才获取数据
    if (openid && (!storeList || storeList.length === 0) && !storeLoading) {
      stores.clothesTypeStore.fetchClothesType(openid).then(() => {
        const clothesTypeCopy = JSON.parse(JSON.stringify(stores.clothesTypeStore.list));
        this.setData({
          clothesType: clothesTypeCopy,
          originalClothesType: JSON.parse(JSON.stringify(stores.clothesTypeStore.list)),
          isLoading: false,
          show: clothesTypeCopy.length === 0,
          hasUnsavedChanges: this.checkUnsavedChanges()
        }, () => {
          // 数据加载完成后，根据是否有未保存更改决定是否启用离开提醒
          if (this.checkUnsavedChanges()) {
            this.enableLeaveAlert();
          } else {
            this.disableLeaveAlert();
          }
        });
      });
    }
  },

  // 检查是否有真正的未保存更改
  checkUnsavedChanges() {
    // 检查是否有删除操作
    const hasDeletions = this.data.deletedIds && this.data.deletedIds.length > 0;
    
    if (hasDeletions) {
      return true;
    }
    
    // 检查 clothesType 数组中是否有实际的更改
    // 使用独立的原始数据快照，而不是实时的store数据
    const originalList = this.data.originalClothesType || [];
    const currentList = this.data.clothesType || [];
    
    // 检查是否有临时新增的分类（不是空的或者不是只有空名称的）
    const tempAdded = currentList.filter(item => 
      item._id.startsWith('temp_') && 
      item.typeName && 
      item.typeName.trim() !== ''
    );
    
    if (tempAdded.length > 0) {
      return true;
    }
    
    // 检查是否有修改的分类
    for (const currentItem of currentList) {
      if (currentItem._id.startsWith('temp_')) continue;
      
      const originalItem = originalList.find(item => item._id === currentItem._id);
      if (originalItem) {
        // 如果在原始列表中找到了对应项，比较名称是否不同
        if (originalItem.typeName !== currentItem.typeName) {
          return true;
        }
      } else {
        // 在当前列表中找到新项目，不在原始快照中
        return true;
      }
    }
    
    // 检查是否有在当前列表中被删除的项目（在原始快照中有，但在当前列表中没有）
    const originalIds = new Set(originalList.map(item => item._id));
    const currentIds = new Set(currentList.map(item => item._id));
    
    for (const originalItem of originalList) {
      if (!currentIds.has(originalItem._id)) {
        return true;
      }
    }
    
    // 额外检查：比较两个列表的完整内容
    if (originalList.length !== currentList.length) {
      return true;
    }
    
    for (const originalItem of originalList) {
      const currentItem = currentList.find(item => item._id === originalItem._id);
      if (currentItem) {
        // 比较所有字段，不仅仅是typeName
        const originalStr = JSON.stringify(originalItem);
        const currentStr = JSON.stringify(currentItem);
        
        if (originalStr !== currentStr) {
          return true;
        }
      }
    }
    
    return false;
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 页面隐藏时禁用离开页面提醒
    this.disableLeaveAlert();
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 在页面卸载前检查是否有未保存的更改
    const hasRealChanges = this.checkUnsavedChanges();
    
    // 如果有未保存的更改，尝试保存并在保存完成后刷新上一页
    if (hasRealChanges) {
      // 使用Promise处理保存操作，确保异步操作的正确执行
      const savePromise = this.saveChanges();
      
      savePromise.then(() => {
        const pages = getCurrentPages();
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2];
          if (prevPage && typeof prevPage.getClothesType === 'function') {
            // 确保在保存完成后才调用上一页的数据刷新
            prevPage.getClothesType(true);
          }
        }
      }).catch(err => {
        console.error('页面卸载时保存失败:', err);
      });
      
      // 等待保存完成后再清理绑定
      savePromise.finally(() => {
        if (this.storeBindings) {
          this.storeBindings.destroyStoreBindings();
        }
      });
    } else {
      // 如果没有未保存的更改，直接清理绑定
      if (this.storeBindings) {
        this.storeBindings.destroyStoreBindings();
      }
    }
  },

  /**
   * 启用页面离开前的提醒
   */
  enableLeaveAlert() {
    // 检查微信版本是否支持enableAlertBeforeUnload
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({
        message: '目前标签有更改，是否保存所有更改？',
        success: () => {
          console.log('启用页面离开提醒成功');
        },
        fail: (err) => {
          console.error('启用页面离开提醒失败:', err);
        }
      });
    }
  },

  /**
   * 禁用页面离开前的提醒
   */
  disableLeaveAlert() {
    // 检查微信版本是否支持disableAlertBeforeUnload
    if (wx.disableAlertBeforeUnload) {
      wx.disableAlertBeforeUnload({
        success: () => {
          console.log('禁用页面离开提醒成功');
        },
        fail: (err) => {
          console.error('禁用页面离开提醒失败:', err);
        }
      });
    }
  },
  
  // 页面离开前检查并保存未保存的更改
  checkAndSaveBeforeLeave(isUnload) {
    // 使用更精确的检查方法
    if (this.checkUnsavedChanges()) {
      wx.showLoading({ title: '保存中...' });
      this.saveChanges().then(() => {
        wx.hideLoading();
        wx.showToast({ title: '保存成功', icon: 'success' });
        const pages = getCurrentPages();
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2];
          if (prevPage && typeof prevPage.getClothesType === 'function') {
            prevPage.getClothesType(true);
          }
        }
      }).catch(() => {
        wx.hideLoading();
        wx.showToast({ title: '保存失败', icon: 'none' });
      });
    } else {
      this.setData({ hasUnsavedChanges: false });
      // 即使没有未保存更改，也要禁用离开提醒
      this.disableLeaveAlert();
    }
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