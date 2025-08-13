// 获取DOM元素
const workStartTimeInput = document.getElementById('workStartTime');
const workEndTimeInput = document.getElementById('workEndTime');
const monthlySalaryInput = document.getElementById('monthlySalary');
// 移除了当前时间显示
const earnedMoneyDisplay = document.getElementById('earnedMoney');
const timeLeftDisplay = document.getElementById('timeLeft');

// 默认值
let workStartTime = '09:00';
let workEndTime = '18:00';
let monthlySalary = 8000;

// 存储上一次通知的小时和日期，避免重复通知
let lastNotifiedHour = -1;
let lastWorkDay = -1;
let lastMonth = -1;

// 存储上一次的工资整数部分
let lastEarnedMoneyInteger = 0;

// 检查是否有权限发送通知
function checkNotificationPermission() {
    if ('Notification' in window) {
        if (Notification.permission !== 'granted') {
            Notification.requestPermission();
        }
    }
}

// 发送系统通知
function sendNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body: body,
            icon: 'https://img.icons8.com/color/48/000000/money--v1.png'
        });
    }
}

// 计算每分钟工资
function calculateMinuteRate() {
    // 假设一个月工作22天，每天工作8小时
    const workDaysPerMonth = 22;
    const workHoursPerDay = 8;
    return monthlySalary / (workDaysPerMonth * workHoursPerDay * 60);
}

// 计算已经工作的分钟数
function calculateWorkedMinutes() {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentSecond = now.getSeconds();

    // 解析工作开始和结束时间
    const [startHour, startMinute] = workStartTime.split(':').map(Number);
    const [endHour, endMinute] = workEndTime.split(':').map(Number);

    // 如果当前时间在工作时间之前，返回0
    if (currentHour < startHour || (currentHour === startHour && currentMinute < startMinute)) {
        return 0;
    }

    // 如果当前时间在工作时间之后，返回全天工作时间
    if (currentHour > endHour || (currentHour === endHour && currentMinute > endMinute)) {
        return (endHour - startHour) * 60 + (endMinute - startMinute);
    }

    // 否则返回当前工作时间
    return (currentHour - startHour) * 60 + (currentMinute - startMinute) + currentSecond / 60;
}

// 计算离下班还有多少秒
function calculateTimeLeft() {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentSecond = now.getSeconds();

    // 解析工作结束时间
    const [endHour, endMinute] = workEndTime.split(':').map(Number);

    // 如果当前时间在工作时间之后，返回0
    if (currentHour > endHour || (currentHour === endHour && currentMinute > endMinute)) {
        return 0;
    }

    // 计算剩余时间（秒）
    return (endHour - currentHour) * 3600 + (endMinute - currentMinute) * 60 - currentSecond;
}

// 计算当月已工作天数的工资总和
function calculateMonthlyEarnings() {
    const now = new Date();
    const currentDate = now.getDate();
    const currentMonth = now.getMonth();

    // 如果是新的月份，重置记录
    if (currentMonth !== lastMonth) {
        lastMonth = currentMonth;
        localStorage.setItem('monthlyEarnings', '0');
    }

    // 获取存储的月工资
    let monthlyEarnings = parseFloat(localStorage.getItem('monthlyEarnings') || '0');

    // 如果是新的工作日，添加当天工资
    if (currentDate !== lastWorkDay && now.getHours() >= 18) {
        lastWorkDay = currentDate;
        const dailyEarnings = calculateMinuteRate() * calculateWorkedMinutes();
        monthlyEarnings += dailyEarnings;
        localStorage.setItem('monthlyEarnings', monthlyEarnings.toFixed(2));
    }

    return monthlyEarnings;
}

