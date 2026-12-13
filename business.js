
/* =====================================================
   BONGX031 BUSINESS ADVERTISING
   COMPLETE SUPABASE INTEGRATION
===================================================== */


/* 1. SUPABASE CONFIGURATION */

const SUPABASE_URL =
    "https://fujvzfexlpytalsnzlvf.supabase.co";

const SUPABASE_KEY =
    "YOUR_SB_PUBLISHABLE_KEY_HERE";

const TABLE = "businesses";

const BUCKET = "business-images";

const REST_URL =
    `${SUPABASE_URL}/rest/v1/${TABLE}`;

const STORAGE_URL =
    `${SUPABASE_URL}/storage/v1/object`;


/* 2. HTML ELEMENTS */

const advertisementForm =
    document.getElementById("contactForm");

const imageInput =
    document.getElementById("businessImage");

const imagePreview =
    document.getElementById("imagePreview");

const productGrid =
    document.getElementById("productGrid");

const searchInput =
    document.getElementById("searchInput");

const categoryFilter =
    document.getElementById("categoryFilter");

const searchButton =
    document.getElementById("searchButton");

const menuButton =
    document.getElementById("menuButton");

const navMenu =
    document.getElementById("navMenu");

const topButton =
    document.getElementById("backToTop");


/* 3. SUPABASE HEADERS */

function supabaseHeaders(extra = {}) {

    return {
        "apikey": SUPABASE_KEY,
        ...extra
    };

}


/* 4. CHECK CONFIGURATION */

function checkConfiguration() {

    if (
        !SUPABASE_URL ||
        !SUPABASE_KEY ||
        SUPABASE_KEY === "YOUR_SB_PUBLISHABLE_KEY_HERE"
    ) {
        throw new Error(
            "Please configure your Supabase URL and publishable key."
        );
    }

}


/* 5. IMAGE PREVIEW */

if (imageInput) {

    imageInput.addEventListener("change", function () {

        const file = this.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];

        if (!allowedTypes.includes(file.type)) {

            alert("Please select JPG, PNG, WEBP or GIF.");

            this.value = "";

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            alert("Maximum image size is 5 MB.");

            this.value = "";

            return;
        }

        const reader = new FileReader();

        reader.onload = function (event) {

            if (imagePreview) {

                imagePreview.src = event.target.result;

                imagePreview.style.display = "block";

            }

        };

        reader.readAsDataURL(file);

    });

}


/* 6. UPLOAD BUSINESS IMAGE */

async function uploadBusinessImage(file) {

    if (!file) return "";

    checkConfiguration();

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {

        throw new Error("Unsupported image format.");

    }

    if (file.size > 5 * 1024 * 1024) {

        throw new Error("Image exceeds 5 MB.");

    }

    const extension =
        file.name.split(".").pop().toLowerCase();

    const fileName =
        `${crypto.randomUUID()}.${extension}`;

    const filePath =
        `advertisements/${fileName}`;

    const uploadURL =
        `${STORAGE_URL}/${BUCKET}/${filePath}`;

    let response;

    try {

        response = await fetch(uploadURL, {

            method: "POST",

            headers: supabaseHeaders({
                "Content-Type": file.type,
                "x-upsert": "false"
            }),

            body: file

        });

    } catch (error) {

        console.error("Storage connection error:", error);

        throw new Error(
            "Cannot connect to Supabase Storage. Check your internet and Supabase URL."
        );

    }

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


/* 7. SUBMIT ADVERTISEMENT */

if (advertisementForm) {

    advertisementForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const submitButton =
                advertisementForm.querySelector(
                    'button[type="submit"]'
                );

            const originalText =
                submitButton?.textContent || "Submit";

            try {

                checkConfiguration();

                if (submitButton) {

                    submitButton.disabled = true;

                    submitButton.textContent =
                        "Uploading Advertisement...";

                }

                const formData =
                    new FormData(advertisementForm);

                const getValue = (...names) => {

                    for (const name of names) {

                        const value = formData.get(name);

                        if (
                            value !== null &&
                            String(value).trim()
                        ) {

                            return String(value).trim();

                        }

                    }

                    return "";

                };

                const businessName =
                    getValue("business_name", "businessName");

                const productName =
                    getValue("product_name", "productName");

                if (!businessName || !productName) {

                    throw new Error(
                        "Business name and product name are required."
                    );

                }

                const file =
                    imageInput?.files?.[0] || null;

                // Upload picture first

                const imagePath =
                    await uploadBusinessImage(file);

                // Prepare advertisement

                const advertisement = {

                    business_name: businessName,

                    product_name: productName,

                    category: getValue("category"),

                    description: getValue("description"),

                    location: getValue("location"),

                    price: Number(
                        getValue("price") || 0
                    ),

                    whatsapp: getValue("whatsapp"),

                    image_path: imagePath

                };

                // Save to database

                const response = await fetch(
                    REST_URL,
                    {

                        method: "POST",

                        headers: supabaseHeaders({

                            "Content-Type": "application/json",

                            "Prefer": "return=representation"

                        }),

                        body: JSON.stringify(advertisement)

                    }
                );

                if (!response.ok) {

                    const error = await response.text();

                    throw new Error(
                        "Database error: " + error
                    );

                }

                alert(
                    "Advertisement successfully submitted!"
                );

                advertisementForm.reset();

                if (imagePreview) {

                    imagePreview.src = "";

                    imagePreview.style.display = "none";

                }

                await loadAdvertisements();

            } catch (error) {

                console.error("Advertisement error:", error);

                alert(error.message);

            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    submitButton.textContent = originalText;

                }

            }

        }

    );

}


