let currentUser = null;
let allItems = [];
let editingItemId = null;

function updatePlaceOptions(type, items) {

    const select = document.getElementById(type + "-place-filter");

    const selectedPlace = select.value;

    const places = [...new Set(
        items
            .map(item => item.location.trim())
            .filter(place => place !== "")
    )].sort();

    select.innerHTML = '<option value="">All places</option>';

    places.forEach(place => {

        const option = document.createElement("option");

        option.value = place;
        option.textContent = place;

        select.appendChild(option);

    });

    select.value = places.includes(selectedPlace) ? selectedPlace : "";

}


function renderFilteredItems(type) {

    const items = allItems.filter(item => item.type === type);

    const category = document.getElementById(type + "-category-filter").value;

    const place = document.getElementById(type + "-place-filter").value;

    const filteredItems = items.filter(item => {

        return (
            (!category || item.category === category) &&
            (!place || item.location.trim() === place)
        );

    });

    const list = document.getElementById(type + "-list");

    list.innerHTML = filteredItems.length
        ? filteredItems.map(itemCard).join("")
        : '<div class="empty">No matching items found.</div>';

    document.getElementById(type + "-count").textContent =
        filteredItems.length + " of " + items.length + " reports";

}

["missing", "found"].forEach(type => {

    document.getElementById(type + "-category-filter")
        .addEventListener("change", () => {
            renderFilteredItems(type);
        });

    document.getElementById(type + "-place-filter")
        .addEventListener("change", () => {
            renderFilteredItems(type);
        });

    document.getElementById("reset-" + type + "-filters")
        .addEventListener("click", () => {

            document.getElementById(type + "-category-filter").value = "";
            document.getElementById(type + "-place-filter").value = "";

            renderFilteredItems(type);

        });

});

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) => document.querySelectorAll(selector);

function toast(message) {
    const box = $("#toast");

    box.textContent = message;
    box.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        box.classList.remove("show");
    }, 3000);
}


async function api(url, options = {}) {

    const isFormData = options.body instanceof FormData;

    const config = {
        method: options.method || "GET",
        credentials: "include",
        headers: {
            ...(options.body && !isFormData ? {
                "Content-Type": "application/json"
            } : {})
        },
        ...(options.body ? {
            body: isFormData
                ? options.body
                : JSON.stringify(options.body)
        } : {})
    };

    const response = await fetch(url, config);

    let data = {};

    try {
        data = await response.json();
    } catch (error) {}

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}


function showAuth(mode = "login") {

    $("#auth-view").classList.remove("hidden");
    $("#app-view").classList.add("hidden");
    $("#top-user").classList.add("hidden");

    $$(".auth-tab").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.auth === mode
        );
    });

    $("#login-form").classList.toggle(
        "hidden",
        mode !== "login"
    );

    $("#register-form").classList.toggle(
        "hidden",
        mode !== "register"
    );
}


function showApp() {

    ensureProfileUI();

    $("#auth-view").classList.add("hidden");
    $("#app-view").classList.remove("hidden");
    $("#top-user").classList.remove("hidden");

    $("#top-user").textContent =
        currentUser.fullName + " · " + currentUser.course;

    $("#welcome-title").textContent =
        "Hello, " + currentUser.fullName.split(" ")[0] + "!";

    // ADMIN PANEL BUTTON
    const adminButton = $("#admin-panel-btn");

    if (adminButton) {
        adminButton.classList.toggle(
            "hidden",
            currentUser.role !== "admin"
        );
    }

    loadItems();
}


function openPage(page) {

    $$(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $$(".page").forEach(section => {
        section.classList.add("hidden");
    });

    $("#page-" + page).classList.remove("hidden");

    if (page === "claims") {
        loadReceivedClaims();
    }

    if (page === "myclaims") {
        loadMyClaims();
    }

    if (page === "profile") {
        loadProfile();
    }

    if (page === "missing" || page === "found") {
        loadItems();
    }
}


function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, character => {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character];

    });
}

