import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getAllCatalogProducts, normalizeCatalogProduct } from "../lib/catalogProducts";
import { infoItem, Tyesofproduct } from "../features/infoItem";
import { ProductGridSkeleton } from "./Skeletons";
import "./HomeItem.css";

const formatPrice = (price) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(Number(price));

function HomeItem({ onProductsLoaded }) {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        const controller = new AbortController();

        getAllCatalogProducts({}, controller.signal)
            .then((catalogProducts) => {
                const products = catalogProducts.map(normalizeCatalogProduct);
                const groupedProducts = new Map();

                products.forEach((product) => {
                    const category = product.category?.trim() || "Other";
                    const categoryProducts = groupedProducts.get(category) || [];
                    categoryProducts.push(product);
                    groupedProducts.set(category, categoryProducts);
                });

                setCategories(Array.from(groupedProducts, ([category, categoryProducts]) => ({
                    category,
                    products: categoryProducts,
                })));
                onProductsLoaded?.(products.slice(0, 3));
            })
            .catch((requestError) => {
                if (requestError.name === "AbortError") return;
                setError(requestError instanceof Error
                    ? requestError.message
                    : "Unable to load products from the catalog.");
                onProductsLoaded?.([]);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [onProductsLoaded]);

    const openProduct = (product) => {
        dispatch(infoItem(product));
        navigate("/infoproduct");
    };

    const openCategory = (category) => {
        dispatch(Tyesofproduct(category));
        navigate("/searchitem");
    };

    if (loading) {
        return (
            <div className="home-wrapper">
                <ProductGridSkeleton sections={2} cardsPerSection={4} />
            </div>
        );
    }

    return (
        <div className="home-wrapper">
            {error && <p className="catalog-feedback catalog-error" role="alert">{error}</p>}
            {!error && categories.length === 0 && (
                <p className="catalog-feedback" role="status">No products are available yet.</p>
            )}
            <div className="item-main-container">
                {categories.map(({ category, products }) => (
                    <section className="category-section" key={category}>
                        <div className="category-header">
                            <h2 className="category-title">{category}</h2>
                            <button
                                className="view-all"
                                onClick={() => openCategory(category)}
                                type="button"
                            >
                                View all
                            </button>
                        </div>

                        <div className="products-grid">
                            {products.map((product) => (
                                <button
                                    aria-label={`View ${product.title}`}
                                    className="item-card"
                                    key={product.id}
                                    onClick={() => openProduct(product)}
                                    type="button"
                                >
                                    <div className="item-image-container">
                                        {product.thumbnail ? (
                                            <img
                                                alt={product.title}
                                                loading="lazy"
                                                src={product.thumbnail}
                                            />
                                        ) : (
                                            <span className="product-image-placeholder" aria-hidden="true">YM</span>
                                        )}
                                        <span className={`stock-badge${product.stock === 0 ? " is-sold-out" : ""}`}>
                                            {product.stock === 0 ? "Sold out" : `${product.stock} left`}
                                        </span>
                                    </div>
                                    <div className="item-info">
                                        <h3 className="product-name">{product.title}</h3>
                                        <div className="price-row">
                                            <span className="current-price">{formatPrice(product.price)}</span>
                                        </div>
                                        <p className="savings-text">{product.category || "Other"}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}

export default HomeItem;
