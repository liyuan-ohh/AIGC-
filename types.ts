export enum ToolType {
  BRUSH = 'BRUSH',
  HAND = 'HAND',
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  points: Point[];
  size: number;
}

export interface ImageSize {
  width: number;
  height: number;
}

export interface EditorState {
  scale: number;
  translateX: number;
  translateY: number;
}
