/**
 * 角色控制模块
 * 管理玩家的移动、动画和状态
 */

// 方向枚举
export const Direction = {
    UP: 'up',
    DOWN: 'down',
    LEFT: 'left',
    RIGHT: 'right',
    NONE: 'none'
};

export class Player {
    constructor() {
        // 位置
        this.x = 0;
        this.y = 0;
        
        // 速度
        this.baseSpeed = 1;
        this.currentSpeed = this.baseSpeed;
        
        // 移动状态
        this.isMoving = false;
        this.direction = Direction.NONE;
        
        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationInterval = 150; // 毫秒
        
        // 减速效果
        this.slowEffectActive = false;
        this.slowEffectTimer = 0;
        this.slowEffectDuration = 3000; // 毫秒
        this.slowSpeedMultiplier = 0.5; // 减速倍数
        
        // 事件回调
        this.onMove = null;
        this.onDirectionChange = null;
        this.onSlowEffectStart = null;
        this.onSlowEffectEnd = null;
    }

    /**
     * 初始化玩家位置
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    init(x, y) {
        this.x = x;
        this.y = y;
        this.direction = Direction.NONE;
        this.isMoving = false;
        this.animationFrame = 0;
        
        // 重置减速效果
        this.slowEffectActive = false;
        this.slowEffectTimer = 0;
        this.currentSpeed = this.baseSpeed;
    }

    /**
     * 尝试移动
     * @param {string} direction - 移动方向
     * @param {Function} canMove - 检查是否可以移动的回调函数
     * @returns {boolean} 是否成功移动
     */
    tryMove(direction, canMove) {
        let newX = this.x;
        let newY = this.y;
        
        switch (direction) {
            case Direction.UP:
                newY -= 1;
                break;
            case Direction.DOWN:
                newY += 1;
                break;
            case Direction.LEFT:
                newX -= 1;
                break;
            case Direction.RIGHT:
                newX += 1;
                break;
            default:
                return false;
        }
        
        // 检查是否可以移动
        if (typeof canMove === 'function' && !canMove(newX, newY)) {
            this.isMoving = false;
            return false;
        }
        
        // 更新方向
        if (this.direction !== direction) {
            this.direction = direction;
            this._triggerDirectionChange(direction);
        }
        
        // 更新位置
        this.x = newX;
        this.y = newY;
        this.isMoving = true;
        
        // 触发移动事件
        this._triggerMove(newX, newY);
        
        return true;
    }

    /**
     * 停止移动
     */
    stopMoving() {
        this.isMoving = false;
    }

    /**
     * 传送玩家到指定位置
     * @param {number} x - 目标X坐标
     * @param {number} y - 目标Y坐标
     */
    teleport(x, y) {
        this.x = x;
        this.y = y;
        this._triggerMove(x, y);
    }

    /**
     * 应用减速效果
     */
    applySlowEffect() {
        if (!this.slowEffectActive) {
            this.slowEffectActive = true;
            this.slowEffectTimer = this.slowEffectDuration;
            this.currentSpeed = this.baseSpeed * this.slowSpeedMultiplier;
            this._triggerSlowEffectStart();
        } else {
            // 重置减速计时器
            this.slowEffectTimer = this.slowEffectDuration;
        }
    }

    /**
     * 更新游戏状态（用于处理动画和减速效果）
     * @param {number} deltaTime - 时间增量（毫秒）
     */
    update(deltaTime) {
        // 更新动画帧
        if (this.isMoving) {
            this.animationTimer += deltaTime;
            if (this.animationTimer >= this.animationInterval) {
                this.animationTimer -= this.animationInterval;
                this.animationFrame = (this.animationFrame + 1) % 4; // 4帧动画
            }
        } else {
            this.animationFrame = 0;
        }
        
        // 更新减速效果
        if (this.slowEffectActive) {
            this.slowEffectTimer -= deltaTime;
            if (this.slowEffectTimer <= 0) {
                this.slowEffectActive = false;
                this.currentSpeed = this.baseSpeed;
                this._triggerSlowEffectEnd();
            }
        }
    }

    /**
     * 获取当前动画帧
     * @returns {number} 动画帧索引
     */
    getAnimationFrame() {
        return this.animationFrame;
    }

    /**
     * 检查是否有减速效果
     * @returns {boolean}
     */
    hasSlowEffect() {
        return this.slowEffectActive;
    }

    /**
     * 获取当前速度
     * @returns {number}
     */
    getSpeed() {
        return this.currentSpeed;
    }

    /**
     * 获取玩家状态
     * @returns {Object}
     */
    getState() {
        return {
            x: this.x,
            y: this.y,
            direction: this.direction,
            isMoving: this.isMoving,
            animationFrame: this.animationFrame,
            slowEffectActive: this.slowEffectActive,
            currentSpeed: this.currentSpeed
        };
    }

    /**
     * 触发移动事件
     * @param {number} x - 新的X坐标
     * @param {number} y - 新的Y坐标
     */
    _triggerMove(x, y) {
        if (typeof this.onMove === 'function') {
            this.onMove(x, y);
        }
    }

    /**
     * 触发方向改变事件
     * @param {string} direction - 新方向
     */
    _triggerDirectionChange(direction) {
        if (typeof this.onDirectionChange === 'function') {
            this.onDirectionChange(direction);
        }
    }

    /**
     * 触发减速效果开始事件
     */
    _triggerSlowEffectStart() {
        if (typeof this.onSlowEffectStart === 'function') {
            this.onSlowEffectStart();
        }
    }

    /**
     * 触发减速效果结束事件
     */
    _triggerSlowEffectEnd() {
        if (typeof this.onSlowEffectEnd === 'function') {
            this.onSlowEffectEnd();
        }
    }
}
