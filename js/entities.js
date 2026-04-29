/**
 * 游戏实体模块
 * 处理星星收集和陷阱交互
 */

import { CellType } from './mazeGenerator.js';

export class EntityManager {
    constructor() {
        // 迷宫引用
        this.maze = null;
        this.mazeWidth = 0;
        this.mazeHeight = 0;
        
        // 收集的星星位置记录
        this.collectedStars = new Set();
        
        // 事件回调
        this.onStarCollected = null;
        this.onSlowTrapTriggered = null;
        this.onTeleportTrapTriggered = null;
        this.onExitReached = null;
    }

    /**
     * 初始化迷宫
     * @param {Array} maze - 迷宫数据
     * @param {number} width - 迷宫宽度
     * @param {number} height - 迷宫高度
     */
    init(maze, width, height) {
        this.maze = maze;
        this.mazeWidth = width;
        this.mazeHeight = height;
        this.collectedStars.clear();
    }

    /**
     * 检查玩家位置的实体类型并处理交互
     * @param {number} x - 玩家X坐标
     * @param {number} y - 玩家Y坐标
     * @returns {Object} 交互结果
     */
    checkAndHandleInteraction(x, y) {
        if (!this.maze) {
            return { type: 'none' };
        }
        
        const cellType = this.maze[y][x];
        
        switch (cellType) {
            case CellType.STAR:
                return this._handleStar(x, y);
            
            case CellType.SLOW_TRAP:
                return this._handleSlowTrap(x, y);
            
            case CellType.TELEPORT_TRAP:
                return this._handleTeleportTrap(x, y);
            
            case CellType.END:
                return this._handleExit(x, y);
            
            default:
                return { type: 'none' };
        }
    }

    /**
     * 处理星星收集
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Object} 交互结果
     */
    _handleStar(x, y) {
        const key = `${x},${y}`;
        
        if (!this.collectedStars.has(key)) {
            this.collectedStars.add(key);
            
            // 将星星位置改为普通路径
            if (this.maze[y][x] === CellType.STAR) {
                this.maze[y][x] = CellType.PATH;
            }
            
            this._triggerStarCollected(x, y);
            
            return {
                type: 'star',
                x: x,
                y: y
            };
        }
        
        return { type: 'none' };
    }

    /**
     * 处理减速陷阱
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Object} 交互结果
     */
    _handleSlowTrap(x, y) {
        this._triggerSlowTrapTriggered(x, y);
        
        return {
            type: 'slow_trap',
            x: x,
            y: y
        };
    }

    /**
     * 处理传送陷阱
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Object} 交互结果
     */
    _handleTeleportTrap(x, y) {
        // 随机选择一个传送目标位置（必须是路径，且不是当前位置）
        const validPositions = [];
        
        for (let i = 0; i < this.mazeHeight; i++) {
            for (let j = 0; j < this.mazeWidth; j++) {
                const cellType = this.maze[i][j];
                // 可以传送到路径、起点、其他星星位置、其他陷阱位置
                if (cellType !== CellType.WALL && 
                    cellType !== CellType.END &&
                    (j !== x || i !== y)) {
                    validPositions.push({ x: j, y: i });
                }
            }
        }
        
        if (validPositions.length > 0) {
            const targetPos = validPositions[Math.floor(Math.random() * validPositions.length)];
            
            this._triggerTeleportTrapTriggered(x, y, targetPos.x, targetPos.y);
            
            return {
                type: 'teleport_trap',
                fromX: x,
                fromY: y,
                toX: targetPos.x,
                toY: targetPos.y
            };
        }
        
        return { type: 'none' };
    }

    /**
     * 处理出口
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {Object} 交互结果
     */
    _handleExit(x, y) {
        this._triggerExitReached(x, y);
        
        return {
            type: 'exit',
            x: x,
            y: y
        };
    }

    /**
     * 检查星星是否已被收集
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {boolean}
     */
    isStarCollected(x, y) {
        return this.collectedStars.has(`${x},${y}`);
    }

    /**
     * 获取已收集的星星数量
     * @returns {number}
     */
    getCollectedStarCount() {
        return this.collectedStars.size;
    }

    /**
     * 重置实体管理器
     */
    reset() {
        this.maze = null;
        this.mazeWidth = 0;
        this.mazeHeight = 0;
        this.collectedStars.clear();
    }

    /**
     * 触发星星收集事件
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    _triggerStarCollected(x, y) {
        if (typeof this.onStarCollected === 'function') {
            this.onStarCollected(x, y);
        }
    }

    /**
     * 触发减速陷阱事件
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    _triggerSlowTrapTriggered(x, y) {
        if (typeof this.onSlowTrapTriggered === 'function') {
            this.onSlowTrapTriggered(x, y);
        }
    }

    /**
     * 触发传送陷阱事件
     * @param {number} fromX - 起始X坐标
     * @param {number} fromY - 起始Y坐标
     * @param {number} toX - 目标X坐标
     * @param {number} toY - 目标Y坐标
     */
    _triggerTeleportTrapTriggered(fromX, fromY, toX, toY) {
        if (typeof this.onTeleportTrapTriggered === 'function') {
            this.onTeleportTrapTriggered(fromX, fromY, toX, toY);
        }
    }

    /**
     * 触发到达出口事件
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    _triggerExitReached(x, y) {
        if (typeof this.onExitReached === 'function') {
            this.onExitReached(x, y);
        }
    }

    /**
     * 获取指定位置的单元格类型（用于渲染）
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {number} 单元格类型
     */
    getCellType(x, y) {
        if (!this.maze || x < 0 || x >= this.mazeWidth || y < 0 || y >= this.mazeHeight) {
            return CellType.WALL;
        }
        
        // 如果是已收集的星星，返回路径类型
        if (this.maze[y][x] === CellType.STAR && this.isStarCollected(x, y)) {
            return CellType.PATH;
        }
        
        return this.maze[y][x];
    }
}
