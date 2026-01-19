// 云函数入口文件
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV }) // 使用当前云环境
const db = cloud.database()
const _ = db.command

// 第三方抠图API配置
const REMOVE_BG_API = 'http://115.159.43.168:5000/api/remove-bg/base64'

// 云函数入口函数
exports.main = async (event, context) => {
  console.log('processImageTasks云函数被调用', event)
  try {
    let tasks = []
    
    // 如果传入了taskId，则处理单个任务
    if (event.taskId) {
      console.log('处理单个任务:', event.taskId)
      const task = await db.collection('clothesImageTasks').doc(event.taskId).get()
      if (task.data) {
        tasks = [task.data]
      }
    } else {
      // 否则处理所有待处理任务
      console.log('开始查询待处理任务')
      const queryRes = await db.collection('clothesImageTasks')
        .where({
          status: 'pending'
        })
        .limit(3) // 减少每次处理的任务数量
        .get()
      console.log('任务查询结果', queryRes.data)
      tasks = queryRes.data
    }
    
    console.log('待处理任务数量:', tasks.length)
    
    // 2. 处理每个任务
    for (const task of tasks) {
      await processSingleTask(task)
    }
    
    return { code: 200, msg: '任务处理完成', data: { processed: tasks.length } }
  } catch (error) {
    console.error('处理任务失败', error)
    return { code: 500, msg: error.message, data: null }
  }
}

// 处理单个任务
async function processSingleTask(task) {
  try {
    // 更新任务状态为处理中
    console.log('开始处理任务',task)
    await db.collection('clothesImageTasks').doc(task._id).update({
      data: {
        status: 'processing',
        processTime: db.serverDate()
      }
    })
    
    // 1. 下载原图
    const downloadRes = await cloud.downloadFile({
      fileID: task.originalFileID
    })
    console.log('下载图片成功',downloadRes)
    // 2. 将原图转为base64
    const fileBase64 = downloadRes.fileContent.toString('base64')
    
    // 3. 调用第三方抠图API（添加重试机制）
    let removeBgResult;
    const maxRetries = 3;
    let retryCount = 0;
    let apiError;
    
    while (retryCount < maxRetries) {
      console.log('正在抠图....')
      try {
        removeBgResult = await axios.post(REMOVE_BG_API, 
          `"${fileBase64}"`,
          {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000 // 抠图API超时设置
          }
        );
        break; // 成功获取结果，跳出循环
      } catch (error) {
        retryCount++;
        apiError = error;
        console.log(`第${retryCount}次重试抠图API失败:`, error.message);
        if (retryCount >= maxRetries) {
          throw new Error(`抠图API调用失败，已重试${maxRetries}次: ${error.message}`);
        }
        // 等待1秒后重试
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    if(removeBgResult.data.code !== 0) {
      throw new Error(`抠图失败: ${removeBgResult.data.msg}`)
    }
    
    // 4. 上传抠图后的图片
    const base64Image = removeBgResult.data.image_base64
    const pureBase64 = base64Image.replace(/^data:image\/(png|jpg|jpeg);base64,/, '')
    const removeBgFileBuffer = Buffer.from(pureBase64, 'base64')
    
    // 生成新的文件名
    const fileExt = task.originalCloudPath.split('.').pop()
    const newCloudPath = task.originalCloudPath.replace(`.${fileExt}`, `_removebg.${fileExt}`)
    
    const uploadRes = await cloud.uploadFile({
      fileContent: removeBgFileBuffer,
      cloudPath: newCloudPath  
    })
    
    // 5. 更新任务状态为成功
    await db.collection('clothesImageTasks').doc(task._id).update({
      data: {
        status: 'success',
        resultFileID: uploadRes.fileID,
        completeTime: db.serverDate()
      }
    })
    
    console.log(`任务${task._id}处理成功`)
    
  } catch (error) {
    console.error(`任务${task._id}处理失败`, error)
    
    // 更新任务状态为失败
    await db.collection('clothesImageTasks').doc(task._id).update({
      data: {
        status: 'failed',
        errorMessage: error.message,
        completeTime: db.serverDate()
      }
    })
  }
}