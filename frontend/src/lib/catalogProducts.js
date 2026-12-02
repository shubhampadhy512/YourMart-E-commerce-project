import { apiRequest } from "./api";

const CATALOG_PAGE_SIZE = 100;

export async function getAllCatalogProducts(filters = {}, signal) {
    const products = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
        const params = new URLSearchParams({
            page: String(page),
            limit: String(CATALOG_PAGE_SIZE),
        });

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== null && String(value).trim()) {
                params.set(key, String(value).trim());
            }
        });

        const result = await apiRequest(`/api/products?${params.toString()}`, { signal });
        if (Array.isArray(result.products)) products.push(...result.products);

        const pageCount = Number(result.pagination?.pages);
        totalPages = Number.isInteger(pageCount) && pageCount >= 0 ? pageCount : page;
        page += 1;
    }

    return products;
}

export function normalizeCatalogProduct(product) {
    const image = product.imageUrl || "";

    return {
        ...product,
        id: product._id,
        title: product.name,
        thumbnail: image,
        images: image ? [image] : [],
        brand: product.seller?.username || "YourMart seller",
        rating: 0,
        discountPercentage: 0,
        reviews: [],
        quantityForSale: product.quantityForSale ?? product.stock ?? 0,
        quantitySold: product.quantitySold ?? 0,
        stock: product.stock ?? 0,
    };
}
