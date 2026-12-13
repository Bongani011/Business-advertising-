
/* =========================================================
   BONGX031 BUSINESS ADVERTISING
   SUPABASE INTEGRATION
========================================================= */

/* 1. SUPABASE CONFIGURATION */

const SUPABASE_URL =
    "https://fujvzfexlpytalsnzlvf.supabase.co";

const SUPABASE_KEY =
    "PASTE_YOUR_SB_PUBLISHABLE_KEY_HERE";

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


/* 4. IMAGE PREVIEW */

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


/* 5. UPLOAD IMAGE TO SUPABASE STORAGE */

async function uploadBusinessImage(file) {

    if (!file) return "";

    const extension =
        file.name.split(".").pop().toLowerCase();

    const allowed = ["jpg", "jpeg", "png", "webp", "gif"];

    if (!allowed.includes(extension)) {

        throw new Error("Unsupported image format.");

    }

    if (file.size > 5 * 1024 * 1024) {

        throw new Error("Image exceeds 5 MB.");

    }

    const fileName =
        `${crypto.randomUUID()}.${extension}`;

    const filePath =
        `advertisements/${fileName}`;

    const uploadResponse = await fetch(
        `${STORAGE_URL}/${BUCKET}/${filePath}`,
        {
            method: "POST",

            headers: supabaseHeaders({
                "Content-Type": file.type,
                "x-upsert": "false"
            }),

            body: file
        }
    );

    if (!uploadResponse.ok) {

        const error = await uploadResponse.text();

        throw new Error("Image upload failed: " + error);

    }

    return (
        `${SUPABASE_URL}/storage/v1/object/public/` +
        `${BUCKET}/${filePath}`
    );

}


/* 6. SUBMIT ADVERTISEMENT TO SUPABASE */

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
                submitButton
                    ? submitButton.textContent
                    : "";

            try {

                if (submitButton) {

                    submitButton.disabled = true;

                    submitButton.textContent =
                        "Uploading Advertisement...";

                }

                const formData =
                    new FormData(advertisementForm);

                // Read fields by their HTML name attributes.
                const getValue = (...names) => {

                    for (const name of names) {

                        const value = formData.get(name);

                        if (value !== null && String(value).trim()) {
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

                // Upload image first.
                const imagePath =
                    await uploadBusinessImage(file);

                // Prepare database record.
                const advertisement = {

                    business_name: businessName,

                    product_name: productName,

                    category:
                        getValue("category"),

                    description:
                        getValue("description"),

                    location:
                        getValue("location"),

                    price:
                        Number(
                            getValue("price") || 0
                        ),

                    whatsapp:
                        getValue("whatsapp"),

                    image_path: imagePath

                };

                // Save advertisement in Supabase.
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
                    "Your advertisement was successfully submitted!"
                );

                advertisementForm.reset();

                if (imagePreview) {

                    imagePreview.src = "";

                    imagePreview.style.display = "none";

                }

                await loadAdvertisements();

            } catch (error) {

                console.error(error);

                alert(error.message);

            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    submitButton.textContent =
                        originalText;

                }

            }

        }
    );

}


/* 7. LOAD ADVERTISEMENTS FROM SUPABASE */

let allAdvertisements = [];

async function loadAdvertisements() {

    if (!productGrid) return;

    productGrid.innerHTML = `
        <div class="loading-message">
            Loading BONGX031 advertisements...
        </div>
    `;

    try {

        const response = await fetch(
            `${REST_URL}?select=*&order=created_at.desc`,
            {
                method: "GET",
                headers: supabaseHeaders()
            }
        );

        if (!response.ok) {

            throw new Error(
                "Could not load advertisements: " +
                await response.text()
            );

        }

        allAdvertisements = await response.json();

        displayAdvertisements(allAdvertisements);

    } catch (error) {

        console.error(error);

        productGrid.innerHTML = `
            <div class="no-products">
                <h3>Advertisements could not be loaded</h3>
                <p>Check your Supabase configuration and database policies.</p>
            </div>
        `;

    }

}


/* 8. DISPLAY ADVERTISEMENTS */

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

        image.src = business.image_path || "";

        image.alt = business.product_name || "Business advertisement";

        image.loading = "lazy";

        imageContainer.appendChild(image);

        const category = document.createElement("span");

        category.className = "category";

        category.textContent = business.category || "General";

        imageContainer.appendChild(category);

        const info = document.createElement("div");

        info.className = "product-info";

        const businessTitle = document.createElement("h3");

        businessTitle.className = "business-name";

        businessTitle.textContent = business.business_name || "";

        const productTitle = document.createElement("h4");

        productTitle.textContent = business.product_name || "";

        const description = document.createElement("p");

        description.className = "description";

        description.textContent = business.description || "";

        const location = document.createElement("p");

        location.className = "location";

        location.textContent = "📍 " + (business.location || "");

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

        const validNumber = /^27\d{9}$/.test(number);

        if (validNumber) {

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

            whatsapp.textContent = "Contact unavailable";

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


/* 9. SEARCH AND CATEGORY FILTER */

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


/* 10. MOBILE MENU */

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


/* 11. BACK TO TOP */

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


/* 12. INITIALIZE BONGX031 */

document.addEventListener("DOMContentLoaded", function () {

    loadAdvertisements();

});