function itemCard(item) {
    const ownerId = item.reportedBy?._id || item.reportedBy?.id || item.reportedBy;
    const currentUserId = currentUser?._id || currentUser?.id;

    const mine = ownerId && currentUserId &&
    ownerId.toString() === currentUserId.toString();

    const image = item.image
        ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}">`
        : "✧";

    let actions = "";
    let resolutionInfo = "";

    // OWNER ACTIONS
    if (mine) {
        if (item.status === "active" || item.status === "under_progress") {
            actions = `
                <button class="small-btn" data-action="edit-item" data-id="${item._id}">
                    Edit
                </button>

                ${item.status === "active" ? `
                    <button class="small-btn danger" data-action="delete-item" data-id="${item._id}">
                        Delete
                    </button>
                ` : ""}
            `;
        }
    }

    // NON-OWNER ACTIONS
    else if (item.status === "active" || item.status === "under_progress") {
        if (item.type === "found") {
            actions = `
                <button class="small-btn" data-action="claim-item" data-id="${item._id}">
                    This is my item
                </button>
            `;
        } else if (item.type === "missing") {
            actions = `
                <button class="small-btn" data-action="claim-item" data-id="${item._id}">
                    I found this item
                </button>
            `;
        }
    }

    // RESOLUTION INFORMATION
    if (item.status === "recovered") {
        const method = item.resolutionMethod || item.handoverMethod;

        if (method) {
            const methodLabel = method === "reception"
                ? "Took from reception"
                : "Claimed directly";

            resolutionInfo = `
                <p class="resolution-info">
                    <strong>Resolution:</strong> ${escapeHTML(methodLabel)}
                </p>
            `;
        }
    }

    const statusLabel = item.status === "under_progress"
        ? "Under Progress"
        : item.status === "recovered"
            ? "Recovered"
            : item.status === "closed"
                ? "Closed"
                : "Active";

    return `
        <article class="item-card">
            <div class="item-image">
                ${image}
            </div>

            <div class="item-content">
                <div class="item-top">
                    <span class="tag">${escapeHTML(item.type)}</span>
                    <span class="status">${escapeHTML(statusLabel)}</span>
                </div>

                <h3>${escapeHTML(item.title)}</h3>

                <p>${escapeHTML(item.description)}</p>

                <p>
                    ⌖ ${escapeHTML(item.location)}
                    · ${escapeHTML(item.category)}
                </p>

                <div class="item-meta">
                    ${item.reportedBy?.fullName
                        ? `Reported by ${escapeHTML(item.reportedBy.fullName)}`
                        : ""}
                    · ${item.date ? new Date(item.date).toLocaleDateString() : ""}
                </div>

                ${resolutionInfo}

                <div class="card-actions">
                    ${actions}
                </div>
            </div>
        </article>
    `;
}

async function loadItems() {

    try {

        const missing = await api("/api/items?type=missing");

        const found = await api("/api/items?type=found");

        const missingItems = missing.items || [];

        const foundItems = found.items || [];

        allItems = [...missingItems, ...foundItems];

        updatePlaceOptions("missing", missingItems);
        updatePlaceOptions("found", foundItems);

        renderFilteredItems("missing");
        renderFilteredItems("found");

        $("#missing-count").textContent =
            missingItems.length + " reports";

        $("#found-count").textContent =
            foundItems.length + " reports";

    } catch (error) {

        toast(error.message);

    }
}
function resolutionStatusHTML(claim) {
    const ownerConfirmed = !!claim.ownerConfirmedResolution;
    const claimantConfirmed = !!claim.claimantConfirmedResolution;
    const method = claim.resolutionMethod;
    const methodLabel = method === "reception" ? "From reception" :
        method === "direct" ? "Direct handover" : "Not selected";

    return `
        <div class="resolution-status">
            <p><strong>Resolution method:</strong> ${escapeHTML(methodLabel)}</p>
            <p><strong>Item owner:</strong> ${ownerConfirmed ? "Confirmed" : "Pending"}</p>
            <p><strong>Claimant:</strong> ${claimantConfirmed ? "Confirmed" : "Pending"}</p>
            ${ownerConfirmed && claimantConfirmed ? '<p><strong>Both confirmed.</strong></p>' :
                '<p>Item will be marked recovered only after both participants confirm the same method.</p>'}
        </div>
    `;
}

