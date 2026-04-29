/**
 * 游戏状态管理模块
 * 管理游戏的整体状态，包括关卡、分数、星星收集等
 */

// 游戏状态枚举
export const GameStatus = {
    READY: 'ready',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    GAME_OVER: 'game_over'
};

export class GameState {
    constructor() {
        // 游戏状态
        this.status = GameStatus.READY;
        
        // 关卡信息
        this.currentLevel = 1;
        
        // 分数系统
        this.score = 0;
        this.baseScore = 100; // 基础关卡分数
        this.starBonus = 50; // 每个星星的奖励分数
        this.trapPenalty = 30; // 触碰陷阱的扣分
        
        // 星星收集
        this.totalStars = 0;
        this.collectedStars = 0;
        
        // 游戏时间
        this.startTime = 0;
        this.elapsedTime = 0;
        
        // 消息系统
        this.message = '';
        this.messageTimeout = null;
        
        // 事件回调
        this.onStatusChange = null;
        this.onScoreChange = null;
        this.onStarsChange = null;
        this.onMessageChange = null;
    }

    /**
     * 初始化新关卡
     * @param {number} totalStars - 本关总星星数
     */
    initLevel(totalStars) {
        this.totalStars = totalStars;
        this.collectedStars = 0;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.status = GameStatus.PLAYING;
        
        this._triggerStatusChange();
        this._triggerStarsChange();
    }

    /**
     * 开始游戏
     */
    startGame() {
        this.status = GameStatus.PLAYING;
        this.startTime = Date.now();
        this._triggerStatusChange();
    }

    /**
     * 暂停游戏
     */
    pauseGame() {
        if (this.status === GameStatus.PLAYING) {
            this.status = GameStatus.PAUSED;
            this.elapsedTime = Date.now() - this.startTime;
            this._triggerStatusChange();
        }
    }

    /**
     * 继续游戏
     */
    resumeGame() {
        if (this.status === GameStatus.PAUSED) {
            this.status = GameStatus.PLAYING;
            this.startTime = Date.now() - this.elapsedTime;
            this._triggerStatusChange();
        }
    }

    /**
     * 完成当前关卡
     * @returns {number} 本关获得的分数
     */
    completeLevel() {
        this.status = GameStatus.LEVEL_COMPLETE;
        
        // 计算关卡分数
        const timeBonus = Math.max(0, 100 - Math.floor(this.getElapsedTime() / 1000));
        const levelScore = this.baseScore + (this.collectedStars * this.starBonus) + timeBonus;
        
        this.score += levelScore;
        this.currentLevel++;
        
        this._triggerStatusChange();
        this._triggerScoreChange();
        
        return levelScore;
    }

    /**
     * 收集星星
     * @returns {number} 获得的分数
     */
    collectStar() {
        if (this.collectedStars < this.totalStars) {
            this.collectedStars++;
            const bonus = this.starBonus;
            this.score += bonus;
            
            this._triggerStarsChange();
            this._triggerScoreChange();
            
            return bonus;
        }
        return 0;
    }

    /**
     * 触碰陷阱
     * @returns {number} 扣除的分数
     */
    hitTrap() {
        const penalty = Math.min(this.score, this.trapPenalty);
        this.score -= penalty;
        
        this._triggerScoreChange();
        
        return penalty;
    }

    /**
     * 检查是否收集了所有星星
     * @returns {boolean}
     */
    areAllStarsCollected() {
        return this.collectedStars >= this.totalStars;
    }

    /**
     * 获取已用时间
     * @returns {number} 毫秒数
     */
    getElapsedTime() {
        if (this.status === GameStatus.PLAYING) {
            return Date.now() - this.startTime;
        }
        return this.elapsedTime;
    }

    /**
     * 显示消息
     * @param {string} message - 消息内容
     * @param {number} duration - 显示时间（毫秒）
     */
    showMessage(message, duration = 2000) {
        this.message = message;
        
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
        
        this._triggerMessageChange();
        
        if (duration > 0) {
            this.messageTimeout = setTimeout(() => {
                this.message = '';
                this._triggerMessageChange();
            }, duration);
        }
    }

    /**
     * 重置游戏状态
     */
    reset() {
        this.status = GameStatus.READY;
        this.currentLevel = 1;
        this.score = 0;
        this.totalStars = 0;
        this.collectedStars = 0;
        this.startTime = 0;
        this.elapsedTime = 0;
        this.message = '';
        
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
            this.messageTimeout = null;
        }
        
        this._triggerStatusChange();
        this._triggerScoreChange();
        this._triggerStarsChange();
        this._triggerMessageChange();
    }

    /**
     * 重置当前关卡
     */
    resetCurrentLevel() {
        this.collectedStars = 0;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.status = GameStatus.PLAYING;
        
        this._triggerStatusChange();
        this._triggerStarsChange();
    }

    /**
     * 触发状态改变回调
     */
    _triggerStatusChange() {
        if (typeof this.onStatusChange === 'function') {
            this.onStatusChange(this.status);
        }
    }

    /**
     * 触发分数改变回调
     */
    _triggerScoreChange() {
        if (typeof this.onScoreChange === 'function') {
            this.onScoreChange(this.score);
        }
    }

    /**
     * 触发星星改变回调
     */
    _triggerStarsChange() {
        if (typeof this.onStarsChange === 'function') {
            this.onStarsChange(this.collectedStars, this.totalStars);
        }
    }

    /**
     * 触发消息改变回调
     */
    _triggerMessageChange() {
        if (typeof this.onMessageChange === 'function') {
            this.onMessageChange(this.message);
        }
    }

    /**
     * 获取游戏状态的完整信息
     * @returns {Object}
     */
    getStateInfo() {
        return {
            status: this.status,
            currentLevel: this.currentLevel,
            score: this.score,
            totalStars: this.totalStars,
            collectedStars: this.collectedStars,
            elapsedTime: this.getElapsedTime(),
            message: this.message
        };
    }
}
