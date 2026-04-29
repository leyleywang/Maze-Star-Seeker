/**
 * 游戏渲染模块
 * 负责在Canvas上绘制游戏的所有元素
 */

import { CellType } from './mazeGenerator.js';
import { Direction } from './player.js';

// 颜色配置
const COLORS = {
    background: '#0f0f23',
    wall: '#2c2e40',
    wallBorder: '#1a1a2e',
    path: '#4a4e69',
    pathLight: '#6a6e89',
    start: '#4ade80',
    end: '#f87171',
    endActive: '#fbbf24',
    star: '#fbbf24',
    slowTrap: '#a855f7',
    teleportTrap: '#06b6d4',
    player: '#60a5fa',
    playerOutline: '#3b82f6',
    minimapPlayer: '#ef4444',
    minimapPath: '#4a4e69',
    minimapWall: '#2c2e40'
};

export class Renderer {
    constructor() {
        // 主画布
        this.mainCanvas = null;
        this.mainCtx = null;
        
        // 缩略图画布
        this.minimapCanvas = null;
        this.minimapCtx = null;
        
        // 迷宫配置
        this.cellSize = 32;
        this.mazeWidth = 0;
        this.mazeHeight = 0;
        
        // 动画效果
        this.effects = [];
        this.effectIdCounter = 0;
        
        // 闪烁效果
        this.exitBlinkPhase = 0;
        this.starSpinPhase = 0;
    }

    /**
     * 初始化渲染器
     * @param {string} mainCanvasId - 主画布ID
     * @param {string} minimapCanvasId - 缩略图画布ID
     */
    init(mainCanvasId, minimapCanvasId) {
        // 获取主画布
        this.mainCanvas = document.getElementById(mainCanvasId);
        if (!this.mainCanvas) {
            throw new Error(`主画布 "${mainCanvasId}" 不存在`);
        }
        this.mainCtx = this.mainCanvas.getContext('2d');
        
        // 获取缩略图画布
        this.minimapCanvas = document.getElementById(minimapCanvasId);
        if (!this.minimapCanvas) {
            throw new Error(`缩略图画布 "${minimapCanvasId}" 不存在`);
        }
        this.minimapCtx = this.minimapCanvas.getContext('2d');
        
        // 确保画布使用像素渲染
        this.mainCtx.imageSmoothingEnabled = false;
        this.minimapCtx.imageSmoothingEnabled = false;
    }

    /**
     * 设置迷宫尺寸
     * @param {number} width - 迷宫宽度（单元格数）
     * @param {number} height - 迷宫高度（单元格数）
     */
    setMazeSize(width, height) {
        this.mazeWidth = width;
        this.mazeHeight = height;
        
        // 计算合适的单元格大小，使其适应画布
        const maxCellSize = Math.min(
            Math.floor(this.mainCanvas.width / width),
            Math.floor(this.mainCanvas.height / height)
        );
        this.cellSize = maxCellSize;
    }

    /**
     * 渲染游戏
     * @param {Array} maze - 迷宫数据
     * @param {Object} player - 玩家状态
     * @param {boolean} allStarsCollected - 是否收集了所有星星
     * @param {number} deltaTime - 时间增量（毫秒）
     */
    render(maze, player, allStarsCollected, deltaTime) {
        if (!this.mainCtx || !maze) return;
        
        // 更新动画相位
        this.exitBlinkPhase += deltaTime * 0.005;
        this.starSpinPhase += deltaTime * 0.003;
        
        // 清空画布
        this.mainCtx.fillStyle = COLORS.background;
        this.mainCtx.fillRect(0, 0, this.mainCanvas.width, this.mainCanvas.height);
        
        // 计算偏移量，使迷宫居中
        const offsetX = (this.mainCanvas.width - this.mazeWidth * this.cellSize) / 2;
        const offsetY = (this.mainCanvas.height - this.mazeHeight * this.cellSize) / 2;
        
        // 渲染迷宫
        this._renderMaze(maze, offsetX, offsetY, allStarsCollected);
        
        // 渲染玩家
        this._renderPlayer(player, offsetX, offsetY);
        
        // 渲染特效
        this._renderEffects(deltaTime, offsetX, offsetY);
        
        // 渲染缩略图
        this._renderMinimap(maze, player, allStarsCollected);
    }