function resolutionButtonHTML(claim) {
    if (claim.status !== "approved" || claim.item?.status !== "under_progress") return "";
    const currentId = currentUser?._id || currentUser?.id;
    const ownerId = claim.itemOwner?._id || claim.itemOwner?.id || claim.itemOwner;
    const claimantId = claim.requestedBy?._id || claim.requestedBy?.id || claim.requestedBy;
    const isParticipant = [ownerId, claimantId].some(id => id && id.toString() === currentId?.toString());
    if (!isParticipant) return "";
    const confirmed = currentId?.toString() === ownerId?.toString()
        ? claim.ownerConfirmedResolution
        : claim.claimantConfirmedResolution;
    return `
        ${resolutionStatusHTML(claim)}
        ${!confirmed ? `<button class="small-btn" data-action="resolve-claim" data-id="${claim._id}">
            ${claim.resolutionMethod ? "Confirm Resolution" : "Resolve Case"}
        </button>` : '<span class="status">Your confirmation saved</span>'}
    `;
}

async function loadReceivedClaims() {

    try {

        const data = await api("/api/claims/received");

        const claims = data.claims || [];

        $("#received-list").innerHTML = claims.length
            ? claims.map(claim => `

                <article class="stack-card">

                    <div>

                        <h3>
                            ${escapeHTML(claim.item?.title || "Item")}
                            · ${escapeHTML(claim.status)}
                        </h3>

                        <p>
                            Requested by
                            ${escapeHTML(claim.requestedBy?.fullName || "Student")}
                        </p>

                        <p>${escapeHTML(claim.message)}</p>

                        <p>
                            ${escapeHTML(claim.responseMessage || "")}
                        </p>

                        <p>
                            Finder consent:
                            ${claim.finderContactShared ? "Yes" : "No"}
                        </p>

                        <p>
                            Claimant consent:
                            ${claim.claimantContactShared ? "Yes" : "No"}
                        </p>

                    </div>

                    <div class="stack-actions">

                        ${claim.status === "pending" ? `

                            <button class="small-btn"
                                data-action="approve"
                                data-id="${claim._id}">
                                Approve
                            </button>

                            <button class="small-btn danger"
                                data-action="reject"
                                data-id="${claim._id}">
                                Reject
                            </button>

                        ` : ""}

                        ${claim.status === "approved" &&
                            !claim.finderContactShared ? `

                            <button class="small-btn"
                                data-action="share-finder"
                                data-id="${claim._id}">
                                Share my contact
                            </button>

                        ` : ""}
                        ${claim.status === "approved" ? `
                            <button class="small-btn" data-action="open-chat" data-id="${claim._id}">
                                Chat
                            </button>
                        ` : ""}
                        ${resolutionButtonHTML(claim)}

                        ${claim.status === "approved" &&
                            claim.claimantContactShared ? `

                            <button class="small-btn"
                                data-action="contact"
                                data-id="${claim._id}">
                                View finder contact
                            </button>

                        ` : ""}

                    </div>

                </article>

            `).join("")
            : `<div class="empty">No claims received yet.</div>`;

    } catch (error) {

        $("#received-list").innerHTML =
            `<div class="empty">${escapeHTML(error.message)}</div>`;

    }
}


async function loadMyClaims() {

    try {

        const data = await api("/api/claims/my-claims");

        const claims = data.claims || [];

        $("#myclaims-list").innerHTML = claims.length
            ? claims.map(claim => `

                <article class="stack-card">

                    <div>

                        <h3>
                            ${escapeHTML(claim.item?.title || "Item")}
                            · ${escapeHTML(claim.status)}
                        </h3>

                        <p>
                            Item owner:
                            ${escapeHTML(claim.itemOwner?.fullName || "Student")}
                        </p>

                        <p>${escapeHTML(claim.message)}</p>

                        <p>
                            ${escapeHTML(claim.responseMessage || "")}
                        </p>

                        <p>
                            Item owner consent:
                            ${claim.finderContactShared ? "Yes" : "No"}
                        </p>

                        <p>
                            Your consent:
                            ${claim.claimantContactShared ? "Yes" : "No"}
                        </p>

                    </div>

                    <div class="stack-actions">

                        ${claim.status === "approved" &&
                            !claim.claimantContactShared ? `

                            <button class="small-btn"
                                data-action="share-claimant"
                                data-id="${claim._id}">
                                Share my contact
                            </button>

                        ` : ""}
                        ${claim.status === "approved" ? `
                            <button class="small-btn" data-action="open-chat" data-id="${claim._id}">
                                Chat
                            </button>
                        ` : ""}
                        ${resolutionButtonHTML(claim)}

                        ${claim.status === "approved" &&
                            claim.finderContactShared ? `

                            <button class="small-btn"
                                data-action="contact"
                                data-id="${claim._id}">
                                View item owner contact
                            </button>

                        ` : ""}

                        ${claim.status === "approved" &&
                          claim.item?.status === "under_progress" &&
                          claim.item?.handoverMethod === "reception" &&
                          claim.item?.receptionSubmitted ?

                        `<button class="small-btn"
                            data-action="collection"
                            data-item="${claim.item._id}">
                            Confirm collection
                        </button>`

                        : ""}

                    </div>

                </article>

            `).join("")
            : `<div class="empty">You have not submitted any claims.</div>`;

    } catch (error) {

        $("#myclaims-list").innerHTML =
            `<div class="empty">${escapeHTML(error.message)}</div>`;

    }
}


 // ==========================================
 // PROFILE PAGE
 // ==========================================

