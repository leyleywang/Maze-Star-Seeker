/**
 * 迷宫生成模块
 * 使用深度优先搜索(DFS)算法生成随机迷宫
 */

// 单元格类型
export const CellType = {
    WALL: 0,
    PATH: 1,
    START: 2,
    END: 3,
    STAR: 4,
    SLOW_TRAP: 5,
    TELEPORT_TRAP: 6
};

// 方向定义
const DIRECTIONS = [
    { dx: 0, dy: -2 }, // 上
    { dx: 2, dy: 0 },  // 右
    { dx: 0, dy: 2 },  // 下
    { dx: -2, dy: 0 }  // 左
];

export class MazeGenerator {
    constructor() {
        this.maze = [];
        this.width = 0;
        this.height = 0;
        this.level = 1;
    }

    /**
     * 生成迷宫
     * @param {number} level - 关卡号，决定迷宫大小和复杂度
     * @returns {Object} 迷宫数据
     */
    generate(level) {
        this.level = level;
        
        // 根据关卡计算迷宫大小（确保是奇数）
        const baseSize = 11; // 基础大小
        const sizeIncrement = Math.min(level - 1, 5) * 2; // 每关增加2个单元格，最多增加10个
        this.width = baseSize + sizeIncrement;
        this.height = baseSize + sizeIncrement;
        
        // 确保宽高为奇数
        if (this.width % 2 === 0) this.width++;
        if (this.height % 2 === 0) this.height++;
        
        // 初始化迷宫，所有单元格都是墙
        this.maze = [];
        for (let y = 0; y < this.height; y++) {
            const row = [];
            for (let x = 0; x < this.width; x++) {
                row.push(CellType.WALL);
            }
            this.maze.push(row);
        }
        
        // 使用深度优先搜索生成迷宫路径
        this._generatePath(1, 1);
        
        // 设置起点和终点
        this.maze[1][1] = CellType.START;
        this.maze[this.height - 2][this.width - 2] = CellType.END;
        
        // 放置星星
        this._placeStars();
        
        // 放置陷阱（关卡2及以上）
        if (level >= 2) {
            this._placeTraps();
        }
        
        return {
            maze: this.maze,
            width: this.width,
            height: this.height,
            level: this.level,
            startPos: { x: 1, y: 1 },
            endPos: { x: this.width - 2, y: this.height - 2 }
        };
    }

    /**
     * 深度优先搜索生成迷宫路径
     * @param {number} startX - 起始X坐标
     * @param {number} startY - 起始Y坐标
     */
    _generatePath(startX, startY) {
        const stack = [{ x: startX, y: startY }];
        this.maze[startY][startX] = CellType.PATH;
        
        while (stack.length > 0) {
            const current = stack[stack.length - 1];
            const neighbors = this._getUnvisitedNeighbors(current.x, current.y);
            
            if (neighbors.length === 0) {
                stack.pop();
            } else {
                // 随机选择一个邻居
                const next = neighbors[Math.floor(Math.random() * neighbors.length)];
                
                // 打通当前单元格与邻居之间的墙
                const wallX = current.x + (next.x - current.x) / 2;
                const wallY = current.y + (next.y - current.y) / 2;
                this.maze[wallY][wallX] = CellType.PATH;
                this.maze[next.y][next.x] = CellType.PATH;
                
                stack.push(next);
            }
        }
    }

    /**
     * 获取未访问的邻居
     * @param {number} x - 当前X坐标
     * @param {number} y - 当前Y坐标
     * @returns {Array} 未访问的邻居坐标数组
     */
    _getUnvisitedNeighbors(x, y) {
        const neighbors = [];
        
        for (const dir of DIRECTIONS) {
            const nx = x + dir.dx;
            const ny = y + dir.dy;
            
            if (nx > 0 && nx < this.width - 1 && ny > 0 && ny < this.height - 1) {
                if (this.maze[ny][nx] === CellType.WALL) {
                    neighbors.push({ x: nx, y: ny });
                }
            }
        }
        
        return neighbors;
    }

    /**
     * 放置星星
     */
    _placeStars() {
        // 根据关卡确定星星数量
        const starCount = Math.min(3 + Math.floor(this.level / 2), 8);
        
        // 收集所有路径单元格（排除起点和终点）
        const pathCells = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.maze[y][x] === CellType.PATH) {
                    pathCells.push({ x, y });
                }
            }
        }
        
        // 随机选择路径单元格放置星星
        for (let i = 0; i < starCount && pathCells.length > 0; i++) {
            const index = Math.floor(Math.random() * pathCells.length);
            const cell = pathCells.splice(index, 1)[0];
            this.maze[cell.y][cell.x] = CellType.STAR;
        }
    }

    /**
     * 放置陷阱
     */
    _placeTraps() {
        // 根据关卡确定陷阱数量
        const trapCount = Math.min(2 + Math.floor(this.level / 2), 6);
        
        // 收集所有路径单元格
        const pathCells = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.maze[y][x] === CellType.PATH) {
                    pathCells.push({ x, y });
                }
            }
        }
        
        // 随机选择路径单元格放置陷阱
        for (let i = 0; i < trapCount && pathCells.length > 0; i++) {
            const index = Math.floor(Math.random() * pathCells.length);
            const cell = pathCells.splice(index, 1)[0];
            
            // 随机选择陷阱类型
            const trapType = Math.random() < 0.5 ? CellType.SLOW_TRAP : CellType.TELEPORT_TRAP;
            this.maze[cell.y][cell.x] = trapType;
        }
    }

    /**
     * 获取指定位置的单元格类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {number} 单元格类型
     */
    getCellType(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return CellType.WALL;
        }
        return this.maze[y][x];
    }

    /**
     * 检查指定位置是否可以移动
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {boolean} 是否可以移动
     */
    canMove(x, y) {
        const cellType = this.getCellType(x, y);
        return cellType !== CellType.WALL;
    }

    /**
     * 计算星星总数
     * @returns {number} 星星总数
     */
    countStars() {
        let count = 0;
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.maze[y][x] === CellType.STAR) {
                    count++;
                }
            }
        }
        return count;
    }

    /**
     * 获取所有路径单元格
     * @returns {Array} 路径单元格坐标数组
     */
    getPathCells() {
        const pathCells = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.maze[y][x] !== CellType.WALL) {
                    pathCells.push({ x, y });
                }
            }
        }
        return pathCells;
    }
}