    /**
     * 渲染迷宫
     * @param {Array} maze - 迷宫数据
     * @param {number} offsetX - X偏移量
     * @param {number} offsetY - Y偏移量
     * @param {boolean} allStarsCollected - 是否收集了所有星星
     */
    _renderMaze(maze, offsetX, offsetY, allStarsCollected) {
        const ctx = this.mainCtx;
        
        for (let y = 0; y < this.mazeHeight; y++) {
            for (let x = 0; x < this.mazeWidth; x++) {
                const cellType = maze[y][x];
                const px = offsetX + x * this.cellSize;
                const py = offsetY + y * this.cellSize;
                const size = this.cellSize;
                
                switch (cellType) {
                    case CellType.WALL:
                        this._renderWall(ctx, px, py, size);
                        break;
                    case CellType.PATH:
                    case CellType.START:
                        this._renderPath(ctx, px, py, size);
                        break;
                    case CellType.END:
                        this._renderExit(ctx, px, py, size, allStarsCollected);
                        break;
                    case CellType.STAR:
                        this._renderPath(ctx, px, py, size);
                        this._renderStar(ctx, px, py, size);
                        break;
                    case CellType.SLOW_TRAP:
                        this._renderPath(ctx, px, py, size);
                        this._renderSlowTrap(ctx, px, py, size);
                        break;
                    case CellType.TELEPORT_TRAP:
                        this._renderPath(ctx, px, py, size);
                        this._renderTeleportTrap(ctx, px, py, size);
                        break;
                    default:
                        this._renderPath(ctx, px, py, size);
                }
            }
        }
    }

    /**
     * 渲染墙壁
     */
    _renderWall(ctx, x, y, size) {
        // 墙壁主体
        ctx.fillStyle = COLORS.wall;
        ctx.fillRect(x, y, size, size);
        
        // 墙壁边框效果
        ctx.fillStyle = COLORS.wallBorder;
        ctx.fillRect(x, y, size, 2);
        ctx.fillRect(x, y, 2, size);
    }

    /**
     * 渲染路径
     */
    _renderPath(ctx, x, y, size) {
        ctx.fillStyle = COLORS.path;
        ctx.fillRect(x, y, size, size);
        
        // 路径中心高亮效果
        ctx.fillStyle = COLORS.pathLight;
        const padding = size * 0.25;
        ctx.fillRect(x + padding, y + padding, size - padding * 2, size - padding * 2);
    }

