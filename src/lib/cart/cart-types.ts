export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CartProduct {
  productId: string;
  name: string;
  price: string;
  stockQuantity: number;
}
