export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReviews {
  // null when there are no visible reviews.
  averageRating: number | null;
  count: number;
  reviews: Review[];
}

export interface MyReview {
  // True once the customer has a completed, paid order for the cake.
  eligible: boolean;
  review: Review | null;
}

export interface ReviewInput {
  rating: number;
  comment: string | null;
  displayName: string;
}

export const MAX_RATING = 5;
export const MAX_REVIEW_NAME = 60;
export const MAX_REVIEW_COMMENT = 2000;