    /**
     * 渲染出口
     */
    _renderExit(ctx, x, y, size, allStarsCollected) {
        // 基础背景
        ctx.fillStyle = COLORS.path;
        ctx.fillRect(x, y, size, size);
        
        // 出口颜色
        let exitColor = COLORS.end;
        
        // 如果收集了所有星星，出口闪烁
        if (allStarsCollected) {
            const blinkIntensity = (Math.sin(this.exitBlinkPhase) + 1) / 2;
            // 混合红色和金色
            exitColor = this._interpolateColor(COLORS.end, COLORS.endActive, blinkIntensity);
        }
        
        // 出口方块
        ctx.fillStyle = exitColor;
        const padding = size * 0.15;
        ctx.fillRect(x + padding, y + padding, size - padding * 2, size - padding * 2);
        
        // 出口边框
        ctx.strokeStyle = allStarsCollected ? COLORS.endActive : '#991b1b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + padding, y + padding, size - padding * 2, size - padding * 2);
        
        // 出口图标（门的形状）
        ctx.fillStyle = allStarsCollected ? '#fef3c7' : '#fecaca';
        const doorX = x + size * 0.35;
        const doorY = y + size * 0.25;
        const doorW = size * 0.3;
        const doorH = size * 0.5;
        ctx.fillRect(doorX, doorY, doorW, doorH);
        
        // 门把手
        ctx.fillStyle = allStarsCollected ? COLORS.endActive : COLORS.end;
        ctx.beginPath();
        ctx.arc(doorX + doorW * 0.8, doorY + doorH * 0.5, size * 0.05, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 渲染星星
     */
    _renderStar(ctx, x, y, size) {
        const centerX = x + size / 2;
        const centerY = y + size / 2;
        const starSize = size * 0.35;
        
        // 保存当前变换
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(this.starSpinPhase);
        
        // 绘制星星
        ctx.fillStyle = COLORS.star;
        ctx.beginPath();
        
        for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const outerX = Math.cos(angle) * starSize;
            const outerY = Math.sin(angle) * starSize;
            
            if (i === 0) {
                ctx.moveTo(outerX, outerY);
            } else {
                ctx.lineTo(outerX, outerY);
            }
            
            // 内点
            const innerAngle = angle + Math.PI / 5;
            const innerX = Math.cos(innerAngle) * (starSize * 0.4);
            const innerY = Math.sin(innerAngle) * (starSize * 0.4);
            ctx.lineTo(innerX, innerY);
        }
        
        ctx.closePath();
        ctx.fill();
        
        // 星星高光
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(-starSize * 0.1, -starSize * 0.1, starSize * 0.15, 0, Math.PI * 2);
        ctx.fill();
        
        // 恢复变换
        ctx.restore();
    }

    /**
     * 渲染减速陷阱
     */
    _renderSlowTrap(ctx, x, y, size) {
        // 陷阱背景
        ctx.fillStyle = 'rgba(168, 85, 247, 0.3)';
        const padding = size * 0.1;
        ctx.fillRect(x + padding, y + padding, size - padding * 2, size - padding * 2);
        
        // 减速图标（蜗牛形状简化版）
        ctx.fillStyle = COLORS.slowTrap;
        ctx.beginPath();
        ctx.arc(x + size * 0.4, y + size * 0.4, size * 0.2, 0, Math.PI * 2);
        ctx.fill();
        
        // 蜗牛身体
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(x + size * 0.3, y + size * 0.55, size * 0.4, size * 0.15);
        
        // 减速符号（波浪线）
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.2, y + size * 0.8);
        ctx.quadraticCurveTo(x + size * 0.35, y + size * 0.7, x + size * 0.5, y + size * 0.8);
        ctx.quadraticCurveTo(x + size * 0.65, y + size * 0.9, x + size * 0.8, y + size * 0.8);
        ctx.stroke();
    }

