/**
 * 主游戏逻辑模块
 * 整合所有模块，实现完整的游戏功能
 */

import { MazeGenerator, CellType } from './mazeGenerator.js';
import { GameState, GameStatus } from './gameState.js';
import { Player, Direction } from './player.js';
import { EntityManager } from './entities.js';
import { Renderer } from './renderer.js';

class Game {
    constructor() {
        // 游戏模块
        this.mazeGenerator = new MazeGenerator();
        this.gameState = new GameState();
        this.player = new Player();
        this.entityManager = new EntityManager();
        this.renderer = new Renderer();
        
        // 游戏数据
        this.mazeData = null;
        this.mazeWidth = 0;
        this.mazeHeight = 0;
        
        // 游戏循环
        this.lastTime = 0;
        this.animationFrameId = null;
        
        // 输入处理
        this.keysPressed = {};
        this.moveCooldown = 0;
        this.baseMoveInterval = 150; // 基础移动间隔（毫秒）
        this.slowMoveInterval = 300; // 减速时的移动间隔
        
        // DOM元素
        this.levelDisplay = null;
        this.scoreDisplay = null;
        this.starsDisplay = null;
        this.messageElement = null;
        this.btnStart = null;
        this.btnRestart = null;
        this.btnPause = null;
        this.btnUp = null;
        this.btnDown = null;
        this.btnLeft = null;
        this.btnRight = null;
    }

    /**
     * 初始化游戏
     */
    init() {
        // 获取DOM元素
        this._getDOMElements();
        
        // 初始化渲染器
        try {
            this.renderer.init('maze-canvas', 'minimap-canvas');
        } catch (error) {
            console.error('初始化渲染器失败:', error);
            this._showMessage('游戏初始化失败，请刷新页面重试');
            return;
        }
        
        // 设置事件监听
        this._setupEventListeners();
        
        // 设置游戏状态回调
        this._setupGameStateCallbacks();
        
        // 显示欢迎消息
        this._showMessage('欢迎来到迷宫星探！按方向键或点击按钮移动角色');
    }

    /**
     * 获取DOM元素
     */
    _getDOMElements() {
        this.levelDisplay = document.getElementById('level-display');
        this.scoreDisplay = document.getElementById('score-display');
        this.starsDisplay = document.getElementById('stars-display');
        this.messageElement = document.getElementById('game-message');
        
        this.btnStart = document.getElementById('btn-start');
        this.btnRestart = document.getElementById('btn-restart');
        this.btnPause = document.getElementById('btn-pause');
        
        this.btnUp = document.getElementById('btn-up');
        this.btnDown = document.getElementById('btn-down');
        this.btnLeft = document.getElementById('btn-left');
        this.btnRight = document.getElementById('btn-right');
    }

