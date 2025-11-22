import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToolType, Point, Stroke, EditorState, ImageSize } from '../types';
import { Hand, MousePointer2 } from 'lucide-react';

interface EditorCanvasProps {
  imageSrc: string;
  tool: ToolType;
  brushSize: number;
  onMaskChange: (hasMask: boolean) => void;
  onCanvasReady: (getMaskData: () => string) => void; // Callback to provide a function to get mask data
  undoTrigger: number; // Increment to trigger undo
  resetTrigger: number; // Increment to trigger reset
}

export const EditorCanvas: React.FC<EditorCanvasProps> = ({
  imageSrc,
  tool,
  brushSize,
  onMaskChange,
  onCanvasReady,
  undoTrigger,
  resetTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imageSize, setImageSize] = useState<ImageSize>({ width: 0, height: 0 });
  const [editorState, setEditorState] = useState<EditorState>({ scale: 1, translateX: 0, translateY: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState<Point | null>(null);
  
  // Drawing state
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);

  // Initialize Image
  useEffect(() => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      setImageSize({ width: img.width, height: img.height });
      // Center and fit image initially
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        const scaleX = clientWidth / img.width;
        const scaleY = clientHeight / img.height;
        const scale = Math.min(scaleX, scaleY, 1) * 0.9; // 90% fit
        const translateX = (clientWidth - img.width * scale) / 2;
        const translateY = (clientHeight - img.height * scale) / 2;
        setEditorState({ scale, translateX, translateY });
        setStrokes([]); // Clear strokes on new image
      }
    };
  }, [imageSrc]);

  // Helper to get mask data URL
  const getMaskDataUrl = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = imageSize.width;
    canvas.height = imageSize.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Fill background with black (keep)
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw strokes with white (remove)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'white';

    strokes.forEach(stroke => {
      ctx.lineWidth = stroke.size;
      ctx.beginPath();
      if (stroke.points.length > 0) {
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        stroke.points.forEach(p => ctx.lineTo(p.x, p.y));
      }
      ctx.stroke();
    });

    return canvas.toDataURL('image/png');
  }, [imageSize, strokes]);

  // Expose the getMaskData function to parent
  useEffect(() => {
    onCanvasReady(getMaskDataUrl);
  }, [getMaskDataUrl, onCanvasReady]);

  // Notify parent about mask existence
  useEffect(() => {
    onMaskChange(strokes.length > 0);
  }, [strokes, onMaskChange]);

  // Handle Undo
  useEffect(() => {
    if (undoTrigger > 0) {
      setStrokes(prev => prev.slice(0, -1));
    }
  }, [undoTrigger]);

  // Handle Reset
  useEffect(() => {
    if (resetTrigger > 0) {
      setStrokes([]);
    }
  }, [resetTrigger]);

  // Redraw Mask Canvas (Visual Red Overlay)
  useEffect(() => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw visual strokes (Red semi-transparent)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)'; // Red mask

    // Draw completed strokes
    strokes.forEach(stroke => {
      ctx.lineWidth = stroke.size;
      ctx.beginPath();
      if (stroke.points.length > 0) {
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        stroke.points.forEach(p => ctx.lineTo(p.x, p.y));
      }
      ctx.stroke();
    });

    // Draw current stroke
    if (currentStroke.length > 0) {
      ctx.lineWidth = brushSize;
      ctx.beginPath();
      ctx.moveTo(currentStroke[0].x, currentStroke[0].y);
      currentStroke.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }

  }, [strokes, currentStroke, imageSize, brushSize]);

  const getImageCoordinates = (e: React.MouseEvent | React.TouchEvent): Point | null => {
    if (!containerRef.current) return null;

    // Get client coordinates
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const rect = containerRef.current.getBoundingClientRect();
    
    // Calculate relative to the container (0,0 is top-left of container)
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;

    // Apply inverse transform to get back to image space
    // x_image = (x_screen - translateX) / scale
    const x = (relX - editorState.translateX) / editorState.scale;
    const y = (relY - editorState.translateY) / editorState.scale;

    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    const coords = getImageCoordinates(e);
    
    if (tool === ToolType.HAND) {
       setLastMousePos({ x: e.clientX, y: e.clientY });
    } else if (tool === ToolType.BRUSH && coords) {
       setCurrentStroke([coords]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();

    if (tool === ToolType.HAND) {
      const dx = e.clientX - (lastMousePos?.x || e.clientX);
      const dy = e.clientY - (lastMousePos?.y || e.clientY);
      setEditorState(prev => ({
        ...prev,
        translateX: prev.translateX + dx,
        translateY: prev.translateY + dy
      }));
      setLastMousePos({ x: e.clientX, y: e.clientY });
    } else if (tool === ToolType.BRUSH) {
      const coords = getImageCoordinates(e);
      if (coords) {
        setCurrentStroke(prev => [...prev, coords]);
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (tool === ToolType.BRUSH && currentStroke.length > 0) {
      setStrokes(prev => [...prev, { points: currentStroke, size: brushSize }]);
      setCurrentStroke([]);
    }
    setLastMousePos(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    // Prevent default browser zoom if possible (though React synthetic events are tricky here)
    // Usually needs native listener for non-passive, but strictly keeping to React for now.
    
    const zoomSensitivity = 0.001;
    const delta = -e.deltaY * zoomSensitivity;
    const newScale = Math.max(0.1, Math.min(5, editorState.scale + delta));
    
    // Calculate zoom center (mouse position)
    const rect = containerRef.current!.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Logic: Keep the point under mouse stationary
    // (mouseX - transX) / oldScale = (mouseX - newTransX) / newScale
    // mouseX - transX = (mouseX - newTransX) * (oldScale / newScale)
    // newTransX = mouseX - (mouseX - transX) * (newScale / oldScale)

    const newTranslateX = mouseX - (mouseX - editorState.translateX) * (newScale / editorState.scale);
    const newTranslateY = mouseY - (mouseY - editorState.translateY) * (newScale / editorState.scale);

    setEditorState({
      scale: newScale,
      translateX: newTranslateX,
      translateY: newTranslateY
    });
  };

  // Cursor style
  const cursorStyle = tool === ToolType.HAND 
    ? (isDragging ? 'grabbing' : 'grab') 
    : 'crosshair';

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-gray-100 select-none touch-none"
      style={{ cursor: cursorStyle }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
        {/* Transform Container */}
        <div
          style={{
            transform: `translate(${editorState.translateX}px, ${editorState.translateY}px) scale(${editorState.scale})`,
            transformOrigin: '0 0',
            width: imageSize.width,
            height: imageSize.height,
            position: 'absolute',
          }}
        >
          {/* Original Image Layer */}
          <img 
            src={imageSrc} 
            alt="To edit" 
            className="pointer-events-none select-none"
            style={{ width: '100%', height: '100%', display: 'block' }}
            draggable={false}
          />
          
          {/* Mask Layer */}
          <canvas
            ref={maskCanvasRef}
            width={imageSize.width}
            height={imageSize.height}
            className="absolute top-0 left-0 pointer-events-none"
          />
        </div>

        {/* Floating hints/controls overlay if needed */}
        <div className="absolute top-4 left-4 bg-white/90 px-3 py-1.5 rounded-lg shadow-sm text-xs text-gray-500 pointer-events-none">
            {tool === ToolType.BRUSH ? '画笔模式: 涂抹水印区域' : '抓手模式: 拖拽移动画布'} | 滚轮缩放
        </div>
    </div>
  );
};