let profileEditing = false;

function ensureProfileUI() {

    if (document.getElementById("page-profile")) return;

    const sidebarNav = document.querySelector(".sidebar-nav");
    const appView = document.getElementById("app-view");

    if (!sidebarNav || !appView) return;

    // Create Profile navigation button
    const profileButton = document.createElement("button");

    profileButton.type = "button";
    profileButton.className = "nav-btn";
    profileButton.dataset.page = "profile";
    profileButton.textContent = "My Profile";

    sidebarNav.appendChild(profileButton);

    profileButton.addEventListener("click", () => {
        openPage("profile");
        closeSidebar();
    });

    // Create Profile page
    const profilePage = document.createElement("section");

    profilePage.id = "page-profile";
    profilePage.className = "page hidden";

    profilePage.innerHTML = `
        <div class="section-heading">
            <div>
                <span class="eyebrow">ACCOUNT</span>
                <h2>My Profile</h2>
                <p class="muted">
                    View and update your personal details.
                </p>
            </div>
        </div>

        <div class="stack-card profile-card">

            <form id="profile-form">

                <div class="form-grid">

                    <label>
                        Full name
                        <input name="fullName" required maxlength="100" disabled>
                    </label>

                    <label>
                        Phone number
                        <input name="phone" required maxlength="15" disabled>
                    </label>

                    <label>
                        College email
                        <input name="email" disabled>
                    </label>

                    <label>
                        PRN
                        <input name="PRN" disabled>
                    </label>

                    <label>
                        Year
                        <input name="year" required disabled>
                    </label>

                    <label class="wide">
                        Course
                        <input name="course" required disabled>
                    </label>

                </div>

                <div class="stack-actions" id="profile-actions">
                    <button type="button" class="small-btn" id="profile-edit-btn">
                        Edit profile
                    </button>
                </div>

            </form>

        </div>
    `;

    appView.appendChild(profilePage);

    const profileForm = document.getElementById("profile-form");

    profileForm.addEventListener("submit", saveProfile);

    profileActions();
}


// Manage profile buttons
function profileActions() {

    const actions = document.getElementById("profile-actions");

    if (!actions) return;

    if (profileEditing) {

        actions.innerHTML = `
            <button type="submit" class="small-btn">
                Save changes
            </button>

            <button type="button" class="small-btn danger" id="profile-cancel-btn">
                Cancel
            </button>
        `;

        document.getElementById("profile-cancel-btn")
            .addEventListener("click", () => {

                profileEditing = false;
                loadProfile();

            });

    } else {

        actions.innerHTML = `
            <button type="button" class="small-btn" id="profile-edit-btn">
                Edit profile
            </button>
        `;

        document.getElementById("profile-edit-btn")
            .addEventListener("click", () => {

                setProfileEditing(true);

            });

    }

}


// Enable or disable editable fields
function setProfileEditing(editing) {

    profileEditing = editing;

    const form = document.getElementById("profile-form");

    if (!form) return;

    ["fullName", "phone", "year", "course"].forEach(field => {
        form.elements[field].disabled = !editing;
    });

    // Email and PRN remain read-only
    form.elements.email.disabled = true;
    form.elements.PRN.disabled = true;

    profileActions();

}

