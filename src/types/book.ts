/** A book document as returned by booknook-server. */
export interface Book {
  _id: string;
  title: string;
  author: string;
  category: string;
  image: string;
  description: string;
  totalCopies: number;
  availableCopies: number;
  addedByName: string;
  addedByEmail: string;
  createdAt: string;
}

export const BOOK_CATEGORIES = ["Fiction", "Science", "History", "Kids", "Others"] as const;
