import { memo, useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Tyesofproduct } from "../features/infoItem";
import { apiRequest } from "../lib/api";
import { normalizeCatalogProduct } from "../lib/catalogProducts";
import "./SearchTab.css";

function SearchBarTab({ onFocus, onClose, searchOpen, onSearchSelect }) {
    const [text, setText] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [searchError, setSearchError] = useState("");
    const dispatch = useDispatch();

    useEffect(() => {
        const query = text.trim();
        if (query.length < 2) return undefined;

        const controller = new AbortController();
        const timer = setTimeout(() => {
            apiRequest(`/api/products?keyword=${encodeURIComponent(query)}&limit=5`, {
                signal: controller.signal,
            })
                .then((result) => {
                    setSuggestions((Array.isArray(result.products) ? result.products : [])
                        .map(normalizeCatalogProduct));
                    setSearchError("");
                })
                .catch((requestError) => {
                    if (requestError.name !== "AbortError") {
                        setSearchError(requestError instanceof Error
                            ? requestError.message
                            : "Unable to load product suggestions.");
                    }
                });
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [text]);

    const submitSearch = useCallback((searchText = text) => {
        const query = searchText.trim();
        if (!query) return;

        setSuggestions([]);
        setSearchError("");
        dispatch(Tyesofproduct(query));
        onSearchSelect?.();
        onClose?.();
    }, [text, dispatch, onSearchSelect, onClose]);

    const selectSuggestion = (product) => {
        setText(product.title);
        submitSearch(product.title);
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            submitSearch();
        }
    };

    return (
        <div className="search-component">
            <div className="search-container">
                <input
                    aria-label="Search products"
                    autoComplete="off"
                    onChange={(event) => {
                        setText(event.target.value);
                        setSearchError("");
                    }}
                    onFocus={onFocus}
                    onKeyDown={handleKeyDown}
                    placeholder="Search products..."
                    type="search"
                    value={text}
                />
                <button
                    aria-label="Submit product search"
                    onClick={() => submitSearch()}
                    type="button"
                >
                    🔍
                </button>
            </div>

            <div className="suggestion-outer-container">
                {searchOpen && searchError && (
                    <p className="search-feedback" role="alert">{searchError}</p>
                )}
                {searchOpen && text.trim().length >= 2 && suggestions.length > 0 && (
                    <div className="suggestion-container">
                        <ul>
                            {suggestions.map((product) => (
                                <li key={product.id}>
                                    <button
                                        onClick={() => selectSuggestion(product)}
                                        type="button"
                                    >
                                        <span>{product.title}</span>
                                        <small>{product.category || "Other"}</small>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}

export default memo(SearchBarTab);