// Fetch profile information
async function loadProfile() {

    try {

        const data = await api("/api/auth/me");

        currentUser = data.user;

        const form = document.getElementById("profile-form");

        if (!form) return;

        form.elements.fullName.value = data.user.fullName || "";
        form.elements.phone.value = data.user.phone || "";
        form.elements.email.value = data.user.email || "";
        form.elements.PRN.value = data.user.PRN || "";
        form.elements.year.value = data.user.year || "";
        form.elements.course.value = data.user.course || "";

        profileEditing = false;

        setProfileEditing(false);

    } catch (error) {

        toast(error.message);

    }

}


// Save updated profile
async function saveProfile(event) {

    event.preventDefault();

    const form = document.getElementById("profile-form");

    const profileData = {

        fullName: form.elements.fullName.value.trim(),
        phone: form.elements.phone.value.trim(),
        year: form.elements.year.value.trim(),
        course: form.elements.course.value.trim()

    };

    try {

        const data = await api("/api/auth/update-profile", {

            method: "PATCH",
            body: profileData

        });

        currentUser = data.user;

        profileEditing = false;

        toast("Profile updated successfully!");

        // Update header information
        $("#top-user").textContent =
            currentUser.fullName + " · " + currentUser.course;

        $("#welcome-title").textContent =
            "Hello, " + currentUser.fullName.split(" ")[0] + "!";

        await loadProfile();

    } catch (error) {

        toast(error.message);

    }

}
// CHAT UI AND FUNCTIONS

let activeChatClaimId = null;
let chatPollingTimer = null;

function ensureChatUI() {
    if (document.getElementById("chat-modal")) return;

    const modal = document.createElement("div");
    modal.id = "chat-modal";
    modal.className = "chat-modal hidden";
    modal.innerHTML = `
        <div class="chat-panel">
            <div class="chat-header">
                <div><h3 id="chat-title">Chat</h3><p>Messages are private to the approved claim participants.</p></div>
                <button type="button" class="small-btn danger" id="chat-close">Close</button>
            </div>
            <div id="chat-messages" class="chat-messages"><div class="empty">Loading messages...</div></div>
            <form id="chat-form" class="chat-form">
                <textarea id="chat-input" rows="2" maxlength="2000" placeholder="Write a message..." required></textarea>
                <button type="submit" class="small-btn">Send</button>
            </form>
        </div>`;
    document.body.appendChild(modal);

    modal.addEventListener("click", event => {
        if (event.target === modal) closeChat();
    });
    document.getElementById("chat-close").addEventListener("click", closeChat);
    document.getElementById("chat-form").addEventListener("submit", sendChatMessage);
}

async function openChat(claimId) {
    ensureChatUI();
    activeChatClaimId = claimId;
    const modal = document.getElementById("chat-modal");
    modal.classList.remove("hidden");
    document.getElementById("chat-title").textContent = "Claim conversation";
    document.getElementById("chat-messages").innerHTML = '<div class="empty">Loading messages...</div>';
    await refreshChatMessages();
    if (chatPollingTimer) clearInterval(chatPollingTimer);
    chatPollingTimer = setInterval(() => {
        if (activeChatClaimId) refreshChatMessages(true);
    }, 5000);
    document.getElementById("chat-input").focus();
}

function closeChat() {
    activeChatClaimId = null;
    if (chatPollingTimer) {
        clearInterval(chatPollingTimer);
        chatPollingTimer = null;
    }
    const modal = document.getElementById("chat-modal");
    if (modal) modal.classList.add("hidden");
}

async function refreshChatMessages(silent = false) {
    if (!activeChatClaimId) return;
    const claimId = activeChatClaimId;
    try {
        const data = await api("/api/messages/" + claimId);
        if (claimId !== activeChatClaimId) return;
        const messages = data.messages || [];
        const container = document.getElementById("chat-messages");
        container.innerHTML = messages.length ? messages.map(message => {
            const senderId = message.sender?._id?.toString() || message.sender?.id?.toString();
            const mine = senderId && currentUser && senderId === currentUser.id.toString();
            return `<div class="chat-message ${mine ? "mine" : "theirs"}">
                <div class="chat-message-name">${mine ? "You" : escapeHTML(message.sender?.fullName || "Student")}</div>
                <div class="chat-message-content">${escapeHTML(message.content)}</div>
                <div class="chat-message-time">${message.createdAt ? new Date(message.createdAt).toLocaleString() : ""}</div>
            </div>`;
        }).join("") : '<div class="empty">No messages yet. Start the conversation!</div>';
        container.scrollTop = container.scrollHeight;
    } catch (error) {
        if (!silent) toast(error.message);
    }
}

