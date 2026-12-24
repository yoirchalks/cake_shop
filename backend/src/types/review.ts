export interface ReviewDto {
  id: string;
  rating: number;
  comment: string | null;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReviewsDto {
  // null when there are no visible reviews.
  averageRating: number | null;
  count: number;
  reviews: ReviewDto[];
}

export interface MyReviewDto {
  // True once the customer has a completed, paid order for the cake.
  eligible: boolean;
  review: ReviewDto | null;
}

export interface AdminReviewDto extends ReviewDto {
  hidden: boolean;
  product: { id: string; slug: string; nameEn: string; nameHe: string };
  userEmail: string;
}
