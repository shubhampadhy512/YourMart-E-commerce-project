import { useCallback, useState } from "react";
import "./Home.css";
import HomeItem from './HomeItem';
import HomeHero from "./HomeHero";

function Home() {
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);

    const handleProductsLoaded = useCallback((products) => {
        setFeaturedProducts(products);
        setIsLoadingFeatured(false);
    }, []);

    return (
        <main className="home-container">
            <HomeHero products={featuredProducts} isLoading={isLoadingFeatured} />
            <div className="homeitem" id="featured-products">
                <HomeItem onProductsLoaded={handleProductsLoaded} />
            </div>
        </main>
    )
}

export default Home;