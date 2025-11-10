import { socket } from './websocket.js';

export function setupCanvas() {
  const canvas = document.getElementById('drawArea');
  const ctx = canvas.getContext('2d');

  // UI elements
  const colorInput = document.getElementById('colorPicker');
  const sizeInput = document.getElementById('brushSize');
  const clearBtn = document.getElementById('clearBtn');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');

  // drawing state
  let drawing = false;
  let color = colorInput ? colorInput.value : '#000';
  let brushSize = sizeInput ? parseInt(sizeInput.value, 10) : 3;

  // undo/redo stacks (store ImageData)
  const undoStack = [];
  const redoStack = [];
  const MAX_STACK = 50; // limit memory use

  // helpers to enable/disable UI buttons
  function updateUndoRedoButtons() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  // push current canvas state onto undo stack
  function pushUndoState() {
    try {
      // get full canvas image data
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStack.push(imageData);
      // cap stack size
      if (undoStack.length > MAX_STACK) undoStack.shift();
      updateUndoRedoButtons();
    } catch (err) {
      // getImageData can throw if canvas is tainted (CORS); handle gracefully
      console.warn('Could not push undo state:', err);
    }
  }

  // restore ImageData onto canvas
  function restoreImageData(imageData) {
    if (!imageData) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  // update local color/size listeners
  if (colorInput) colorInput.addEventListener('change', (e) => color = e.target.value);
  if (sizeInput) sizeInput.addEventListener('input', (e) => brushSize = parseInt(e.target.value, 10));

  // Start drawing: save state BEFORE stroke, clear redo stack
  canvas.addEventListener('mousedown', (e) => {
    // push current state for undo BEFORE the stroke begins
    pushUndoState();

    // drawing begins
    drawing = true;
    ctx.beginPath();
    ctx.moveTo(e.offsetX, e.offsetY);

    // new drawing invalidates redo history
    redoStack.length = 0;
    updateUndoRedoButtons();
  });

  // Drawing continues
  canvas.addEventListener('mousemove', (e) => {
    if (!drawing) return;
    const x = e.offsetX;
    const y = e.offsetY;

    ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.stroke();

    // broadcast points (simple point broadcast — you can migrate to begin/stroke/end protocol later)
    socket.emit('draw', { x, y, color, brushSize });
  });

  // End drawing
  ['mouseup', 'mouseleave'].forEach((evt) =>
    canvas.addEventListener(evt, () => { drawing = false; })
  );

  // Clear button: push undo state then clear and notify others
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      pushUndoState();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      socket.emit('clear');
      // clear redo because it's a new action
      redoStack.length = 0;
      updateUndoRedoButtons();
    });
  }

  // UNDO: pop undoStack -> push current to redoStack -> restore popped
  if (undoBtn) {
    undoBtn.addEventListener('click', () => {
      if (undoStack.length === 0) return;
      // push current state to redo
      try {
        const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        redoStack.push(current);
        if (redoStack.length > MAX_STACK) redoStack.shift();
      } catch (err) {
        console.warn('Could not push redo state:', err);
      }

      // pop last undo state and restore
      const prev = undoStack.pop();
      restoreImageData(prev);

      // notify others that canvas changed (simple approach: broadcast clear + replay is complex)
      // We'll broadcast a 'snapshot' is expensive; for simplicity, broadcast 'clear' and then
      // you could broadcast history ops instead. Here we emit a 'snapshot' as dataURL for small canvases.
      try {
        const snapshot = canvas.toDataURL();
        socket.emit('snapshot', { dataURL: snapshot });
      } catch (err) {
        // ignore if toDataURL fails
      }

      updateUndoRedoButtons();
    });
  }

  // REDO: pop redoStack -> push current to undoStack -> restore popped
  if (redoBtn) {
    redoBtn.addEventListener('click', () => {
      if (redoStack.length === 0) return;

      // push current state to undo
      try {
        const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        undoStack.push(current);
        if (undoStack.length > MAX_STACK) undoStack.shift();
      } catch (err) {
        console.warn('Could not push undo state (redo):', err);
      }

      // restore the last redo state
      const redoState = redoStack.pop();
      restoreImageData(redoState);

      // optionally broadcast snapshot to sync other clients
      try {
        const snapshot = canvas.toDataURL();
        socket.emit('snapshot', { dataURL: snapshot });
      } catch (err) { }

      updateUndoRedoButtons();
    });
  }

  // RECEIVE draw events from other clients (simple point drawing)
  socket.on('draw', (data) => {
    const { x, y, color: col, brushSize: bs } = data;
    // draw small segment (we assume each point is continuous; better to use begin/stroke protocol)
    ctx.beginPath();
    ctx.arc(x, y, bs / 2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  // RECEIVE clear from others
  socket.on('clear', () => {
    // push current state to undo BEFORE clearing? depends on desired behavior.
    // We'll not modify stacks here to avoid unexpected history from remote actions.
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  // RECEIVE snapshot (used for revert/redo broadcasting). Server should broadcast snapshot to all.
  socket.on('snapshot', ({ dataURL }) => {
    if (!dataURL) return;
    const img = new Image();
    img.src = dataURL;
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
  });

  // Ensure buttons initial state
  updateUndoRedoButtons();

  // initial push so undo can revert to blank if desired
  try {
    const initial = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStack.push(initial);
  } catch (err) {
    console.warn('Could not capture initial state:', err);
  }

  console.log('Canvas with reliable Undo/Redo is ready');
}
