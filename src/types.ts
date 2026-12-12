export interface BookPage {
  id: string;
  content: string;
  author: string | null;
}

export type BookMode = 'landing' | 'read' | 'write' | 'preview';

export type TurnDirection = 'forward' | 'backward' | 'shuffle';

export interface PageSnapshot {
  mode: BookMode;
  pageNumber: number;
  totalPages: number;
  page?: BookPage;
  draftContent: string;
  author: string | null;
  isFirstPage: boolean;
  isLastPage: boolean;
  isSaved?: boolean;
}
