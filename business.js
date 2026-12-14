
/* ==========================================
   BONGX031 BUSINESS ADVERTISING
   SUPABASE CONFIGURATION
========================================== */

const SUPABASE_URL =
    "https://fujvzfexlpytalsnzlvf.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_Zyfy56aRAOw93zMAABujJQ_5jj5XTU0";

const TABLE = "businesses";
const BUCKET = "business-images";

const REST_URL = `${SUPABASE_URL}/rest/v1/${TABLE}`;
const STORAGE_URL = `${SUPABASE_URL}/storage/v1/object`;

/* ==========================================
   SUPABASE HEADERS
========================================== */

function supabaseHeaders(extra = {}) {
    return {
        apikey: SUPABASE_KEY,
        ...extra
    };
}

/* ==========================================
   WEBSITE ELEMENTS
========================================== */

const contactForm = document.getElementById("contactForm");
const businessImage = document.getElementById("businessImage");
const imagePreview = document.getElementById("imagePreview");
const productGrid = document.getElementById("productGrid");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const searchButton = document.getElementById("searchButton");

const menuButton = document.getElementById("menuButton");
const navMenu = document.getElementById("navMenu");
const backToTop = document.getElementById("backToTop");

let advertisements = [];

/* ==========================================
   SUPABASE CONNECTION TEST
========================================== */

async function testSupabaseConnection() {
    try {
        const response = await fetch(
            `${REST_URL}?select=id&limit=1`,
            {
                method: "GET",
                headers: supabaseHeaders()
            }
        );

        if (!response.ok) {
            const error = await response.text();
            throw new Error(error);
        }

        console.log("BONGX031: Supabase connection successful.");

        return true;

    } catch (error) {
        console.error("Supabase connection error:", error);
        return false;
    }
}

/* ==========================================
   IMAGE PREVIEW
========================================== */

if (businessImage && imagePreview) {
    businessImage.addEventListener("change", function () {
        const file = this.files[0];

        imagePreview.innerHTML = "";

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Please select a JPG, PNG, WEBP or GIF image.");
            this.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Image must not exceed 5 MB.");
            this.value = "";
            return;
        }

        const preview = document.createElement("img");

        preview.src = URL.createObjectURL(file);
        preview.alt = "Image preview";
        preview.style.width = "100%";
        preview.style.maxWidth = "250px";
        preview.style.borderRadius = "10px";
        preview.style.marginTop = "10px";

        imagePreview.appendChild(preview);
    });
}

/* ==========================================
   UPLOAD IMAGE TO SUPABASE STORAGE
========================================== */

async function uploadImage(file) {
    if (!file) return null;

    const extensionMap = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif"
    };

    if (!extensionMap[file.type]) {
        throw new Error("Unsupported image format.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must not exceed 5 MB.");
    }

    const uniqueName =
        typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const filePath =
        `advertisements/${uniqueName}.${extensionMap[file.type]}`;

    const uploadURL =
        `${STORAGE_URL}/${BUCKET}/${filePath}`;

    const response = await fetch(uploadURL, {
        method: "POST",
        headers: supabaseHeaders({
            "Content-Type": file.type,
            "x-upsert": "false"
        }),
        body: file
    });

    if (!response.ok) {
        const error = await response.text();

        throw new Error(
            `Image upload failed (${response.status}): ${error}`
        );
    }

    return (
        `${SUPABASE_URL}/storage/v1/object/public/` +
        `${BUCKET}/${filePath}`
    );
}

/* ==========================================
   SUBMIT ADVERTISEMENT
========================================== */

if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const submitButton = contactForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        const originalText = submitButton
            ? (submitButton.textContent || submitButton.value)
            : "";

        try {
            if (submitButton) {
                submitButton.disabled = true;

                if (submitButton.tagName === "INPUT") {
                    submitButton.value = "Submitting...";
                } else {
                    submitButton.textContent = "Submitting...";
                }
            }

            const formData = new FormData(contactForm);

            const businessName =
                String(formData.get("business_name") || "").trim();

            const productName =
                String(formData.get("product_name") || "").trim();

            const category =
                String(formData.get("category") || "").trim();

            const description =
                String(formData.get("description") || "").trim();

            const location =
                String(formData.get("location") || "").trim();

            const priceValue =
                String(formData.get("price") || "").trim();

            const whatsapp =
                String(formData.get("whatsapp") || "").trim();

            const file = businessImage
                ? businessImage.files[0]
                : null;

            if (!businessName || !productName) {
                throw new Error(
                    "Please enter your business name and product name."
                );
            }

            const price = priceValue === ""
                ? 0
                : Number(priceValue);

            if (!Number.isFinite(price) || price < 0) {
                throw new Error("Please enter a valid price.");
            }

            let imageURL = null;

            if (file) {
                imageURL = await uploadImage(file);
            }

            const advertisement = {
                business_name: businessName,
                product_name: productName,
                category: category || null,
                description: description || null,
                location: location || null,
                price: price,
                whatsapp: whatsapp || null,
                image_path: imageURL
            };

            const response = await fetch(REST_URL, {
                method: "POST",
                headers: supabaseHeaders({
                    "Content-Type": "application/json",
                    "Prefer": "return=representation"
                }),
                body: JSON.stringify(advertisement)
            });

            if (!response.ok) {
                const error = await response.text();

                throw new Error(
                    `Database submission failed (${response.status}): ${error}`
                );
            }

            alert("Advertisement submitted successfully!");

            contactForm.reset();

            if (imagePreview) {
                imagePreview.innerHTML = "";
            }

            await loadAdvertisements();

        } catch (error) {
            console.error("Advertisement error:", error);

            alert(error.message || "Something went wrong.");

        } finally {
            if (submitButton) {
                submitButton.disabled = false;

                if (submitButton.tagName === "INPUT") {
                    submitButton.value = originalText || "Submit";
                } else {
                    submitButton.textContent = originalText || "Submit";
                }
            }
        }
    });
}