// 更新显示
function updateDisplay() {
    const now = new Date();
    // 移除了当前时间显示

    const workedMinutes = calculateWorkedMinutes();
    const minuteRate = calculateMinuteRate();
    const earnedMoney = workedMinutes * minuteRate;

    // 更新工资显示并添加动画
    const currentDisplayMoney = parseFloat(earnedMoneyDisplay.textContent.match(/\d+\.\d+/)[0]);
    if (Math.abs(currentDisplayMoney - earnedMoney) > 0.01) {
        earnedMoneyDisplay.textContent = `已挣¥${earnedMoney.toFixed(2)} RMB`;
        earnedMoneyDisplay.classList.add('updated');
        setTimeout(() => {
            earnedMoneyDisplay.classList.remove('updated');
        }, 500);

        // 检查工资整数部分是否增加
        const currentEarnedMoneyInteger = Math.floor(earnedMoney);
        if (currentEarnedMoneyInteger > lastEarnedMoneyInteger) {
            const coinsToAdd = currentEarnedMoneyInteger - lastEarnedMoneyInteger;
            const coinContainer = document.getElementById('coin-container');

            // 创建金币元素
            for (let i = 0; i < coinsToAdd; i++) {
                const coin = document.createElement('div');
                coin.classList.add('coin');
                coin.textContent = '💰';
                // 随机水平位置
                coin.style.left = Math.random() * 80 + 10 + '%';
                coinContainer.appendChild(coin);

                // 动画结束后移除金币元素
                setTimeout(() => {
                    coin.remove();
                }, 1000);
            }

            lastEarnedMoneyInteger = currentEarnedMoneyInteger;
        }
    }

    // 更新剩余时间显示
    const timeLeftSeconds = calculateTimeLeft();
    
    // 格式化剩余时间显示（时:分:秒）
    let timeLeftText;
    if (timeLeftSeconds <= 0) {
        timeLeftText = "00:00:00";
    } else {
        const hours = Math.floor(timeLeftSeconds / 3600);
        const minutes = Math.floor((timeLeftSeconds % 3600) / 60);
        const seconds = timeLeftSeconds % 60;
        
        // 格式化数字，确保两位数
        const formattedHours = hours.toString().padStart(2, '0');
        const formattedMinutes = minutes.toString().padStart(2, '0');
        const formattedSeconds = seconds.toString().padStart(2, '0');
        
        timeLeftText = `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
    }
    
    timeLeftDisplay.textContent = `距下班还有${timeLeftText}`;
    
    // 时间快用完时添加动画效果
    if (timeLeftSeconds < 900 && timeLeftSeconds > 0) { // 15分钟 = 900秒
        timeLeftDisplay.classList.add('running-out');
    } else {
        timeLeftDisplay.classList.remove('running-out');
    }

    // 检查是否需要发送整点通知
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentDate = now.getDate();

    if (currentMinute === 0 && currentHour !== lastNotifiedHour && currentHour >= 9 && currentHour <= 18) {
        lastNotifiedHour = currentHour;
        // 计算剩余时间并格式化
        const timeLeftSeconds = calculateTimeLeft();
        const hours = Math.floor(timeLeftSeconds / 3600);
        const minutes = Math.floor((timeLeftSeconds % 3600) / 60);
        const seconds = timeLeftSeconds % 60;
        const timeLeftText = `${hours}小时${minutes}分钟${seconds}秒`;
        
        sendNotification('工作时间提醒', `截至目前，您今天已赚得¥${earnedMoney.toFixed(2)}，还剩${timeLeftText}下班。`);
    }

    // 检查是否需要发送下班通知
    if (currentHour === 18 && currentMinute === 0 && currentDate !== lastWorkDay) {
        lastWorkDay = currentDate;
        sendNotification('下班通知', `恭喜您完成了一天的工作！今天共赚得¥${earnedMoney.toFixed(2)}。`);
        // 更新月工资
        calculateMonthlyEarnings();
    }

    // 检查是否需要发送上班通知
    if (currentHour === 9 && currentMinute === 0 && currentDate !== lastWorkDay) {
        const monthlyEarnings = calculateMonthlyEarnings();
        sendNotification('上班通知', `早上好！本月截至目前已赚得¥${monthlyEarnings.toFixed(2)}。`);
    }
}

// 监听设置变更
workStartTimeInput.addEventListener('change', () => {
    workStartTime = workStartTimeInput.value;
});

workEndTimeInput.addEventListener('change', () => {
    workEndTime = workEndTimeInput.value;
});

monthlySalaryInput.addEventListener('change', () => {
    monthlySalary = parseFloat(monthlySalaryInput.value);
});

// 初始化
checkNotificationPermission();
updateDisplay();
setInterval(updateDisplay, 1000);

// 添加页面加载动画
window.addEventListener('load', () => {
    document.body.classList.add('pulse-animation');
    setTimeout(() => {
        document.body.classList.remove('pulse-animation');
    }, 1000);
});