async function sendChatMessage(event) {
    event.preventDefault();
    if (!activeChatClaimId) return;
    const input = document.getElementById("chat-input");
    const content = input.value.trim();
    if (!content) return;
    const claimId = activeChatClaimId;
    try {
        await api("/api/messages/" + claimId, {
            method: "POST",
            body: { content }
        });
        input.value = "";
        await refreshChatMessages();
        input.focus();
    } catch (error) {
        toast(error.message);
    }
}

// ADMIN PANEL NAVIGATION

$("#admin-panel-btn").addEventListener("click", () => {
    window.location.href = "/admin.html";
});


// LOGIN

$$(".auth-tab").forEach(button => {

    button.addEventListener("click", () => {

        showAuth(button.dataset.auth);

    });

});


$("#login-form").addEventListener("submit", async event => {

    event.preventDefault();

    const form = Object.fromEntries(
        new FormData(event.target)
    );

    try {

        const data = await api("/api/auth/login", {
            method: "POST",
            body: form
        });

        currentUser = data.user;

        event.target.reset();

        showApp();

        toast("Welcome back!");

    } catch (error) {

        toast(error.message);

    }

});


// REGISTER

$("#register-form").addEventListener("submit", async event => {

    event.preventDefault();

    const form = Object.fromEntries(
        new FormData(event.target)
    );

    try {

        await api("/api/auth/register", {
            method: "POST",
            body: form
        });

        event.target.reset();

        showAuth("login");

        $("#login-form [name=email]").value = form.email;

        toast("Account created! Please log in.");

    } catch (error) {

        toast(error.message);

    }

});


// LOGOUT

$("#logout-btn").addEventListener("click", async () => {

    try {

        await api("/api/auth/logout", {
            method: "POST"
        });

    } catch (error) {}

    currentUser = null;

    showAuth();

    toast("You have logged out.");

});


// NAVIGATION

$$(".nav-btn").forEach(button => {

    button.addEventListener("click", () => {

        openPage(button.dataset.page);

    });

});

/* SIDEBAR TOGGLE */

const sidebar = $("#sidebar");
const sidebarOverlay = $("#sidebar-overlay");

function closeSidebar() {
    sidebar.classList.add("hidden");
    sidebarOverlay.classList.add("hidden");
}

$("#sidebar-open").addEventListener("click", () => {
    sidebar.classList.remove("hidden");
    sidebarOverlay.classList.remove("hidden");
});

$("#sidebar-close").addEventListener("click", closeSidebar);

sidebarOverlay.addEventListener("click", closeSidebar);

$$(".sidebar-nav .nav-btn").forEach(button => {
    button.addEventListener("click", closeSidebar);
});
// CREATE ITEM

$("#item-form").addEventListener("submit", async event => {

    event.preventDefault();

    const form = new FormData(event.target);
    const itemType = form.get("type");

    try {

        if (editingItemId) {

            await api("/api/items/" + editingItemId, {
                method: "PATCH",
                body: form
            });

            toast("Report updated successfully!");

        } else {

            await api("/api/items", {
                method: "POST",
                body: form
            });

            toast("Report published successfully!");

        }

        editingItemId = null;

        event.target.reset();

        $("#current-image-text").textContent = "";

        $("#report-submit-btn").textContent = "Publish report →";

        openPage(itemType);

    } catch (error) {

        toast(error.message);

    }

});

// ==========================================
// CLAIM-LEVEL MUTUAL RESOLUTION
// ==========================================

function showResolveCaseOptions(claimId) {
    const choice = prompt(
        "Confirm how the item was returned:\n\n" +
        "1. Took from reception\n" +
        "2. Claimed directly\n\nEnter 1 or 2:"
    );
    if (choice === null) return;

    const resolutionMethod = choice.trim() === "1" ? "reception" :
        choice.trim() === "2" ? "direct" : null;
    if (!resolutionMethod) {
        toast("Please enter 1 or 2.");
        return;
    }
    confirmClaimResolution(claimId, resolutionMethod);
}

