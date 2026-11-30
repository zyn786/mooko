/** Cache tags for public restaurant data. Keep ids/slugs only (tags are plain text). */
export const restaurantTag = (restaurantId: string) => `restaurant:${restaurantId}`
export const restaurantSlugTag = (slug: string) => `restaurant-slug:${slug}`
