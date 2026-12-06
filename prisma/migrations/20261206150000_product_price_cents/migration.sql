-- Product.price was stored in whole dollars while Order.amount was already in
-- cents. Standardise on integer cents (USD) everywhere.
UPDATE "Product" SET "price" = "price" * 100;
