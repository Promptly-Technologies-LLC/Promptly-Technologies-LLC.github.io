export interface ComicNarrationPlacement {
  text: string;
  verticalPosition?: 'top' | 'center' | 'bottom';
  horizontalPosition?: 'left' | 'center' | 'right';
  align?: 'left' | 'center' | 'right';
}

export interface ComicPanelProps {
  text?: string;
  narrations?: ComicNarrationPlacement[];
  backgroundImage: string;
  altText?: string;
  verticalPosition?: 'top' | 'center' | 'bottom';
  horizontalPosition?: 'left' | 'center' | 'right';
  variant?: 'bounded' | 'unbounded';
  objectPosition?: string;
}