async function confirmClaimResolution(claimId, resolutionMethod) {
    try {
        const data = await api(`/api/claims/${claimId}/confirm-resolution`, {
            method: "PATCH",
            body: { resolutionMethod }
        });
        toast(data.message || "Your confirmation was saved.");
        await loadItems();
        await loadReceivedClaims();
        await loadMyClaims();
    } catch (error) {
        toast(error.message || "Something went wrong.");
    }
}

// ITEM AND CLAIM ACTIONS

document.addEventListener("click", async event => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    try {

        if (action === "open-chat") {
            await openChat(id);
            return;
        }

        if (action === "claim-item") {

            const selectedItem = allItems.find(item => item._id === id);

            let message = "";

            if (selectedItem?.type === "found") {

                message = prompt(
                    "Explain why you believe this item belongs to you:"
                );

                if (!message) return;

            } else {

                message =
                    "I found your missing item. Please contact me to arrange its return.";

            }

            if (!message || !message.trim()) return;

            await api("/api/claims", {
                method: "POST",
                body: {
                    itemId: id,
                    message: message.trim()
                }
            });

            toast("Claim request submitted!");

            await loadItems();
            return;
        }

        if (action === "delete-item") {

            if (!confirm("Delete this report?")) return;

            await api("/api/items/" + id, {
                method: "DELETE"
            });

            toast("Report deleted!");

            await loadItems();
            return;
        }

        if (action === "edit-item") {

            const item = allItems.find(item => item._id === id);

            if (!item) return;

            editingItemId = item._id;

            const form = $("#item-form");

            form.elements.type.value = item.type;
            form.elements.category.value = item.category;
            form.elements.title.value = item.title;
            form.elements.description.value = item.description;
            form.elements.location.value = item.location;

            form.elements.date.value = item.date
                ? new Date(item.date).toISOString().split("T")[0]
                : "";

            $("#current-image-text").textContent = item.image
                ? "Existing photo will be kept unless you upload a new one."
                : "No existing photo.";

            $("#report-submit-btn").textContent = "Save changes →";

            const reportPage = form.closest(".page");

            if (reportPage) {
                const pageName = reportPage.id.replace("page-", "");
                openPage(pageName);
            }

            form.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            return;
        }

        if (action === "resolve-claim") {

            showResolveCaseOptions(id);
            return;
        }

        if (action === "approve") {

            if (!confirm("Approve this claim?")) return;

            await api("/api/claims/" + id + "/approve", {
                method: "PATCH"
            });

            toast("Claim approved!");

            await loadReceivedClaims();
            await loadItems();
            return;
        }

        if (action === "reject") {
            const responseMessage = prompt(
                "Enter a rejection message (optional):"
            );

            // Cancel button cancels the rejection.
            if (responseMessage === null) return;

            await api("/api/claims/" + id + "/reject", {
                method: "PATCH",
                body: {
                    responseMessage: responseMessage.trim()
                }
            });

            toast("Claim rejected!");

            await loadReceivedClaims();
            await loadItems();
            return;
        }

        if (action === "share-finder") {

            await api("/api/claims/" + id + "/share-contact", {
                method: "PATCH"
            });

            toast("Contact sharing permission saved!");

            await loadReceivedClaims();
            return;
        }

        if (action === "share-claimant") {

            await api("/api/claims/" + id + "/share-my-contact", {
                method: "PATCH"
            });

            toast("Contact sharing permission saved!");

            await loadMyClaims();
            return;
        }

        if (action === "contact") {

            const data = await api(
                "/api/claims/" + id + "/contact"
            );

            alert(
                "Name: " + data.contact.fullName +
                "\nPhone: " + data.contact.phone +
                "\nEmail: " + data.contact.email
            );

            return;
        }

        if (action === "collection") {

            const itemId = button.dataset.item;

            await api("/api/items/" + itemId + "/confirm-collection", {
                method: "PATCH"
            });

            toast("Collection confirmed!");

            await loadMyClaims();
            await loadReceivedClaims();
            await loadItems();
            return;
        }

    } catch (error) {

        toast(error.message || "Something went wrong.");

    }
});

document.addEventListener("click", async (e) => {
    if (e.target.id === "forgot-password-trigger") {
        e.preventDefault();

        const email = prompt("Enter your registered email address:");

        if (!email) return;

        try {
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            alert(data.message || "If your account exists, a reset link has been sent.");
        } catch (error) {
            alert("Unable to send the reset email. Please try again.");
            console.error(error);
        }
    }
});