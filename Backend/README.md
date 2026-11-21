# Fashion Cloth Store - Database stage

1. `npm install`
2. Copy `.env.example` to `.env` and put your Atlas connection string in MONGODB_URI
3. `npm run seed`

Result: all 24 collections with indexes, plus demo data
(1 admin, 2 customers, 6 brands, 3 top + 11 sub categories, 40 products with variants,
3 coupons, banners, collections, size guides, settings).

Admin login: admin@fashionstore.com / Admin@12345
Customer login: customer1@example.com / Customer@123
