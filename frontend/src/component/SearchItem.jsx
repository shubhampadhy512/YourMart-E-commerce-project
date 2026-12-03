import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getAllCatalogProducts, normalizeCatalogProduct } from "../lib/catalogProducts";
import { infoItem } from "../features/infoItem";
import { ProductGridSkeleton } from "./Skeletons";
import "./SearchItem.css";

const formatPrice = (price) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
}).format(Number(price));

function SearchItem() {
    const searchTerm = useSelector((state) => state.info.typesofproduct);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const query = typeof searchTerm === "string" ? searchTerm.trim() : "";

    useEffect(() => {
        if (!query) return undefined;

        const controller = new AbortController();
        getAllCatalogProducts({ keyword: query }, controller.signal)
            .then((catalogProducts) => {
                setProducts(catalogProducts.map(normalizeCatalogProduct));
                setError("");
            })
            .catch((requestError) => {
                if (requestError.name === "AbortError") return;
                setError(requestError instanceof Error
                    ? requestError.message
                    : "Unable to search the product catalog.");
                setProducts([]);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [query]);

    const openProduct = (product) => {
        dispatch(infoItem(product));
        navigate("/infoproduct");
    };

    if (!query) {
        return (
            <main className="home-wrapper">
                <p className="catalog-feedback" role="status">Search for a product or category to see results.</p>
            </main>
        );
    }

    return (
        <main className="home-wrapper">
            <div className="category-header">
                <h1 className="category-title">
                    Search results{query ? ` for “${query}”` : ""}
                </h1>
            </div>
            {loading ? (
                <ProductGridSkeleton
                    cardsPerSection={6}
                    label="Searching the catalog"
                    showSectionHeading={false}
                />
            ) : (
                <>
                    {error && <p className="catalog-feedback catalog-error" role="alert">{error}</p>}
                    {!error && products.length === 0 && (
                        <div className="search-empty-state" role="status">
                            <h2>No products found</h2>
                            <p>Try a different product name or category.</p>
                            <button className="home-btn" onClick={() => navigate("/")} type="button">
                                Go back to shop
                            </button>
                        </div>
                    )}
                    {products.length > 0 && (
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
                                            <img alt={product.title} loading="lazy" src={product.thumbnail} />
                                        ) : (
                                            <span className="product-image-placeholder" aria-hidden="true">YM</span>
                                        )}
                                        <span className={`stock-badge${product.stock === 0 ? " is-sold-out" : ""}`}>
                                            {product.stock === 0 ? "Sold out" : `${product.stock} left`}
                                        </span>
                                    </div>
                                    <div className="item-info">
                                        <h2 className="product-name">{product.title}</h2>
                                        <div className="price-row">
                                            <span className="current-price">{formatPrice(product.price)}</span>
                                        </div>
                                        <p className="savings-text">{product.category || "Other"}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </>
            )}
        </main>
    );
}

export default SearchItem;