    /**
     * 渲染传送陷阱
     */
    _renderTeleportTrap(ctx, x, y, size) {
        // 陷阱背景（闪烁效果）
        const pulseIntensity = (Math.sin(this.exitBlinkPhase * 2) + 1) / 2;
        ctx.fillStyle = `rgba(6, 182, 212, ${0.2 + pulseIntensity * 0.3})`;
        const padding = size * 0.1;
        ctx.fillRect(x + padding, y + padding, size - padding * 2, size - padding * 2);
        
        // 传送图标（漩涡）
        const centerX = x + size / 2;
        const centerY = y + size / 2;
        
        ctx.strokeStyle = COLORS.teleportTrap;
        ctx.lineWidth = 2;
        
        // 绘制多个同心圆弧
        for (let i = 0; i < 3; i++) {
            const radius = size * (0.15 + i * 0.08);
            const startAngle = this.starSpinPhase + i * Math.PI / 3;
            const endAngle = startAngle + Math.PI * 1.5;
            
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            ctx.stroke();
        }
        
        // 中心点
        ctx.fillStyle = '#a5f3fc';
        ctx.beginPath();
        ctx.arc(centerX, centerY, size * 0.08, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * 渲染玩家
     */
    _renderPlayer(player, offsetX, offsetY) {
        const ctx = this.mainCtx;
        const px = offsetX + player.x * this.cellSize;
        const py = offsetY + player.y * this.cellSize;
        const size = this.cellSize;
        
        // 玩家主体
        ctx.fillStyle = COLORS.player;
        const padding = size * 0.15;
        ctx.fillRect(px + padding, py + padding, size - padding * 2, size - padding * 2);
        
        // 玩家边框
        ctx.strokeStyle = COLORS.playerOutline;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + padding, py + padding, size - padding * 2, size - padding * 2);
        
        // 玩家眼睛（根据方向调整）
        ctx.fillStyle = '#ffffff';
        const eyeSize = size * 0.12;
        const eyeOffsetX = size * 0.15;
        const eyeOffsetY = size * 0.1;
        
        let leftEyeX, leftEyeY, rightEyeX, rightEyeY;
        
        switch (player.direction) {
            case Direction.UP:
                leftEyeX = px + size * 0.35;
                leftEyeY = py + size * 0.3;
                rightEyeX = px + size * 0.65;
                rightEyeY = py + size * 0.3;
                break;
            case Direction.DOWN:
                leftEyeX = px + size * 0.35;
                leftEyeY = py + size * 0.6;
                rightEyeX = px + size * 0.65;
                rightEyeY = py + size * 0.6;
                break;
            case Direction.LEFT:
                leftEyeX = px + size * 0.25;
                leftEyeY = py + size * 0.4;
                rightEyeX = px + size * 0.25;
                rightEyeY = py + size * 0.6;
                break;
            case Direction.RIGHT:
                leftEyeX = px + size * 0.75;
                leftEyeY = py + size * 0.4;
                rightEyeX = px + size * 0.75;
                rightEyeY = py + size * 0.6;
                break;
            default:
                // 默认朝前（下）
                leftEyeX = px + size * 0.35;
                leftEyeY = py + size * 0.45;
                rightEyeX = px + size * 0.65;
                rightEyeY = py + size * 0.45;
        }
        
        ctx.fillRect(leftEyeX - eyeSize / 2, leftEyeY - eyeSize / 2, eyeSize, eyeSize);
        ctx.fillRect(rightEyeX - eyeSize / 2, rightEyeY - eyeSize / 2, eyeSize, eyeSize);
        
        // 减速效果指示
        if (player.slowEffectActive) {
            // 半透明紫色覆盖层
            ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
            ctx.fillRect(px + padding, py + padding, size - padding * 2, size - padding * 2);
            
            // 闪烁的减速符号
            const blinkAlpha = (Math.sin(this.exitBlinkPhase * 3) + 1) / 2;
            ctx.fillStyle = `rgba(233, 213, 255, ${blinkAlpha})`;
            ctx.font = `${size * 0.5}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('!', px + size / 2, py + size / 2);
        }
    }

    /**
     * 渲染特效
     */
    _renderEffects(deltaTime, offsetX, offsetY) {
        // 更新和渲染特效
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            
            // 更新效果
            effect.life -= deltaTime;
            effect.progress = 1 - (effect.life / effect.maxLife);
            
            // 渲染效果
            this._renderEffect(effect, offsetX, offsetY);
            
            // 移除已结束的效果
            if (effect.life <= 0) {
                this.effects.splice(i, 1);
            }
        }
    }

    /**
     * 渲染单个特效
     */
    _renderEffect(effect, offsetX, offsetY) {
        const ctx = this.mainCtx;
        const px = offsetX + effect.x * this.cellSize + this.cellSize / 2;
        const py = offsetY + effect.y * this.cellSize + this.cellSize / 2;
        
        switch (effect.type) {
            case 'star_collect':
                // 星星收集效果：向外扩散的光环
                const radius = this.cellSize * 0.3 * (1 + effect.progress);
                const alpha = 1 - effect.progress;
                
                ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, Math.PI * 2);
                ctx.stroke();
                break;
                
            case 'trap_trigger':
                // 陷阱触发效果：震动波纹
                const trapRadius = this.cellSize * 0.4 * effect.progress;
                const trapAlpha = 1 - effect.progress;
                
                ctx.strokeStyle = `rgba(239, 68, 68, ${trapAlpha})`;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.arc(px, py, trapRadius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                break;
                
            case 'teleport':
                // 传送效果：闪烁的传送门
                const teleportAlpha = 1 - effect.progress;
                const teleportSize = this.cellSize * (0.3 + effect.progress * 0.3);
                
                ctx.fillStyle = `rgba(6, 182, 212, ${teleportAlpha * 0.6})`;
                ctx.beginPath();
                ctx.arc(px, py, teleportSize, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }

    /**
     * 添加特效
     * @param {string} type - 特效类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {number} duration - 持续时间（毫秒）
     */
    addEffect(type, x, y, duration = 500) {
        this.effects.push({
            id: this.effectIdCounter++,
            type: type,
            x: x,
            y: y,
            life: duration,
            maxLife: duration,
            progress: 0
        });
    }

    /**
     * 渲染缩略图
     */
    _renderMinimap(maze, player, allStarsCollected) {
        if (!this.minimapCtx) return;
        
        const ctx = this.minimapCtx;
        const canvasWidth = this.minimapCanvas.width;
        const canvasHeight = this.minimapCanvas.height;
        
        // 清空缩略图
        ctx.fillStyle = COLORS.background;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // 计算单元格大小
        const cellSize = Math.min(
            Math.floor(canvasWidth / this.mazeWidth),
            Math.floor(canvasHeight / this.mazeHeight)
        );
        
        // 计算偏移量
        const offsetX = (canvasWidth - this.mazeWidth * cellSize) / 2;
        const offsetY = (canvasHeight - this.mazeHeight * cellSize) / 2;
        
        // 渲染迷宫
        for (let y = 0; y < this.mazeHeight; y++) {
            for (let x = 0; x < this.mazeWidth; x++) {
                const cellType = maze[y][x];
                const px = offsetX + x * cellSize;
                const py = offsetY + y * cellSize;
                
                if (cellType === CellType.WALL) {
                    ctx.fillStyle = COLORS.minimapWall;
                } else {
                    ctx.fillStyle = COLORS.minimapPath;
                }
                
                ctx.fillRect(px, py, cellSize, cellSize);
                
                // 特殊标记
                if (cellType === CellType.STAR) {
                    ctx.fillStyle = COLORS.star;
                    ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
                } else if (cellType === CellType.END) {
                    ctx.fillStyle = allStarsCollected ? COLORS.endActive : COLORS.end;
                    ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
                }
            }
        }
        
        // 渲染玩家位置
        const playerPx = offsetX + player.x * cellSize;
        const playerPy = offsetY + player.y * cellSize;
        
        ctx.fillStyle = COLORS.minimapPlayer;
        ctx.fillRect(playerPx, playerPy, cellSize, cellSize);
        
        // 玩家边框
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1;
        ctx.strokeRect(playerPx, playerPy, cellSize, cellSize);
    }

    /**
     * 颜色插值
     */
    _interpolateColor(color1, color2, factor) {
        // 简单的RGB插值
        const r1 = parseInt(color1.slice(1, 3), 16);
        const g1 = parseInt(color1.slice(3, 5), 16);
        const b1 = parseInt(color1.slice(5, 7), 16);
        
        const r2 = parseInt(color2.slice(1, 3), 16);
        const g2 = parseInt(color2.slice(3, 5), 16);
        const b2 = parseInt(color2.slice(5, 7), 16);
        
        const r = Math.round(r1 + (r2 - r1) * factor);
        const g = Math.round(g1 + (g2 - g1) * factor);
        const b = Math.round(b1 + (b2 - b1) * factor);
        
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    /**
     * 清空所有特效
     */
    clearEffects() {
        this.effects = [];
    }
}
