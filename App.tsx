import React, { useState, useCallback } from 'react';
import { EditorCanvas } from './components/EditorCanvas';
import { CompareSlider } from './components/CompareSlider';
import { Button } from './components/Button';
import { removeWatermark } from './services/geminiService';
import { ToolType } from './types';
import { 
  Upload, 
  Eraser, 
  Hand, 
  Undo, 
  RotateCcw, 
  Wand2, 
  Image as ImageIcon,
  AlertCircle
} from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [image, setImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  
  // Canvas Control State
  const [tool, setTool] = useState<ToolType>(ToolType.BRUSH);
  const [brushSize, setBrushSize] = useState<number>(20);
  const [hasMask, setHasMask] = useState(false);
  const [undoTrigger, setUndoTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  
  // Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [getMaskData, setGetMaskData] = useState<(() => string) | null>(null);

  // --- Handlers ---

  // File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImage(event.target.result as string);
        setProcessedImage(null);
        setHasMask(false);
        setError(null);
        setTool(ToolType.BRUSH);
      }
    };
    reader.readAsDataURL(file);
  };

  // AI Processing
  const handleProcess = async () => {
    if (!image || !getMaskData) return;
    
    setIsProcessing(true);
    setError(null);

    try {
      const maskDataUrl = getMaskData();
      const result = await removeWatermark(image, maskDataUrl);
      setProcessedImage(result);
    } catch (err: any) {
      setError(err.message || "处理失败，请稍后重试");
    } finally {
      setIsProcessing(false);
    }
  };

  // Apply Result (Iterative Editing)
  const handleApply = () => {
    if (processedImage) {
      setImage(processedImage);
      setProcessedImage(null);
      setHasMask(false);
      setResetTrigger(prev => prev + 1); // Clear mask
    }
  };

  // Download Result
  const handleDownload = () => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.href = processedImage;
    link.download = 'watermark-removed.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Canvas Callback
  const onCanvasReady = useCallback((fn: () => string) => {
    setGetMaskData(() => fn);
  }, []);

  // --- Render Modes ---

  // 1. Compare Mode
  if (image && processedImage) {
    return (
      <div className="h-screen w-full">
         <CompareSlider 
            original={image}
            processed={processedImage}
            onApply={handleApply}
            onDownload={handleDownload}
            onClose={() => setProcessedImage(null)}
         />
      </div>
    );
  }

  // 2. Editor Mode
  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm z-10 h-16">
        <div className="flex items-center space-x-2">
          <div className="bg-blue-600 text-white p-1.5 rounded-lg">
             <Wand2 size={20} />
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-700 to-blue-500 bg-clip-text text-transparent">
            去水印<span className="font-light text-gray-400 text-sm ml-1">V1.0</span>
          </h1>
        </div>
        
        <div>
            {image && (
                <label className="cursor-pointer text-sm text-gray-500 hover:text-blue-600 transition-colors flex items-center gap-1">
                    <Upload size={14}/> 
                    <span>更换图片</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
            )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
        
        {!image ? (
          // Empty State
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50">
             <div className="bg-white p-12 rounded-2xl shadow-sm border border-dashed border-gray-300 text-center max-w-lg w-full">
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ImageIcon size={40} />
                </div>
                <h3 className="text-2xl font-semibold text-gray-800 mb-2">上传图片开始去水印</h3>
                <p className="text-gray-500 mb-8">支持 JPG, PNG 格式，AI 智能识别并擦除</p>
                <label className="inline-flex">
                  <span className="px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 cursor-pointer shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center gap-2">
                    <Upload size={20} />
                    选择图片
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
             </div>
          </div>
        ) : (
          // Canvas Area
          <div className="flex-1 relative bg-gray-200/50 h-full">
             <EditorCanvas 
               imageSrc={image}
               tool={tool}
               brushSize={brushSize}
               onMaskChange={setHasMask}
               onCanvasReady={onCanvasReady}
               undoTrigger={undoTrigger}
               resetTrigger={resetTrigger}
             />

             {/* Loading Overlay */}
             {isProcessing && (
               <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-50 text-white">
                 <div className="relative w-24 h-24 mb-4">
                    <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
                    <Wand2 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-400 animate-pulse" size={32} />
                 </div>
                 <p className="text-lg font-medium">正在施展魔法擦除水印...</p>
                 <p className="text-sm text-gray-300 mt-2">AI 正在重绘画面细节</p>
               </div>
             )}

             {/* Error Message */}
             {error && (
               <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 z-40 max-w-md">
                  <AlertCircle size={20} />
                  <span>{error}</span>
                  <button onClick={() => setError(null)} className="ml-2 text-red-400 hover:text-red-600">✕</button>
               </div>
             )}
          </div>
        )}

      </main>

      {/* Toolbar Footer (Only visible when image loaded) */}
      {image && (
        <footer className="bg-white border-t border-gray-200 p-4 z-20">
           <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8">
              
              {/* Left: Tools */}
              <div className="flex items-center space-x-4 bg-gray-100 p-1.5 rounded-lg">
                  <button 
                    className={`p-2 rounded-md transition-all ${tool === ToolType.BRUSH ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setTool(ToolType.BRUSH)}
                    title="画笔 (涂抹水印)"
                  >
                    <Eraser size={20} />
                  </button>
                  <button 
                    className={`p-2 rounded-md transition-all ${tool === ToolType.HAND ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setTool(ToolType.HAND)}
                    title="抓手 (移动视图)"
                  >
                    <Hand size={20} />
                  </button>
              </div>

              {/* Middle: Settings */}
              <div className="flex-1 flex items-center space-x-6 w-full md:w-auto">
                 {/* Brush Size */}
                 <div className={`flex items-center space-x-3 flex-1 transition-opacity ${tool !== ToolType.BRUSH ? 'opacity-50 pointer-events-none' : ''}`}>
                    <span className="text-xs font-medium text-gray-500 w-12">笔刷 {brushSize}px</span>
                    <input 
                      type="range" 
                      min="5" 
                      max="100" 
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                 </div>

                 {/* History */}
                 <div className="flex items-center space-x-2 border-l border-gray-200 pl-4">
                    <button 
                      onClick={() => setUndoTrigger(p => p + 1)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                      title="撤销"
                    >
                      <Undo size={18} />
                    </button>
                    <button 
                      onClick={() => setResetTrigger(p => p + 1)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                      title="重置所有涂抹"
                    >
                      <RotateCcw size={18} />
                    </button>
                 </div>
              </div>

              {/* Right: Action */}
              <div className="w-full md:w-auto">
                 <Button 
                   onClick={handleProcess} 
                   disabled={!hasMask || isProcessing}
                   isLoading={isProcessing}
                   className="w-full md:w-auto shadow-blue-200 shadow-lg"
                   icon={<Wand2 size={18}/>}
                 >
                   开始去水印
                 </Button>
              </div>

           </div>
        </footer>
      )}
    </div>
  );
};

export default App;
