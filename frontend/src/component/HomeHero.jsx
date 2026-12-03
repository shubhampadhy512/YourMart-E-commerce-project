import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { SkeletonBlock } from "./Skeletons";
import "./HomeHero.css";

function getImage(product) {
    return product?.thumbnail || product?.images?.[0] || "";
}

function formatCategory(category = "Featured") {
    return category
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function formatPrice(price) {
    return typeof price === "number" ? price.toLocaleString("en-IN") : price;
}

function HomeHero({ products = [], isLoading = false }) {
    const rootRef = useRef(null);
    const featuredProducts = Array.isArray(products)
        ? products.filter((product) => product?.id != null && product.title && getImage(product)).slice(0, 3)
        : [];
    const featuredProduct = featuredProducts[0];

    useLayoutEffect(() => {
        let media;
        const context = gsap.context(() => {
            media = gsap.matchMedia();
            media.add({
                reduce: "(prefers-reduced-motion: reduce)",
                compact: "(max-width: 47.99rem)",
            }, ({ conditions }) => {
                if (conditions.reduce) return;

                const distance = conditions.compact ? 12 : 22;
                const intro = gsap.timeline({ defaults: { ease: "power3.out" } });

                intro
                    .fromTo("[data-hero-kicker]", { autoAlpha: 0, y: distance }, {
                        autoAlpha: 1,
                        y: 0,
                        duration: 0.6,
                    })
                    .fromTo("[data-hero-heading-line]", { yPercent: 112 }, {
                        yPercent: 0,
                        duration: 0.9,
                        stagger: 0.14,
                    }, "-=0.28")
                    .fromTo("[data-hero-copy]", { autoAlpha: 0, y: distance }, {
                        autoAlpha: 1,
                        y: 0,
                        duration: 0.65,
                    }, "-=0.48")
                    .fromTo("[data-hero-actions]", { autoAlpha: 0, y: distance * 0.7 }, {
                        autoAlpha: 1,
                        y: 0,
                        duration: 0.55,
                    }, "-=0.35")
                    .fromTo("[data-hero-stage]", { autoAlpha: 0, scale: 0.94, rotate: -2 }, {
                        autoAlpha: 1,
                        scale: 1,
                        rotate: 0,
                        duration: 1,
                    }, "-=0.72");
            });
        }, rootRef);

        return () => {
            media?.revert();
            context.revert();
        };
    }, []);

    useLayoutEffect(() => {
        if (!featuredProducts.length) return undefined;

        let media;
        const context = gsap.context(() => {
            media = gsap.matchMedia();
            media.add("(prefers-reduced-motion: no-preference) and (min-width: 48rem)", () => {
                gsap.fromTo("[data-hero-live-product]", { autoAlpha: 0, y: 18, scale: 0.97 }, {
                    autoAlpha: 1,
                    y: 0,
                    scale: 1,
                    duration: 0.75,
                    ease: "power3.out",
                });

                gsap.to("[data-hero-orbit]", {
                    rotate: 360,
                    duration: 54,
                    ease: "none",
                    repeat: -1,
                });

                gsap.utils.toArray("[data-hero-float]", rootRef.current).forEach((element, index) => {
                    gsap.to(element, {
                        y: index % 2 === 0 ? -10 : 10,
                        rotate: index % 2 === 0 ? -1.5 : 1.5,
                        duration: 3.6 + index * 0.5,
                        delay: index * 0.2,
                        ease: "sine.inOut",
                        repeat: -1,
                        yoyo: true,
                    });
                });
            });
        }, rootRef);

        return () => {
            media?.revert();
            context.revert();
        };
    }, [featuredProducts.length]);

    return (
        <section
            aria-labelledby="home-hero-title"
            className="home-hero relative isolate overflow-hidden px-6 py-12 md:px-12 lg:px-20"
            ref={rootRef}
        >
            <div aria-hidden="true" className="home-hero-backdrop">
                <span className="home-hero-orbit home-hero-orbit-one" data-hero-orbit />
                <span className="home-hero-orbit home-hero-orbit-two" data-hero-orbit />
                <span className="home-hero-spark home-hero-spark-one" />
                <span className="home-hero-spark home-hero-spark-two" />
            </div>

            <div className="home-hero-layout relative z-10 mx-auto grid w-full max-w-[90rem] grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
                <div className="home-hero-copy">
                    <span className="home-hero-kicker" data-hero-kicker>
                        <span aria-hidden="true" className="home-hero-kicker-mark">✳</span>
                        THE YOURMART EDIT
                    </span>
                    <h1 className="home-hero-title" id="home-hero-title">
                        <span className="home-hero-title-line">
                            <span data-hero-heading-line>Good things,</span>
                        </span>
                        <span className="home-hero-title-line home-hero-title-accent">
                            <span data-hero-heading-line>beautifully</span>
                        </span>
                        <span className="home-hero-title-line home-hero-title-accent">
                            <span data-hero-heading-line>found.</span>
                        </span>
                    </h1>
                    <p className="home-hero-description" data-hero-copy>
                        Discover pieces for the small rituals and big plans that make every day yours.
                    </p>
                    <div className="home-hero-actions" data-hero-actions>
                        <a className="home-hero-cta" href="#featured-products">
                            Explore the collection
                            <span aria-hidden="true">↗</span>
                        </a>
                        <span className="home-hero-caption">A fresh look at what’s here.</span>
                    </div>
                </div>

                <div
                    aria-label="Featured products from the live catalog"
                    className="home-hero-stage"
                    data-hero-stage
                    role="group"
                >
                    <span aria-hidden="true" className="home-hero-stage-halo" />

                    {featuredProduct ? (
                        <article className="home-hero-feature-card" data-hero-live-product>
                            <div className="home-hero-feature-image">
                                <img
                                    alt={featuredProduct.title}
                                    decoding="async"
                                    fetchPriority="high"
                                    height="720"
                                    loading="eager"
                                    src={getImage(featuredProduct)}
                                    width="720"
                                />
                            </div>
                            <div className="home-hero-feature-details">
                                <span>{formatCategory(featuredProduct.category)}</span>
                                <h2>{featuredProduct.title}</h2>
                                <strong>₹{formatPrice(featuredProduct.price)}</strong>
                            </div>
                        </article>
                    ) : (
                        isLoading ? (
                            <div className="home-hero-skeleton" role="status" aria-label="Loading featured products">
                                <SkeletonBlock className="home-hero-skeleton-image" />
                                <div className="home-hero-skeleton-details">
                                    <SkeletonBlock />
                                    <SkeletonBlock />
                                    <SkeletonBlock />
                                </div>
                            </div>
                        ) : (
                            <div className="home-hero-empty" role="status">
                                <span aria-hidden="true" className="home-hero-empty-mark">Y</span>
                                <span>Featured products are unavailable right now</span>
                            </div>
                        )
                    )}

                    {featuredProducts.slice(1).map((product, index) => (
                        <article
                            className={`home-hero-floating-product home-hero-floating-product-${index + 1}`}
                            data-hero-float
                            key={product.id}
                        >
                            <img
                                alt={`${product.title} product`}
                                decoding="async"
                                height="360"
                                loading="lazy"
                                src={getImage(product)}
                                width="360"
                            />
                            <span>{formatCategory(product.category)}</span>
                        </article>
                    ))}

                    <span aria-hidden="true" className="home-hero-stage-label">CURATED FOR YOUR EVERYDAY</span>
                </div>
            </div>
        </section>
    );
}

export default HomeHero;
