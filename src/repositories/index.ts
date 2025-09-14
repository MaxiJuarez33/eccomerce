export { ProductRepository, productRepository } from './product.repository';
// Avoid re-exporting everything to prevent duplicate symbol exports
export { GenericRepository } from './generic.repository';
// Entities repository file defines multiple concrete repositories; we intentionally do not re-export a non-existent aggregate symbol.
export { CategoryRepository, categoryRepository } from './category.repository';
export { WishlistRepository, wishlistRepository } from './wishlist.repository';
export { OrderRepository, orderRepository } from './order.repository';
export { CartRepository, cartRepository } from './cart.repository';
export { AddressRepository, addressRepository } from './address.repository';