    /**
     * 设置事件监听
     */
    _setupEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => this._handleKeyDown(e));
        document.addEventListener('keyup', (e) => this._handleKeyUp(e));
        
        // 游戏按钮事件
        if (this.btnStart) {
            this.btnStart.addEventListener('click', () => this.startGame());
        }
        if (this.btnRestart) {
            this.btnRestart.addEventListener('click', () => this.restartGame());
        }
        if (this.btnPause) {
            this.btnPause.addEventListener('click', () => this.togglePause());
        }
        
        // 控制按钮事件
        if (this.btnUp) {
            this.btnUp.addEventListener('mousedown', () => this._handleControlPress(Direction.UP));
            this.btnUp.addEventListener('mouseup', () => this._handleControlRelease());
            this.btnUp.addEventListener('mouseleave', () => this._handleControlRelease());
        }
        if (this.btnDown) {
            this.btnDown.addEventListener('mousedown', () => this._handleControlPress(Direction.DOWN));
            this.btnDown.addEventListener('mouseup', () => this._handleControlRelease());
            this.btnDown.addEventListener('mouseleave', () => this._handleControlRelease());
        }
        if (this.btnLeft) {
            this.btnLeft.addEventListener('mousedown', () => this._handleControlPress(Direction.LEFT));
            this.btnLeft.addEventListener('mouseup', () => this._handleControlRelease());
            this.btnLeft.addEventListener('mouseleave', () => this._handleControlRelease());
        }
        if (this.btnRight) {
            this.btnRight.addEventListener('mousedown', () => this._handleControlPress(Direction.RIGHT));
            this.btnRight.addEventListener('mouseup', () => this._handleControlRelease());
            this.btnRight.addEventListener('mouseleave', () => this._handleControlRelease());
        }
    }

    /**
     * 设置游戏状态回调
     */
    _setupGameStateCallbacks() {
        // 状态改变回调
        this.gameState.onStatusChange = (status) => {
            this._updatePauseButton();
        };
        
        // 分数改变回调
        this.gameState.onScoreChange = (score) => {
            if (this.scoreDisplay) {
                this.scoreDisplay.textContent = score;
            }
        };
        
        // 星星改变回调
        this.gameState.onStarsChange = (collected, total) => {
            if (this.starsDisplay) {
                this.starsDisplay.textContent = `${collected}/${total}`;
            }
        };
        
        // 消息改变回调
        this.gameState.onMessageChange = (message) => {
            if (this.messageElement) {
                this.messageElement.textContent = message;
            }
        };
    }

    /**
     * 处理键盘按下事件
     */
    _handleKeyDown(e) {
        if (this.gameState.status !== GameStatus.PLAYING) return;
        
        const key = e.key.toLowerCase();
        
        if (key === 'arrowup' || key === 'w') {
            e.preventDefault();
            this.keysPressed[Direction.UP] = true;
        } else if (key === 'arrowdown' || key === 's') {
            e.preventDefault();
            this.keysPressed[Direction.DOWN] = true;
        } else if (key === 'arrowleft' || key === 'a') {
            e.preventDefault();
            this.keysPressed[Direction.LEFT] = true;
        } else if (key === 'arrowright' || key === 'd') {
            e.preventDefault();
            this.keysPressed[Direction.RIGHT] = true;
        } else if (key === ' ') {
            e.preventDefault();
            this.togglePause();
        }
    }

    /**
     * 处理键盘释放事件
     */
    _handleKeyUp(e) {
        const key = e.key.toLowerCase();
        
        if (key === 'arrowup' || key === 'w') {
            this.keysPressed[Direction.UP] = false;
        } else if (key === 'arrowdown' || key === 's') {
            this.keysPressed[Direction.DOWN] = false;
        } else if (key === 'arrowleft' || key === 'a') {
            this.keysPressed[Direction.LEFT] = false;
        } else if (key === 'arrowright' || key === 'd') {
            this.keysPressed[Direction.RIGHT] = false;
        }
    }

    /**
     * 处理控制按钮按下
     */
    _handleControlPress(direction) {
        if (this.gameState.status !== GameStatus.PLAYING) return;
        this.keysPressed[direction] = true;
    }

    /**
     * 处理控制按钮释放
     */
    _handleControlRelease() {
        // 清除所有方向的按下状态
        this.keysPressed[Direction.UP] = false;
        this.keysPressed[Direction.DOWN] = false;
        this.keysPressed[Direction.LEFT] = false;
        this.keysPressed[Direction.RIGHT] = false;
    }

    /**
     * 更新暂停按钮文本
     */
    _updatePauseButton() {
        if (this.btnPause) {
            if (this.gameState.status === GameStatus.PAUSED) {
                this.btnPause.textContent = '继续';
            } else {
                this.btnPause.textContent = '暂停';
            }
        }
    }

    /**
     * 显示消息
     */
    _showMessage(message, duration = 3000) {
        this.gameState.showMessage(message, duration);
    }

    /**
     * 开始游戏
     */
    startGame() {
        // 重置游戏状态
        this.gameState.reset();
        
        // 生成第一关迷宫
        this._loadLevel(1);
        
        // 开始游戏循环
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        this.lastTime = performance.now();
        this.animationFrameId = requestAnimationFrame((time) => this._gameLoop(time));
        
        this._showMessage('游戏开始！收集所有星星后找到出口！');
    }

    /**
     * 重新开始游戏
     */
    restartGame() {
        this.startGame();
    }

    /**
     * 切换暂停状态
     */
    togglePause() {
        if (this.gameState.status === GameStatus.PLAYING) {
            this.gameState.pauseGame();
            this._showMessage('游戏已暂停', 0);
        } else if (this.gameState.status === GameStatus.PAUSED) {
            this.gameState.resumeGame();
            this._showMessage('游戏继续', 1000);
        }
    }

    /**
     * 加载关卡
     */
    _loadLevel(level) {
        // 生成迷宫
        const mazeInfo = this.mazeGenerator.generate(level);
        this.mazeData = mazeInfo.maze;
        this.mazeWidth = mazeInfo.width;
        this.mazeHeight = mazeInfo.height;
        
        // 设置渲染器迷宫尺寸
        this.renderer.setMazeSize(this.mazeWidth, this.mazeHeight);
        
        // 初始化实体管理器
        this.entityManager.init(this.mazeData, this.mazeWidth, this.mazeHeight);
        
        // 初始化玩家位置
        this.player.init(mazeInfo.startPos.x, mazeInfo.startPos.y);
        
        // 初始化游戏状态
        const totalStars = this.mazeGenerator.countStars();
        this.gameState.initLevel(totalStars);
        
        // 更新关卡显示
        if (this.levelDisplay) {
            this.levelDisplay.textContent = level;
        }
        
        // 清除特效
        this.renderer.clearEffects();
        
        // 显示关卡消息
        if (level > 1) {
            this._showMessage(`第 ${level} 关开始！`);
        }
    }

    /**
     * 游戏主循环
     */
    _gameLoop(currentTime) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        // 只有在游戏进行中才更新游戏逻辑
        if (this.gameState.status === GameStatus.PLAYING) {
            this._update(deltaTime);
        }
        
        // 渲染游戏
        this._render(deltaTime);
        
        // 继续游戏循环
        this.animationFrameId = requestAnimationFrame((time) => this._gameLoop(time));
    }

    /**
     * 更新游戏逻辑
     */
    _update(deltaTime) {
        // 更新移动冷却
        if (this.moveCooldown > 0) {
            this.moveCooldown -= deltaTime;
        }
        
        // 处理移动输入
        if (this.moveCooldown <= 0) {
            let moved = false;
            
            // 检查各个方向
            for (const direction of [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT]) {
                if (this.keysPressed[direction]) {
                    // 尝试移动
                    const canMove = (x, y) => this.mazeGenerator.canMove(x, y);
                    moved = this.player.tryMove(direction, canMove);
                    
                    if (moved) {
                        // 处理移动后的交互
                        this._handlePlayerMove();
                        
                        // 设置移动冷却
                        const moveInterval = this.player.hasSlowEffect() 
                            ? this.slowMoveInterval 
                            : this.baseMoveInterval;
                        this.moveCooldown = moveInterval;
                    }
                    break;
                }
            }
            
            if (!moved) {
                this.player.stopMoving();
            }
        }
        
        // 更新玩家状态（动画、减速效果等）
        this.player.update(deltaTime);
    }

    /**
     * 处理玩家移动后的交互
     */
    _handlePlayerMove() {
        const playerX = this.player.x;
        const playerY = this.player.y;
        
        // 检查并处理实体交互
        const interaction = this.entityManager.checkAndHandleInteraction(playerX, playerY);
        
        switch (interaction.type) {
            case 'star':
                // 收集星星
                const bonus = this.gameState.collectStar();
                this.renderer.addEffect('star_collect', interaction.x, interaction.y, 600);
                this._showMessage(`收集星星！+${bonus}分`, 1500);
                break;
                
            case 'slow_trap':
                // 触发减速陷阱
                const slowPenalty = this.gameState.hitTrap();
                this.player.applySlowEffect();
                this.renderer.addEffect('trap_trigger', interaction.x, interaction.y, 800);
                this._showMessage(`踩到减速陷阱！-${slowPenalty}分，移动速度降低`, 2000);
                break;
                
            case 'teleport_trap':
                // 触发传送陷阱
                const teleportPenalty = this.gameState.hitTrap();
                this.renderer.addEffect('teleport', interaction.fromX, interaction.fromY, 500);
                this.player.teleport(interaction.toX, interaction.toY);
                this.renderer.addEffect('teleport', interaction.toX, interaction.toY, 500);
                this._showMessage(`踩到传送陷阱！-${teleportPenalty}分，被传送到其他位置`, 2000);
                break;
                
            case 'exit':
                // 到达出口
                if (this.gameState.areAllStarsCollected()) {
                    // 完成关卡
                    const levelScore = this.gameState.completeLevel();
                    this._showMessage(`恭喜通关！本关获得 ${levelScore} 分`, 0);
                    
                    // 延迟后加载下一关
                    setTimeout(() => {
                        this._loadLevel(this.gameState.currentLevel);
                    }, 3000);
                } else {
                    // 没有收集完所有星星
                    const remaining = this.gameState.totalStars - this.gameState.collectedStars;
                    this._showMessage(`还有 ${remaining} 颗星星没有收集！`, 2000);
                }
                break;
        }
    }

    /**
     * 渲染游戏
     */
    _render(deltaTime) {
        if (!this.mazeData) return;
        
        const playerState = this.player.getState();
        const allStarsCollected = this.gameState.areAllStarsCollected();
        
        this.renderer.render(this.mazeData, playerState, allStarsCollected, deltaTime);
    }
}

// 页面加载完成后初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    game.init();
});
