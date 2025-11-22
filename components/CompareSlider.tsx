import React, { useState, useRef, useEffect } from 'react';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface CompareSliderProps {
  original: string;
  processed: string;
  onApply: () => void;
  onDownload: () => void;
  onClose: () => void;
}

export const CompareSlider: React.FC<CompareSliderProps> = ({
  original,
  processed,
  onApply,
  onDownload,
  onClose
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = () => setIsResizing(true);
  
  const handleMouseUp = () => setIsResizing(false);

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPosition(percent);
  };

  // Handle touch events for mobile
  const handleTouchMove = (e: TouchEvent) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const touchX = e.touches[0].clientX;
      const x = Math.max(0, Math.min(touchX - rect.left, rect.width));
      const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
      setSliderPosition(percent);
  }

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isResizing]);

  return (
    <div className="flex flex-col h-full bg-gray-900">
        {/* Header */}
        <div className="bg-gray-800 p-4 flex justify-between items-center shadow-md z-10">
             <h2 className="text-white font-semibold">结果对比</h2>
             <div className="flex space-x-3">
                 <Button variant="secondary" size="sm" onClick={onClose}>返回编辑</Button>
                 <Button variant="primary" size="sm" onClick={onApply}>应用效果</Button>
                 <Button variant="outline" size="sm" className="border-white text-white hover:bg-gray-700 hover:text-white" onClick={onDownload} icon={<Download size={16}/>}>下载</Button>
             </div>
        </div>

        {/* Comparison Area */}
        <div className="flex-1 overflow-hidden flex items-center justify-center p-4">
            <div 
                ref={containerRef} 
                className="relative w-full max-w-5xl aspect-video select-none shadow-2xl border border-gray-700 rounded-lg overflow-hidden"
                style={{ maxHeight: '80vh' }}
            >
                {/* Bottom Image (Processed - After) */}
                <img 
                    src={processed} 
                    alt="After" 
                    className="absolute top-0 left-0 w-full h-full object-contain bg-gray-900" 
                />
                
                {/* Label After */}
                 <div className="absolute top-4 right-4 bg-black/50 text-white px-2 py-1 rounded text-sm font-bold pointer-events-none">
                    去水印后
                </div>

                {/* Top Image (Original - Before) - Clipped */}
                <div 
                    className="absolute top-0 left-0 w-full h-full overflow-hidden bg-gray-900"
                    style={{ width: `${sliderPosition}%`, borderRight: '2px solid white' }}
                >
                    <img 
                        src={original} 
                        alt="Before" 
                        className="absolute top-0 left-0 w-full h-max max-w-none h-full object-contain"
                        style={{ width: containerRef.current?.clientWidth ? containerRef.current.clientWidth : '100%' }} 
                         // This is tricky: to overlay perfectly, the inner img needs the same dimensions as container
                         // We use JS to force it or flex/grid tricks. 
                         // Simplified approach: object-contain works if both have same aspect ratio and container is responsive.
                    />
                     {/* Label Before */}
                    <div className="absolute top-4 left-4 bg-black/50 text-white px-2 py-1 rounded text-sm font-bold pointer-events-none">
                        原图
                    </div>
                </div>

                {/* Slider Handle */}
                <div 
                    className="absolute top-0 bottom-0 w-1 cursor-ew-resize z-10"
                    style={{ left: `${sliderPosition}%` }}
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleMouseDown}
                >
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-600">
                        <div className="flex">
                            <ChevronLeft size={14} />
                            <ChevronRight size={14} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};