/* ==========================================
   LOAD ADVERTISEMENTS
========================================== */

async function loadAdvertisements() {
    if (!productGrid) return;

    productGrid.innerHTML = "<p>Loading advertisements...</p>";

    try {
        const response = await fetch(
            `${REST_URL}?select=*&order=created_at.desc`,
            {
                method: "GET",
                headers: supabaseHeaders()
            }
        );

        if (!response.ok) {
            const error = await response.text();

            throw new Error(
                `Loading failed (${response.status}): ${error}`
            );
        }

        advertisements = await response.json();

        displayAdvertisements(advertisements);

    } catch (error) {
        console.error("Loading advertisements error:", error);

        productGrid.innerHTML =
            "<p>Unable to load advertisements. Please try again.</p>";
    }
}

/* ==========================================
   DISPLAY ADVERTISEMENTS
========================================== */

function displayAdvertisements(items) {
    if (!productGrid) return;

    productGrid.innerHTML = "";

    if (!items || items.length === 0) {
        productGrid.innerHTML =
            "<p>No advertisements available yet.</p>";
        return;
    }

    items.forEach(function (item) {
        const card = document.createElement("div");
        card.className = "product-card";

        if (item.image_path) {
            const image = document.createElement("img");

            image.src = item.image_path;
            image.alt = item.product_name || "Advertisement";
            image.loading = "lazy";

            card.appendChild(image);
        }

        const content = document.createElement("div");
        content.className = "product-info";

        const business = document.createElement("h3");
        business.textContent = item.business_name || "Business";

        const product = document.createElement("h4");
        product.textContent = item.product_name || "Product";

        const category = document.createElement("p");
        category.textContent = item.category || "";

        const description = document.createElement("p");
        description.textContent = item.description || "";

        const location = document.createElement("p");
        location.textContent = item.location
            ? `Location: ${item.location}`
            : "";

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent =
            `Price: R${Number(item.price || 0).toFixed(2)}`;

        content.appendChild(business);
        content.appendChild(product);
        content.appendChild(category);
        content.appendChild(description);
        content.appendChild(location);
        content.appendChild(price);

        if (item.whatsapp) {
            const whatsappButton = document.createElement("a");

            const phone =
                String(item.whatsapp).replace(/\D/g, "");

            whatsappButton.href = `https://wa.me/${phone}`;
            whatsappButton.target = "_blank";
            whatsappButton.rel = "noopener noreferrer";
            whatsappButton.textContent = "Contact on WhatsApp";
            whatsappButton.className = "whatsapp-button";

            content.appendChild(whatsappButton);
        }

        card.appendChild(content);
        productGrid.appendChild(card);
    });
}

/* ==========================================
   SEARCH AND CATEGORY FILTER
========================================== */

function filterAdvertisements() {
    const searchTerm = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedCategory = categoryFilter
        ? categoryFilter.value.toLowerCase().trim()
        : "";

    const filtered = advertisements.filter(function (item) {
        const searchableText = [
            item.business_name,
            item.product_name,
            item.category,
            item.description,
            item.location
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            searchableText.includes(searchTerm);

        const matchesCategory =
            !selectedCategory ||
            selectedCategory === "all" ||
            String(item.category || "").toLowerCase() === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    displayAdvertisements(filtered);
}

if (searchButton) {
    searchButton.addEventListener("click", filterAdvertisements);
}

if (searchInput) {
    searchInput.addEventListener("input", filterAdvertisements);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", filterAdvertisements);
}

/* ==========================================
   MOBILE MENU
========================================== */

if (menuButton && navMenu) {
    menuButton.addEventListener("click", function () {
        navMenu.classList.toggle("active");

        menuButton.setAttribute(
            "aria-expanded",
            navMenu.classList.contains("active")
        );
    });

    navMenu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            navMenu.classList.remove("active");
            menuButton.setAttribute("aria-expanded", "false");
        });
    });
}

/* ==========================================
   BACK TO TOP
========================================== */

if (backToTop) {
    window.addEventListener("scroll", function () {
        backToTop.style.display =
            window.scrollY > 300 ? "block" : "none";
    });

    backToTop.addEventListener("click", function () {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}

/* ==========================================
   START WEBSITE
========================================== */

async function startWebsite() {
    console.log("BONGX031 website starting...");

    await testSupabaseConnection();

    await loadAdvertisements();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWebsite);
} else {
    startWebsite();
}
