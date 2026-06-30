// --- 화면 전환 로직 ---
function switchView(viewId) {
    document.querySelectorAll(".view-section").forEach((view) => {
      view.classList.remove("active");
    });
    document.getElementById(viewId).classList.add("active");
  }
  
  // --- 시뮬레이터 기본 설정 ---
  const ROWS = 30;
  const COLS = 30;
  const gridElement = document.getElementById("grid");
  
  const START = { r: 0, c: 0 };
  const END = { r: ROWS - 1, c: COLS - 1 };
  
  let matrix = [];
  let isMouseDown = false;
  let dragMode = null; // 'draw' (벽 생성) 또는 'erase' (벽 삭제)
  let isRunning = false;
  
  // 💡 팀원 기능: 되돌리기(Undo)용 상태 저장 스택
  let historyStack = []; 
  
  // 💡 속도 표시 업데이트 기능
  function updateSpeedLabel(val) {
    document.getElementById("speed-val").innerText = `${val}ms`;
  }
  
  // 💡 팀원 기능: 상태 저장 함수 (깊은 복사)
  function saveState() {
    const matrixCopy = matrix.map((row) => [...row]);
    historyStack.push(matrixCopy);
    if (historyStack.length > 30) historyStack.shift(); // 메모리 관리를 위해 최근 30개만 저장
  }
  
  // 💡 팀원 기능: 되돌리기 기능
  function undoState() {
    if (isRunning) return;
    if (historyStack.length === 0) {
      alert("더 이상 되돌릴 이전 상태가 없습니다.");
      return;
    }
    matrix = historyStack.pop();
    renderMatrix();
  }
  
  function initGridStructure() {
    gridElement.innerHTML = "";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement("div");
        cell.classList.add("cell");
        cell.id = `cell-${r}-${c}`;
  
        cell.addEventListener("mousedown", () =>
          handleMouseDown(r, c, cell)
        );
        cell.addEventListener("mouseenter", () =>
          handleMouseEnter(r, c, cell)
        );
        gridElement.appendChild(cell);
      }
    }
    document.addEventListener("mouseup", () => {
      isMouseDown = false;
      dragMode = null;
    });
  }
  
  function generateNewMaze() {
    if (isRunning) return;
    saveState(); // 💡 팀원 연동: 생성 전 상태 저장
  
    matrix = Array.from({ length: ROWS }, () => Array(COLS).fill(1));
    let visited = Array.from({ length: ROWS }, () =>
      Array(COLS).fill(false)
    );
  
    function carve(r, c) {
      visited[r][c] = true;
      matrix[r][c] = 0;
      const dirs = [
        { dr: -2, dc: 0, wallR: -1, wallC: 0 },
        { dr: 2, dc: 0, wallR: 1, wallC: 0 },
        { dr: 0, dc: -2, wallR: 0, wallC: -1 },
        { dr: 0, dc: 2, wallR: 0, wallC: 1 },
      ];
      dirs.sort(() => Math.random() - 0.5);
  
      for (let i = 0; i < dirs.length; i++) {
        let nRow = r + dirs[i].dr;
        let nCol = c + dirs[i].dc;
        if (nRow >= 0 && nRow < ROWS && nCol >= 0 && nCol < COLS) {
          if (!visited[nRow][nCol]) {
            matrix[r + dirs[i].wallR][c + dirs[i].wallC] = 0;
            carve(nRow, nCol);
          }
        }
      }
    }
    carve(0, 0);
    matrix[START.r][START.c] = 0;
    matrix[START.r + 1][START.c] = 0;
    matrix[START.r][START.c + 1] = 0;
    matrix[END.r][END.c] = 0;
    matrix[END.r - 1][END.c] = 0;
    matrix[END.r][END.c - 1] = 0;
  
    renderMatrix();
  }
  
  function clearToBlank() {
    if (isRunning) return;
    saveState(); // 💡 팀원 연동: 초기화 전 상태 저장
    matrix = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    renderMatrix();
  }
  
  function renderMatrix() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.getElementById(`cell-${r}-${c}`);
        cell.className = "cell";
  
        if (matrix[r][c] === 1) cell.classList.add("wall");
        if (r === START.r && c === START.c) cell.classList.add("start");
        if (r === END.r && c === END.c) cell.classList.add("end");
      }
    }
  }
  
  // --- 💡 팀원 기능: 스마트 드래그 로직 ---
  function handleMouseDown(r, c, cell) {
    if (isRunning) return;
    if ((r === START.r && c === START.c) || (r === END.r && c === END.c))
      return;
  
    saveState(); // 💡 마우스 클릭 시점에 Undo용 상태 백업
  
    isMouseDown = true;
    dragMode = matrix[r][c] === 1 ? "erase" : "draw";
    applyBrush(r, c, cell);
  }
  
  function handleMouseEnter(r, c, cell) {
    if (!isMouseDown || isRunning || !dragMode) return;
    if ((r === START.r && c === START.c) || (r === END.r && c === END.c))
      return;
  
    applyBrush(r, c, cell);
  }
  
  function applyBrush(r, c, cell) {
    if (dragMode === "draw" && matrix[r][c] === 0) {
      matrix[r][c] = 1;
      cell.classList.add("wall");
    } else if (dragMode === "erase" && matrix[r][c] === 1) {
      matrix[r][c] = 0;
      cell.classList.remove("wall");
    }
  }
  
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  
  function toggleButtons(disabled) {
    document
      .querySelectorAll(".controls button")
      .forEach((btn) => (btn.disabled = disabled));
  }
  
  // --- 파이썬 서버 API 통신 및 통합 애니메이션 처리 ---
  async function runAlgorithm(type) {
    if (isRunning) return;
    isRunning = true;
    toggleButtons(true);
    clearVisitsOnly();
  
    // 💡 사용자가 입력한 시각화 슬라이더 속도 값을 가져옴
    const currentSpeed = parseInt(document.getElementById("speed-slider").value);
  
    try {
      const response = await fetch("http://127.0.0.1:8000/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matrix: matrix,
          start: START,
          end: END,
          algo_type: type,
        }),
      });
  
      const data = await response.json();
  
      if (!data.success) {
        alert("도착점으로 갈 수 있는 경로가 없습니다!");
        isRunning = false;
        toggleButtons(false);
        return;
      }
  
      // 서버가 보내준 탐색 순서 시각화 (슬라이더 변수 반영)
      for (let i = 0; i < data.visited_order.length; i++) {
        let node = data.visited_order[i];
        document
          .getElementById(`cell-${node.r}-${node.c}`)
          .classList.add("visited");
        await sleep(currentSpeed); // 💡 40ms 고정 해제 -> 동적 반영
      }
  
      // 최종 경로 시각화
      for (let i = 0; i < data.final_path.length; i++) {
        let node = data.final_path[i];
        document.getElementById(`cell-${node.r}-${node.c}`).className =
          "cell path";
        // 💡 경로 표시는 설정 속도의 절반 속도로 빠르게 진행 (최소 5ms 보장)
        await sleep(Math.max(5, Math.floor(currentSpeed / 1.6))); 
      }
    } catch (error) {
      console.error("서버 에러:", error);
      alert("파이썬 서버(FastAPI)가 실행 중인지 확인해 주세요!");
    }
  
    isRunning = false;
    toggleButtons(false);
  }
  
  function clearVisitsOnly() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.getElementById(`cell-${r}-${c}`);
        cell.classList.remove("visited", "path");
      }
    }
  }
  
  // 초기 세팅
  initGridStructure();
  generateNewMaze();