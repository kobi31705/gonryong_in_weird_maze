from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
import uvicorn

app = FastAPI()

# 프론트엔드(HTML)에서 API를 호출할 수 있도록 CORS 허용 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MazeRequest(BaseModel):
    matrix: List[List[int]]
    start: Dict[str, int]
    end: Dict[str, int]
    algo_type: str

@app.post("/solve")
def solve_maze(req: MazeRequest):
    matrix = req.matrix
    start = req.start
    end = req.end
    
    ROWS = len(matrix)
    COLS = len(matrix[0])
    
    visited_order = [] 
    path = []          
    
    dRow = [-1, 1, 0, 0]
    dCol = [0, 0, -1, 1]
    
    visited = [[False for _ in range(COLS)] for _ in range(ROWS)]
    parent = {}
    
    found = False

    # ------------------ BFS 로직 ------------------
    if req.algo_type == 'BFS':
        queue = [(start['r'], start['c'])]
        visited[start['r']][start['c']] = True
        
        while queue:
            r, c = queue.pop(0) 
            
            if r == end['r'] and c == end['c']:
                found = True
                break
                
            if not (r == start['r'] and c == start['c']):
                visited_order.append({"r": r, "c": c})
                
            for i in range(4):
                nr, nc = r + dRow[i], c + dCol[i]
                if 0 <= nr < ROWS and 0 <= nc < COLS:
                    if not visited[nr][nc] and matrix[nr][nc] != 1:
                        queue.append((nr, nc))
                        visited[nr][nc] = True
                        parent[f"{nr},{nc}"] = {"r": r, "c": c}
    
    # ------------------ DFS 로직 (수정됨) ------------------
    elif req.algo_type == 'DFS':
        stack = [(start['r'], start['c'])]
        visited[start['r']][start['c']] = True
        
        while stack:
            r, c = stack.pop() 
            
            if r == end['r'] and c == end['c']:
                found = True
                break
                
            if not (r == start['r'] and c == start['c']):
                visited_order.append({"r": r, "c": c})
                
            # DFS의 깊이 탐색 특성을 유지하기 위해 4방향을 순서대로 탐색
            for i in range(4):
                nr, nc = r + dRow[i], c + dCol[i]
                if 0 <= nr < ROWS and 0 <= nc < COLS:
                    if not visited[nr][nc] and matrix[nr][nc] != 1:
                        stack.append((nr, nc))
                        visited[nr][nc] = True  # 넣을 때 방문 처리하여 중복 방지
                        parent[f"{nr},{nc}"] = {"r": r, "c": c}

    # ------------------ 경로 역추적 ------------------
    if found:
        curr_key = f"{end['r']},{end['c']}"
        while curr_key in parent:
            curr_node = parent[curr_key]
            if curr_node['r'] == start['r'] and curr_node['c'] == start['c']:
                break
            path.append(curr_node)
            curr_key = f"{curr_node['r']},{curr_node['c']}"
            
        path.reverse() 

    return {
        "success": found,
        "visited_order": visited_order,
        "final_path": path
    }

if __name__ == "__main__":
    print("🚀 서버를 시작합니다... 잠시만 기다려주세요!")
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)