/* 8. LOAD ADVERTISEMENTS */

let allAdvertisements = [];

async function loadAdvertisements() {

    if (!productGrid) return;

    try {

        checkConfiguration();

        productGrid.innerHTML = `
            <div class="loading-message">
                Loading BONGX031 advertisements...
            </div>
        `;

        const response = await fetch(
            `${REST_URL}?select=*&order=created_at.desc`,

            {
                method: "GET",

                headers: supabaseHeaders()

            }
        );

        if (!response.ok) {

            throw new Error(await response.text());

        }

        allAdvertisements = await response.json();

        displayAdvertisements(allAdvertisements);

    } catch (error) {

        console.error("Loading error:", error);

        productGrid.innerHTML = `
            <div class="no-products">
                <h3>Advertisements could not be loaded</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    }

}


/* 9. SAFE TEXT DISPLAY */

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );

}


/* 10. DISPLAY ADVERTISEMENTS */

function displayAdvertisements(advertisements) {

    if (!productGrid) return;

    productGrid.innerHTML = "";

    if (!advertisements || advertisements.length === 0) {

        productGrid.innerHTML = `
            <div class="no-products">
                <h3>No advertisements found</h3>
                <p>Be the first business to advertise on BONGX031.</p>
            </div>
        `;

        return;

    }

    advertisements.forEach(business => {

        const card = document.createElement("div");

        card.className = "product-card";

        const imageContainer =
            document.createElement("div");

        imageContainer.className = "product-image";

        const image = document.createElement("img");

        if (business.image_path) {

            image.src = business.image_path;

        }

        image.alt =
            business.product_name || "Business advertisement";

        image.loading = "lazy";

        imageContainer.appendChild(image);

        const category = document.createElement("span");

        category.className = "category";

        category.textContent =
            business.category || "General";

        imageContainer.appendChild(category);

        const info = document.createElement("div");

        info.className = "product-info";

        const businessTitle = document.createElement("h3");

        businessTitle.className = "business-name";

        businessTitle.textContent =
            business.business_name || "";

        const productTitle = document.createElement("h4");

        productTitle.textContent =
            business.product_name || "";

        const description = document.createElement("p");

        description.className = "description";

        description.textContent =
            business.description || "";

        const location = document.createElement("p");

        location.className = "location";

        location.textContent =
            "📍 " + (business.location || "");

        const bottom = document.createElement("div");

        bottom.className = "product-bottom";

        const price = document.createElement("span");

        price.className = "price";

        price.textContent =
            "R" + Number(business.price || 0).toFixed(2);

        const whatsapp = document.createElement("a");

        whatsapp.className = "whatsapp-btn";

        let number = String(business.whatsapp || "")
            .replace(/\D/g, "");

        if (number.startsWith("0")) {

            number = "27" + number.substring(1);

        }

        if (/^27\d{9}$/.test(number)) {

            const message = encodeURIComponent(
                "Hello, I am interested in " +
                (business.product_name || "your product") +
                " advertised on BONGX031."
            );

            whatsapp.href =
                `https://wa.me/${number}?text=${message}`;

            whatsapp.target = "_blank";

            whatsapp.rel = "noopener noreferrer";

            whatsapp.textContent = "WhatsApp";

        } else {

            whatsapp.textContent =
                "Contact unavailable";

        }

        bottom.appendChild(price);

        bottom.appendChild(whatsapp);

        info.appendChild(businessTitle);

        info.appendChild(productTitle);

        info.appendChild(description);

        info.appendChild(location);

        info.appendChild(bottom);

        card.appendChild(imageContainer);

        card.appendChild(info);

        productGrid.appendChild(card);

    });

}


/* 11. SEARCH AND CATEGORY FILTER */

function searchAdvertisements() {

    const search = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const selectedCategory = categoryFilter
        ? categoryFilter.value.toLowerCase()
        : "all";

    const filtered = allAdvertisements.filter(business => {

        const text = [

            business.business_name,

            business.product_name,

            business.description,

            business.location,

            business.category

        ].join(" ").toLowerCase();

        const matchesSearch =
            text.includes(search);

        const matchesCategory =
            selectedCategory === "all" ||
            String(business.category || "").toLowerCase() ===
            selectedCategory;

        return matchesSearch && matchesCategory;

    });

    displayAdvertisements(filtered);

}

if (searchButton) {

    searchButton.addEventListener(
        "click",
        searchAdvertisements
    );

}

if (searchInput) {

    searchInput.addEventListener(
        "input",
        searchAdvertisements
    );

}

if (categoryFilter) {

    categoryFilter.addEventListener(
        "change",
        searchAdvertisements
    );

}


/* 12. MOBILE NAVIGATION */

if (menuButton && navMenu) {

    menuButton.addEventListener("click", function () {

        navMenu.classList.toggle("active");

    });

}

document.querySelectorAll("#navMenu a").forEach(link => {

    link.addEventListener("click", function () {

        navMenu?.classList.remove("active");

    });

});


/* 13. BACK TO TOP */

if (topButton) {

    window.addEventListener("scroll", function () {

        if (window.scrollY > 400) {

            topButton.classList.add("show");

        } else {

            topButton.classList.remove("show");

        }

    });

    topButton.addEventListener("click", function () {

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    });

}


/* 14. INITIALIZE WEBSITE */

function initializeBONGX031() {

    loadAdvertisements();

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeBONGX031
    );

} else {

    initializeBONGX031();

}
